import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import * as t from '../src/schema.ts';
import { boot, HOOPS, key, order, RING, SMALL } from './harness.ts';

let s: Awaited<ReturnType<typeof boot>>, boss: Awaited<ReturnType<typeof s.user>>;
beforeAll(async () => { s = await boot(); boss = await s.user('returns-desk@example.com', 'admin'); });
afterAll(() => s.close());

async function delivered(over: object = {}, card = false) {
  for (const sku of [HOOPS, RING]) await boss('PATCH', `/admin/variants/${sku}`, { addStock: 1 });     // each sale here is replaced
  const buyer = await s.user(`b${Math.random()}@example.com`), r = await buyer('POST', '/orders', order({ ...over, payment: card ? 'card' : 'on_delivery' }), key());
  expect(r.status).toBe(201);
  if (card) { const [o] = await s.db.select().from(t.orders).where(eq(t.orders.id, r.data.id)); await s.webhook('checkout.session.completed', { id: o!.sessionId, payment_status: 'paid', status: 'complete', payment_intent: `pi_${r.data.number}` }); }
  for (const status of ['shipped', 'delivered']) expect((await boss('PATCH', `/admin/orders/${r.data.id}`, { status })).status).toBe(200);
  return { buyer, id: r.data.id as string, link: r.data.key as string, number: r.data.number as string, ask: (lines: object[], reason = 'fit') => buyer('POST', `/orders/${r.data.id}/returns`, { lines, reason }) };
}

describe('returns', () => {
  it('are only for delivered orders, only for their owner, and only for a while', async () => {
    const buyer = await s.user('early@example.com'), r = await buyer('POST', '/orders', order(), key()), want = { lines: [{ sku: HOOPS, qty: 1 }], reason: 'fit' };
    expect((await buyer('POST', `/orders/${r.data.id}/returns`, want)).data.error.code).toBe('not_delivered');
    const d = await delivered();
    expect((await s.client()('POST', `/orders/${d.id}/returns`, want)).status).toBe(404);
    expect((await (await s.user('other@example.com'))('POST', `/orders/${d.id}/returns`, want)).status).toBe(404);
    await s.db.update(t.orderEvents).set({ createdAt: new Date(Date.now() - 31 * 864e5) }).where(eq(t.orderEvents.orderId, d.id));
    expect((await d.ask(want.lines)).data.error.code).toBe('too_late');
  });
  it('are worth what was paid after discounts, and all of it when everything comes back', async () => {
    const d = await delivered();                                 // 480 + 390, less the 10% set offer
    const one = await d.ask([{ sku: HOOPS, qty: 1 }]); expect(one.data).toMatchObject({ refund: 43200 }); expect(one.data.number).toMatch(/^RT-/);
    expect((await d.ask([{ sku: HOOPS, qty: 1 }])).data.error.code).toBe('already_returned');
    expect((await d.ask([{ sku: SMALL, qty: 1 }])).data.error.code).toBe('not_in_order');
    expect((await d.ask([{ sku: RING, qty: 1 }])).data.refund).toBe(78300 - 43200);
    const small = await delivered({ lines: [{ sku: SMALL, qty: 1 }], expectedTotal: 16000 + 1500 });
    expect((await small.ask([{ sku: SMALL, qty: 1 }])).data.refund).toBe(17500);     // standard delivery included
  });
  it('cannot claim the same piece twice at once', async () => {
    const d = await delivered(), rs = await Promise.all([1, 2, 3].map(() => d.ask([{ sku: RING, qty: 1 }])));
    expect(rs.filter((r) => r.status === 201)).toHaveLength(1);
  });
  it('move through staff to a partial card refund, and restock when asked', async () => {
    const d = await delivered({}, true), r = await d.ask([{ sku: HOOPS, qty: 1 }], 'look'), url = `/admin/returns/${r.data.id}`, before = await s.stock(HOOPS);
    expect((await d.buyer('PATCH', url, { status: 'approved' })).status).toBe(403);
    expect((await boss('PATCH', url, { status: 'refunded' })).status).toBe(409);
    expect((await boss('PATCH', url, { status: 'approved', reply: 'The label is attached.' })).status).toBe(200);
    expect((await boss('PATCH', url, { status: 'refunded', refund: 99999999 })).data.error.code).toBe('too_much');
    expect((await boss('PATCH', url, { status: 'refunded', refund: 43000, restock: true })).status).toBe(200);
    expect(s.calls.refunds).toContainEqual([`pi_${d.number}`, `return-${r.data.id}`, 43000]); expect(await s.stock(HOOPS)).toBe(before + 1);
    expect((await boss('PATCH', url, { status: 'refunded' })).status).toBe(409); expect(s.calls.refunds.filter((x) => x[1] === `return-${r.data.id}`)).toHaveLength(1);
    expect((await d.buyer('GET', `/orders/${d.id}`)).data.returns).toMatchObject([{ status: 'refunded', refund: 43000, reply: 'The label is attached.' }]);
    expect(s.outbox.at(-1)!.text).toContain('€430'); expect((await d.buyer('GET', '/me/notifications')).data[0].title).toMatch(/is refunded/);
  });
  it('that are declined can be asked for again', async () => {
    const d = await delivered(), r = await d.ask([{ sku: RING, qty: 1 }]);
    await boss('PATCH', `/admin/returns/${r.data.id}`, { status: 'declined', reply: 'It was worn.' });
    expect((await d.ask([{ sku: RING, qty: 1 }])).status).toBe(201);
    expect((await boss('GET', '/admin/returns')).data.some((x: { status: string }) => x.status === 'declined')).toBe(true);
  });
});

describe('support', () => {
  const note = { name: 'Lou', email: 'Lou@Example.com', topic: 'sizing', body: 'Is the ulster large?' };
  it('keeps messages, lets staff answer by email, and closes them', async () => {
    expect((await s.client()('POST', '/support', { ...note, body: '' })).status).toBe(422);
    expect((await s.client()('POST', '/support', note)).status).toBe(201);
    const [m] = (await boss('GET', '/admin/messages')).data; expect(m).toMatchObject({ email: 'lou@example.com', topic: 'sizing', closedAt: null });
    expect((await boss('PATCH', `/admin/messages/${m.id}`, { reply: 'A little. Take your usual size.' })).status).toBe(200);
    expect(s.outbox.at(-1)).toMatchObject({ to: 'lou@example.com' }); expect((await boss('GET', '/admin/messages')).data[0].closedAt).toBeTruthy();
  });
  it('is hard to flood', async () => {
    const c = s.client(); let last = 0; for (let i = 0; i < 9; i++) last = (await c('POST', '/support', note)).status; expect(last).toBe(429);
  });
});
