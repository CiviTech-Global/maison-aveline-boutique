import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { boot, key, order } from './harness.ts';

const BAG = 'monolith-bag.obsidian.one';
describe('drops', () => {
  let s: Awaited<ReturnType<typeof boot>>, staff: Awaited<ReturnType<typeof s.user>>, price = 0;
  const later = () => new Date(Date.now() + 3_600_000).toISOString(), buy = () => order({ lines: [{ sku: BAG, qty: 1 }], expectedTotal: price });
  beforeAll(async () => { s = await boot(); staff = await s.user('desk@example.com', 'admin'); price = (await s.client()('GET', '/catalog/live')).data.variants[BAG][0]; });
  afterAll(() => s.close());

  it('are on sale until someone sets an opening time', async () => {
    expect((await s.client()('GET', '/catalog/live')).data.drops).toEqual({});
    expect((await s.client()('POST', '/orders', buy(), key())).status).toBe(201);
  });
  it('can’t be ordered before they open, and the refusal takes no stock', async () => {
    const at = later(), had = await s.stock(BAG);
    expect((await staff('PUT', '/admin/drops/monolith-bag', { opensAt: at })).status).toBe(200);
    expect(Object.keys((await s.client()('GET', '/catalog/live')).data.drops)).toEqual(['monolith-bag']);
    const no = await s.client()('POST', '/orders', buy(), key()); expect(no.status).toBe(409); expect(no.data.error.code).toBe('not_open'); expect(await s.stock(BAG)).toBe(had);
  });
  it('open again when the time is cleared or has passed', async () => {
    await staff('PUT', '/admin/drops/monolith-bag', { opensAt: new Date(Date.now() - 1000).toISOString() });
    expect((await s.client()('GET', '/catalog/live')).data.drops).toEqual({}); expect((await s.client()('POST', '/orders', buy(), key())).status).toBe(201);
    await staff('PUT', '/admin/drops/monolith-bag', { opensAt: later() }); await staff('PUT', '/admin/drops/monolith-bag', { opensAt: null });
    expect((await s.client()('POST', '/orders', buy(), key())).status).toBe(201);
  });
  it('are set by staff only, for pieces that exist', async () => {
    expect((await s.client()('PUT', '/admin/drops/monolith-bag', { opensAt: later() })).status).toBe(401);
    expect((await (await s.user('shopper@example.com'))('PUT', '/admin/drops/monolith-bag', { opensAt: later() })).status).toBe(403);
    expect((await staff('PUT', '/admin/drops/no-such-piece', { opensAt: later() })).status).toBeGreaterThanOrEqual(400);
  });
});
