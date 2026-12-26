import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { reconcile } from '../src/orders.ts';
import * as t from '../src/schema.ts';
import { boot, HOOPS, key, order, SMALL } from './harness.ts';

let s: Awaited<ReturnType<typeof boot>>;
beforeAll(async () => { s = await boot(); });
afterAll(() => s.close());
const one = (sku: string, price: number, over: object = {}) => order({ lines: [{ sku, qty: 1 }], expectedTotal: price, ...over });

describe('placing an order', () => {
  it('confirms a pay-on-delivery order, takes stock and sends an email', async () => {
    const c = s.client(), before = await s.stock(HOOPS);
    const r = await c('POST', '/orders', order(), key());
    expect(r.status).toBe(201); expect(r.data).toMatchObject({ status: 'confirmed', payUrl: null });
    expect(await s.stock(HOOPS)).toBe(before - 1);
    expect(s.outbox.at(-1)).toMatchObject({ to: 'guest@example.com' });
    const view = await c('GET', `/orders/${r.data.id}?key=${r.data.key}`);
    expect(view.data).toMatchObject({ total: 78300, bundleDiscount: 8700, paidAt: null }); expect(view.data.lines).toHaveLength(2);
  });
  it('hides orders from anyone without the key', async () => {
    const r = await s.client()('POST', '/orders', order(), key());
    expect((await s.client()('GET', `/orders/${r.data.id}`)).status).toBe(404);
    expect((await s.client()('GET', `/orders/${r.data.id}?key=wrong`)).status).toBe(404);
    expect((await (await s.user('nosy@example.com'))('GET', `/orders/${r.data.id}`)).status).toBe(404);
  });
  it('answers a retry with the same order and takes stock once', async () => {
    const k = key(), sku = 'bucket-tote.black.one', b = one(sku, 89000);
    const rs = await Promise.all([1, 2, 3].map(() => s.client()('POST', '/orders', b, k)));
    rs.push(await s.client()('POST', '/orders', b, k));
    expect(new Set(rs.map((r) => r.data.id)).size).toBe(1); expect(rs.every((r) => r.status === 201)).toBe(true);
    expect(await s.stock(sku)).toBe(4);
  });
  it('never oversells when many people buy at once', async () => {
    const sku = 'arm-bag.black.one';
    const rs = await Promise.all(Array.from({ length: 12 }, () => s.client()('POST', '/orders', one(sku, 115000), key())));
    expect(rs.filter((r) => r.status === 201)).toHaveLength(5);
    expect(rs.filter((r) => r.data.error?.code === 'out_of_stock')).toHaveLength(7);
    expect(await s.stock(sku)).toBe(0);
  });
  it('releases everything when one item is short', async () => {
    const other = 'signal-trench.crimson.36';
    const r = await s.client()('POST', '/orders', order({ lines: [{ sku: other, qty: 1 }, { sku: 'arm-bag.black.one', qty: 1 }], expectedTotal: 234000 }), key());
    expect(r.data.error).toMatchObject({ code: 'out_of_stock', available: 0 }); expect(await s.stock(other)).toBe(5);
  });
  it('refuses a stale total and returns the right one', async () => {
    const r = await s.client()('POST', '/orders', order({ expectedTotal: 1 }), key());
    expect(r.status).toBe(409); expect(r.data.error).toMatchObject({ code: 'price_changed', quote: { total: 78300 } });
  });
  it('rejects bad input field by field, and needs a key', async () => {
    const r = await s.client()('POST', '/orders', order({ email: 'x', lines: [] }), key());
    expect(r.status).toBe(422); expect(Object.keys(r.data.error.fields)).toEqual(expect.arrayContaining(['email', 'lines']));
    expect((await s.client()('POST', '/orders', order())).status).toBe(400);
  });
  it('says so when a payment method is not set up', async () => {
    const bare = await boot({ PAY_ON_DELIVERY: 'false' });
    bare.services.payments = null as never; const { createApp } = await import('../src/app.ts'); const app = createApp(bare.services);
    for (const payment of ['card', 'on_delivery']) {
      const r = await app.request('http://shop.test/api/orders', { method: 'POST', headers: { 'content-type': 'application/json', ...key() }, body: JSON.stringify(order({ payment })) });
      expect(r.status).toBe(409);
    }
    expect(await bare.stock(HOOPS)).toBe(5); await bare.close();
  }, 30_000);   // starts a second database
});

describe('limits', () => {
  it('stops one address from flooding checkout', async () => {
    const c = s.client(); const codes: number[] = [];
    for (let i = 0; i < 22; i++) codes.push((await c('POST', '/orders', order({ expectedTotal: 1 }), key())).status);
    expect(codes.filter((x) => x === 429)).toHaveLength(2);
  });
});

describe('card payment', () => {
  const card = (sku: string) => one(sku, 119000, { payment: 'card' });
  const session = async (id: string) => (await s.db.select().from(t.orders).where(eq(t.orders.id, id)))[0]!.sessionId!;

  it('stays unpaid until a signed webhook arrives, then confirms once', async () => {
    const c = s.client(), r = await c('POST', '/orders', card('signal-trench.crimson.38'), key());
    expect(r.data.status).toBe('awaiting_payment'); expect(r.data.payUrl).toMatch(/^https:\/\/pay/);
    const id = await session(r.data.id), paid = { id, object: 'checkout.session', payment_status: 'paid', status: 'complete', payment_intent: 'pi_1' };
    expect((await s.webhook('checkout.session.completed', paid, 'whsec_forged')).status).toBe(400);
    expect((await c('GET', `/orders/${r.data.id}?key=${r.data.key}`)).data.status).toBe('awaiting_payment');
    const mails = s.outbox.length;
    for (let i = 0; i < 3; i++) expect((await s.webhook('checkout.session.completed', paid)).status).toBe(200);
    const v = (await c('GET', `/orders/${r.data.id}?key=${r.data.key}`)).data;
    expect(v.status).toBe('confirmed'); expect(v.paidAt).toBeTruthy(); expect(v.events).toHaveLength(2); expect(s.outbox.length).toBe(mails + 1);
  });
  it('does not confirm a session that completed without payment', async () => {
    const r = await s.client()('POST', '/orders', card('signal-trench.crimson.38'), key());
    await s.webhook('checkout.session.completed', { id: await session(r.data.id), payment_status: 'unpaid', status: 'complete' });
    expect((await s.client()('GET', `/orders/${r.data.id}?key=${r.data.key}`)).data.status).toBe('awaiting_payment');
  });
  it('puts stock and the promo use back when payment expires, only once', async () => {
    await s.db.insert(t.promos).values({ code: 'ONCE', percent: 10, maxUses: 1 });
    const sku = 'signal-trench.crimson.40';
    const r = await s.client()('POST', '/orders', one(sku, 107100, { payment: 'card', promo: 'once' }), key());
    expect(r.status).toBe(201); expect(await s.stock(sku)).toBe(4);
    const again = await s.client()('POST', '/orders', one(sku, 107100, { promo: 'ONCE' }), key());
    expect(again.data.error.code).toBe('promo_invalid');
    const id = await session(r.data.id);
    for (let i = 0; i < 2; i++) await s.webhook('checkout.session.expired', { id, payment_status: 'unpaid', status: 'expired' });
    expect(await s.stock(sku)).toBe(5);
    expect((await s.db.select().from(t.promos).where(eq(t.promos.code, 'ONCE')))[0]!.uses).toBe(0);
  });
  it('undoes the order when the gateway is down', async () => {
    s.stub.down = true; const sku = 'signal-trench.crimson.42';
    const r = await s.client()('POST', '/orders', card(sku), key()); s.stub.down = false;
    expect(r.status).toBe(502); expect(await s.stock(sku)).toBe(5);
  });
  it('recovers a missed webhook', async () => {
    const r = await s.client()('POST', '/orders', card('signal-trench.crimson.36'), key());
    await s.db.update(t.orders).set({ createdAt: new Date(Date.now() - 36e5) }).where(eq(t.orders.id, r.data.id));
    s.stub.state = { type: 'paid', sessionId: await session(r.data.id), intent: 'pi_2' };
    await reconcile(s.services); s.stub.state = null;
    expect((await s.client()('GET', `/orders/${r.data.id}?key=${r.data.key}`)).data.status).toBe('confirmed');
  });
});

describe('staff', () => {
  it('keeps everyone else out', async () => {
    const c = await s.user('plain@example.com');
    for (const p of ['/admin/orders', '/admin/variants', '/admin/promos', '/admin/reviews', '/admin/returns', '/admin/messages']) { expect((await s.client()('GET', p)).status).toBe(401); expect((await c('GET', p)).status).toBe(403); }
    expect((await c('PATCH', `/admin/variants/${HOOPS}`, { price: 1 })).status).toBe(403);
  });
  it('moves an order only along allowed steps, and tells the customer', async () => {
    const boss = await s.user('boss@example.com', 'admin'), buyer = await s.user('buyer@example.com'), sku = 'quiet-loafer.black.43';
    await buyer('PUT', '/me/saved', { cart: [{ sku, qty: 1 }], wishlist: ['quiet-loafer'] });
    const r = await buyer('POST', '/orders', one(sku, 69000, { email: 'buyer@example.com' }), key());
    const url = `/admin/orders/${r.data.id}`;
    expect((await buyer('GET', '/me/saved')).data).toEqual({ cart: [], wishlist: ['quiet-loafer'] });
    expect((await boss('PATCH', url, { status: 'delivered' })).status).toBe(409);
    expect((await buyer('POST', '/products/quiet-loafer/reviews', { rating: 5, title: 'a', body: 'b' })).status).toBe(403);
    expect((await boss('PATCH', url, { status: 'shipped', tracking: 'TRK1' })).status).toBe(200);
    expect((await boss('PATCH', url, { status: 'cancelled' })).status).toBe(409);
    expect((await boss('PATCH', url, { status: 'delivered' })).status).toBe(200);
    expect((await buyer('GET', '/me')).data.unread).toBe(2);
    expect((await buyer('GET', '/me/orders')).data[0]).toMatchObject({ status: 'delivered', tracking: 'TRK1' });
    expect((await buyer('POST', '/products/quiet-loafer/reviews', { rating: 4, title: 'Lasts', body: 'They took a week to soften.' })).status).toBe(201);
    const live = (await s.client()('GET', '/catalog/live')).data;
    expect(live.ratings['quiet-loafer']).toEqual([4, 1]); expect(live.sold['quiet-loafer']).toBe(1);
  });
  it('refunds a paid card order before cancelling it', async () => {
    const boss = await s.user('boss2@example.com', 'admin'), sku = 'stem-pump.black.38';
    const r = await s.client()('POST', '/orders', one(sku, 69000, { payment: 'card' }), key());
    const [o] = await s.db.select().from(t.orders).where(eq(t.orders.id, r.data.id));
    await s.webhook('checkout.session.completed', { id: o!.sessionId, payment_status: 'paid', status: 'complete', payment_intent: 'pi_refund' });
    expect((await boss('PATCH', `/admin/orders/${r.data.id}`, { status: 'cancelled' })).status).toBe(200);
    expect(s.calls.refunds).toContainEqual(['pi_refund', r.data.id, undefined]); expect(await s.stock(sku)).toBe(5);
  });
  it('restocks by difference, never below zero, and alerts people who asked', async () => {
    const boss = await s.user('boss3@example.com', 'admin'), fan = await s.user('fan@example.com'), sku = 'arm-bag.black.one';
    expect((await fan('POST', '/alerts', { sku })).status).toBe(201);
    expect((await boss('PATCH', `/admin/variants/${sku}`, { addStock: -1 })).status).toBe(409);
    expect((await boss('PATCH', `/admin/variants/${sku}`, { addStock: 3, price: 99000 })).data).toMatchObject({ stock: 3, price: 99000 });
    expect((await fan('GET', '/me/notifications')).data[0].title).toMatch(/back in stock/);
    expect((await s.client()('POST', '/quote', { lines: [{ sku, qty: 1 }] })).data.quote.subtotal).toBe(99000);
  });
  it('checks promo codes', async () => {
    const boss = await s.user('boss4@example.com', 'admin');
    expect((await boss('POST', '/admin/promos', { code: 'both', percent: 5, amount: 5 })).status).toBe(422);
    expect((await boss('POST', '/admin/promos', { code: 'big20', amount: 2000, minSubtotal: 50000 })).status).toBe(201);
    const q = await s.client()('POST', '/quote', { lines: [{ sku: SMALL, qty: 1 }], promo: 'BIG20' });
    expect(q.data).toMatchObject({ promoProblem: 'This code needs a subtotal of €500 or more.', quote: { promoDiscount: 0 } });
    await boss('DELETE', '/admin/promos/BIG20');
    expect((await s.client()('POST', '/quote', { lines: [{ sku: HOOPS, qty: 1 }], promo: 'BIG20' })).data.promoProblem).toMatch(/isn’t valid/);
  });
});
