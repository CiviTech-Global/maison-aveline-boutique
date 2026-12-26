import { and, avg, count, desc, eq, gt, inArray, ne, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { orderRequest, parseSku, productById, quoteRequest, returnRequest, review, supportRequest, TOPICS } from '@noire/shared';
import { ping } from '../db.ts';
import { body, fail, me, uuidParam, type App, type Ctx } from '../http.ts';
import { orderView, placeOrder, priceBag, settle } from '../orders.ts';
import { trySend } from '../mail.ts';
import { askReturn } from '../returns.ts';
import * as t from '../schema.ts';
import { clientIp, limiter, sha } from '../security.ts';

const deps = (c: Ctx) => ({ db: c.get('db'), env: c.get('env'), mail: c.get('mail'), payments: c.get('payments') });

export function storeRoutes() {
  const orderLimit = limiter(20, 10 * 60_000), quoteLimit = limiter(240, 60_000), lookupLimit = limiter(120, 60_000), writeLimit = limiter(8, 60 * 60_000);
  return new Hono<App>()
    .get('/health', async (c) => { await ping(c.get('db')); return c.json({ ok: true }); })
    .get('/config', (c) => c.json({ card: !!c.get('payments'), onDelivery: c.get('env').PAY_ON_DELIVERY, email: !!c.get('mail') }))

    // Live prices, stock (capped, so exact counts stay private), ratings and units sold.
    .get('/catalog/live', async (c) => {
      const db = c.get('db');
      const [vs, rs, ss, ds] = await Promise.all([
        db.select({ sku: t.variants.sku, price: t.variants.price, stock: t.variants.stock }).from(t.variants),
        db.select({ id: t.reviews.productId, avg: avg(t.reviews.rating), n: count() }).from(t.reviews).where(eq(t.reviews.hidden, false)).groupBy(t.reviews.productId),
        db.select({ id: t.orderLines.productId, n: sql<number>`sum(${t.orderLines.qty})::int` }).from(t.orderLines).innerJoin(t.orders, eq(t.orders.id, t.orderLines.orderId)).where(and(ne(t.orders.status, 'cancelled'), ne(t.orders.status, 'awaiting_payment'))).groupBy(t.orderLines.productId),
        db.select().from(t.drops).where(gt(t.drops.opensAt, new Date())),
      ]);
      return c.json({
        variants: Object.fromEntries(vs.map((v) => [v.sku, [v.price, Math.min(v.stock, 10)]])),
        ratings: Object.fromEntries(rs.map((r) => [r.id, [Math.round(Number(r.avg) * 10) / 10, r.n]])),
        sold: Object.fromEntries(ss.map((s) => [s.id, s.n])),
        drops: Object.fromEntries(ds.map((d) => [d.productId, d.opensAt.toISOString()])),
      });
    })
    .post('/quote', async (c) => { quoteLimit(clientIp(c)); return c.json(await priceBag(c.get('db'), await body(c, quoteRequest))); })

    .post('/orders', async (c) => {
      orderLimit(clientIp(c));
      const key = c.req.header('idempotency-key') ?? '';
      if (!/^[\w-]{16,64}$/.test(key)) fail(400, 'no_key', 'Send an Idempotency-Key header.');
      return c.json(await placeOrder(deps(c), await body(c, orderRequest), c.get('user'), key), 201);
    })
    // Readable by its owner, by staff, or by anyone holding the private link from the confirmation.
    .get('/orders/:id', async (c) => {
      lookupLimit(clientIp(c));
      const o = await visibleOrder(c);
      if (o.status === 'awaiting_payment' && o.sessionId && c.get('payments')) {   // back from the payment page before the webhook
        try { await settle(deps(c), await c.get('payments')!.state(o.sessionId)); } catch (e) { console.error(JSON.stringify({ level: 'warn', msg: 'payment lookup failed', err: String(e) })); }
        const [fresh] = await c.get('db').select().from(t.orders).where(eq(t.orders.id, o.id));
        return c.json(await orderView(c.get('db'), fresh!));
      }
      return c.json(await orderView(c.get('db'), o));
    })

    .post('/orders/:id/returns', async (c) => { lookupLimit(clientIp(c)); const o = await visibleOrder(c); return c.json(await askReturn(deps(c), o, await body(c, returnRequest)), 201); })
    .post('/support', async (c) => {
      writeLimit(clientIp(c));
      const b = await body(c, supportRequest), to = c.get('env').SUPPORT_EMAIL;
      await c.get('db').insert(t.messages).values({ ...b, userId: c.get('user')?.id ?? null });
      if (to) await trySend(c.get('mail'), to, `Message from the shop: ${TOPICS[b.topic]}`, `${b.name} <${b.email}>${b.order ? `\nOrder ${b.order}` : ''}\n\n${b.body}\n\nAnswer it in Admin: ${c.get('env').SITE_URL}/admin/`);
      return c.json({ ok: true }, 201);
    })

    .get('/products/:id/reviews', async (c) => {
      const rows = await c.get('db').select({ id: t.reviews.id, rating: t.reviews.rating, title: t.reviews.title, body: t.reviews.body, at: t.reviews.createdAt, name: t.users.name })
        .from(t.reviews).innerJoin(t.users, eq(t.users.id, t.reviews.userId)).where(and(eq(t.reviews.productId, c.req.param('id')), eq(t.reviews.hidden, false))).orderBy(desc(t.reviews.createdAt)).limit(50);
      const u = c.get('user');
      return c.json({ reviews: rows.map((r) => ({ ...r, name: r.name.split(' ')[0] })), canReview: u ? await hasReceived(c, u.id, c.req.param('id')) : false });
    })
    .post('/products/:id/reviews', async (c) => {
      const u = me(c), pid = c.req.param('id');
      if (!productById(pid)) fail(404, 'not_found', 'Product not found.');
      if (!(await hasReceived(c, u.id, pid))) fail(403, 'not_buyer', 'You can review this once your order has been delivered.');
      const r = await body(c, review);
      await c.get('db').insert(t.reviews).values({ ...r, userId: u.id, productId: pid }).onConflictDoUpdate({ target: [t.reviews.userId, t.reviews.productId], set: { ...r, createdAt: new Date() } });
      return c.json({ ok: true }, 201);
    })
    .post('/alerts', async (c) => {
      const u = me(c), { sku } = (await c.req.json().catch(() => ({}))) as { sku?: string };
      if (!sku || !parseSku(sku)) fail(422, 'invalid', 'Unknown item.');
      await c.get('db').insert(t.stockAlerts).values({ userId: u.id, sku }).onConflictDoNothing();
      return c.json({ ok: true }, 201);
    })

    .post('/webhooks/stripe', async (c) => {
      const p = c.get('payments') ?? fail(404, 'not_found', 'Not found.');
      const raw = await c.req.text();
      let e; try { e = p.event(raw, c.req.header('stripe-signature') ?? ''); } catch { fail(400, 'bad_signature', 'Signature check failed.'); }
      await settle(deps(c), e ?? null);
      return c.json({ received: true });
    });
}

async function visibleOrder(c: Ctx) {
  const [o] = await c.get('db').select().from(t.orders).where(eq(t.orders.id, uuidParam(c)));
  const u = c.get('user'), key = c.req.query('key');
  return o && ((u && (u.id === o.userId || u.role === 'admin')) || (key && sha(key) === o.accessHash)) ? o : fail(404, 'not_found', 'We can’t find that order.');
}
async function hasReceived(c: Ctx, userId: string, productId: string) {
  const r = await c.get('db').select({ id: t.orders.id }).from(t.orders).innerJoin(t.orderLines, eq(t.orderLines.orderId, t.orders.id))
    .where(and(eq(t.orders.userId, userId), inArray(t.orders.status, ['delivered']), eq(t.orderLines.productId, productId))).limit(1);
  return r.length > 0;
}
