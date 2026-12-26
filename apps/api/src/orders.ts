import { and, asc, desc, eq, gt, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import { money, NEXT_STATUS, parseSku, productById, quote, type OrderStatus } from '@noire/shared';
import { returnsOf } from './returns.ts';
import type { z } from 'zod';
import type { orderRequest } from '@noire/shared';
import type { Db, Tx } from './db.ts';
import type { Env } from './env.ts';
import { fail, type User } from './http.ts';
import { orderEmail, trySend, type Mailer } from './mail.ts';
import type { PaymentEvent, Payments } from './payments.ts';
import * as t from './schema.ts';
import { sha } from './security.ts';

type Order = typeof t.orders.$inferSelect;
export interface Deps { db: Db; env: Env; mail: Mailer | null; payments: Payments | null }
export const orderNumber = (seq: number) => `NR-${String(10_000 + seq)}`;
const describe = (sku: string) => { const v = parseSku(sku)!; return { name: v.product.name, detail: [v.finish.name, v.product.options.length > 1 ? v.option.label : ''].filter(Boolean).join(', ') }; };

export const livePromo = (code: string) => and(eq(t.promos.code, code), eq(t.promos.active, true), or(isNull(t.promos.endsAt), gt(t.promos.endsAt, sql`now()`)), or(isNull(t.promos.maxUses), lt(t.promos.uses, t.promos.maxUses)));

/** Prices a bag from the database, without reserving anything. */
export async function priceBag(db: Db | Tx, input: { lines: { sku: string; qty: number }[]; delivery: 'standard' | 'express'; promo?: string | null }) {
  const skus = input.lines.map((l) => l.sku);
  const rows = skus.length ? await db.select().from(t.variants).where(inArray(t.variants.sku, skus)) : [];
  const bySku = new Map(rows.map((r) => [r.sku, r]));
  const promo = input.promo ? (await db.select().from(t.promos).where(livePromo(input.promo)))[0] ?? null : null;
  const q = quote(input.lines, { delivery: input.delivery, promo, priceOf: (s) => bySku.get(s)?.price });
  const short = input.lines.filter((l) => (bySku.get(l.sku)?.stock ?? 0) < l.qty).map((l) => ({ sku: l.sku, available: bySku.get(l.sku)?.stock ?? 0 }));
  const promoProblem = !input.promo || q.promo ? null : promo ? `This code needs a subtotal of ${money(promo.minSubtotal)} or more.` : 'This code isn’t valid or has ended.';
  return { quote: q, short, promoProblem };
}

const event = (tx: Tx, orderId: string, status: OrderStatus, note = '') => tx.insert(t.orderEvents).values({ orderId, status, note });

/** Once an order is confirmed, the bag saved with the account is spent, whatever device it was built on. */
const emptyBag = async (tx: Tx, userId: string | null) => { if (userId) await tx.update(t.saved).set({ cart: [] }).where(eq(t.saved.userId, userId)); };

async function restock(tx: Tx, order: Order) {
  const lines = (await tx.select().from(t.orderLines).where(eq(t.orderLines.orderId, order.id))).sort((a, b) => (a.sku < b.sku ? -1 : 1));
  for (const l of lines) await tx.update(t.variants).set({ stock: sql`${t.variants.stock} + ${l.qty}`, updatedAt: new Date() }).where(eq(t.variants.sku, l.sku));
  if (order.promo) await tx.update(t.promos).set({ uses: sql`greatest(${t.promos.uses} - 1, 0)` }).where(eq(t.promos.code, order.promo));
}

class Duplicate extends Error {}
async function findByKey(db: Db, key: string, access: string) {
  const [o] = await db.select().from(t.orders).where(eq(t.orders.idempotencyKey, key));
  return o ? { id: o.id, number: orderNumber(o.seq), key: access, status: o.status, payUrl: o.status === 'awaiting_payment' ? o.payUrl : null } : null;
}

export async function placeOrder(d: Deps, input: z.infer<typeof orderRequest>, user: User | null, key: string) {
  if (input.payment === 'card' && !d.payments) fail(409, 'payment_unavailable', 'Card payment isn’t set up for this shop.');
  if (input.payment === 'on_delivery' && !d.env.PAY_ON_DELIVERY) fail(409, 'payment_unavailable', 'Payment on delivery isn’t offered.');
  // Derived from the shopper's secret submission key, so a retry can be answered with the same private link.
  const access = sha(`access:${key}`);
  const earlier = await findByKey(d.db, key, access);
  if (earlier) return earlier;

  const made = await d.db.transaction(async (tx) => {
    // A drop can't be ordered before it opens, whatever the page said.
    const [early] = await tx.select().from(t.drops).where(and(inArray(t.drops.productId, input.lines.map((l) => parseSku(l.sku)!.product.id)), gt(t.drops.opensAt, new Date()))).limit(1);
    if (early) fail(409, 'not_open', `${productById(early.productId)!.name} isn’t on sale yet.`, { product: early.productId, opensAt: early.opensAt.toISOString() });
    // Claim stock in a fixed order so that two orders can't deadlock. The WHERE clause is the lock.
    for (const l of [...input.lines].sort((a, b) => (a.sku < b.sku ? -1 : 1))) {
      const got = await tx.update(t.variants).set({ stock: sql`${t.variants.stock} - ${l.qty}`, updatedAt: new Date() }).where(and(eq(t.variants.sku, l.sku), sql`${t.variants.stock} >= ${l.qty}`)).returning({ sku: t.variants.sku });
      if (!got.length) {
        const left = (await tx.select().from(t.variants).where(eq(t.variants.sku, l.sku)))[0]?.stock ?? 0;
        fail(409, 'out_of_stock', left ? `Only ${left} left of ${describe(l.sku).name}.` : `${describe(l.sku).name} has just sold out.`, { sku: l.sku, available: left });
      }
    }
    const { quote: q, promoProblem } = await priceBag(tx, input);
    if (promoProblem) fail(409, 'promo_invalid', promoProblem);
    if (q.total !== input.expectedTotal) fail(409, 'price_changed', 'The total has changed since you opened this page. Check it and order again.', { quote: q });
    if (q.promo) {
      const used = await tx.update(t.promos).set({ uses: sql`${t.promos.uses} + 1` }).where(livePromo(q.promo)).returning({ code: t.promos.code });
      if (!used.length) fail(409, 'promo_invalid', 'This code has just run out.');
    }
    const status: OrderStatus = input.payment === 'card' ? 'awaiting_payment' : 'confirmed';
    const [o] = await tx.insert(t.orders).values({
      userId: user?.id ?? null, email: input.email, status, payment: input.payment, subtotal: q.subtotal, bundleDiscount: q.bundleDiscount, promoDiscount: q.promoDiscount, promo: q.promo,
      deliveryPrice: q.delivery, tax: q.tax, total: q.total, delivery: input.delivery, address: input.address, idempotencyKey: key, accessHash: sha(access),
    }).onConflictDoNothing({ target: t.orders.idempotencyKey }).returning();
    if (!o) throw new Duplicate();             // the same submission arrived twice at once: undo the stock claim
    await tx.insert(t.orderLines).values(q.lines.map((l) => ({ orderId: o.id, sku: l.sku, productId: parseSku(l.sku)!.product.id, ...describe(l.sku), unit: l.unit, qty: l.qty })));
    await event(tx, o.id, status);
    if (status === 'confirmed') await emptyBag(tx, o.userId);
    return o;
  }).catch((e) => { if (e instanceof Duplicate) return null; throw e; });
  if (!made) return (await findByKey(d.db, key, access)) ?? fail(409, 'duplicate', 'This order has already been placed.');

  const number = orderNumber(made.seq), link = `${d.env.SITE_URL}/order/?id=${made.id}&key=${access}`;
  if (made.payment === 'card') {
    try {
      const s = await d.payments!.checkout({ id: made.id, number, total: made.total, email: made.email, summary: input.lines.map((l) => `${l.qty} × ${describe(l.sku).name}`).join(', '), doneUrl: link, backUrl: `${d.env.SITE_URL}/checkout/?cancelled=${made.id}&key=${access}` });
      await d.db.update(t.orders).set({ sessionId: s.id, payUrl: s.url }).where(eq(t.orders.id, made.id));
      return { id: made.id, number, key: access, status: made.status, payUrl: s.url };
    } catch (e) {
      console.error(JSON.stringify({ level: 'error', msg: 'checkout session failed', order: number, err: String(e) }));
      await cancelUnpaid(d, eq(t.orders.id, made.id), 'Payment could not be started');
      fail(502, 'payment_failed', 'We couldn’t reach the payment provider. You haven’t been charged. Please try again.');
    }
  }
  await trySend(d.mail, made.email, `Order ${number} confirmed`, orderEmail({ number, total: made.total, payment: made.payment, lines: input.lines.map((l) => ({ qty: l.qty, ...describe(l.sku) })) }, link));
  return { id: made.id, number, key: access, status: made.status, payUrl: null };
}

async function cancelUnpaid(d: Deps, where: ReturnType<typeof eq>, note: string) {
  await d.db.transaction(async (tx) => {
    const [o] = await tx.update(t.orders).set({ status: 'cancelled' }).where(and(where, eq(t.orders.status, 'awaiting_payment'))).returning();
    if (o) { await restock(tx, o); await event(tx, o.id, 'cancelled', note); }
  });
}

/** Applies what the payment provider reports. Safe to call any number of times. */
export async function settle(d: Deps, e: PaymentEvent) {
  if (!e) return;
  if (e.type === 'expired') return cancelUnpaid(d, eq(t.orders.sessionId, e.sessionId), 'Payment was not completed');
  const paid = await d.db.transaction(async (tx) => {
    const [o] = await tx.update(t.orders).set({ status: 'confirmed', paidAt: new Date(), paymentIntent: e.intent }).where(and(eq(t.orders.sessionId, e.sessionId), eq(t.orders.status, 'awaiting_payment'))).returning();
    if (!o) return null;
    await event(tx, o.id, 'confirmed', 'Payment received');
    await emptyBag(tx, o.userId);
    return { o, lines: await tx.select().from(t.orderLines).where(eq(t.orderLines.orderId, o.id)) };
  });
  if (paid) await trySend(d.mail, paid.o.email, `Order ${orderNumber(paid.o.seq)} confirmed`, orderEmail({ number: orderNumber(paid.o.seq), total: paid.o.total, payment: 'card', lines: paid.lines }, `${d.env.SITE_URL}/account/`));
}

/** Catches webhooks that never arrived. Run every few minutes. */
export async function reconcile(d: Deps) {
  if (!d.payments) return;
  const stale = await d.db.select().from(t.orders).where(and(eq(t.orders.status, 'awaiting_payment'), lt(t.orders.createdAt, new Date(Date.now() - 35 * 60_000)))).limit(50);
  for (const o of stale) {
    try { if (o.sessionId) await settle(d, await d.payments.state(o.sessionId)); else await cancelUnpaid(d, eq(t.orders.id, o.id), 'Payment was not started'); }
    catch (e) { console.error(JSON.stringify({ level: 'error', msg: 'reconcile failed', order: o.id, err: String(e) })); }
  }
}

export async function moveOrder(d: Deps, id: string, to: OrderStatus, tracking?: string) {
  const [o] = await d.db.select().from(t.orders).where(eq(t.orders.id, id));
  if (!o) fail(404, 'not_found', 'Order not found.');
  if (!NEXT_STATUS[o.status].includes(to)) fail(409, 'bad_move', `An order that is ${o.status.replace('_', ' ')} can’t become ${to}.`);
  if (to === 'cancelled') {
    if (o.status === 'awaiting_payment' && o.sessionId) await d.payments?.expire(o.sessionId);
    if (o.paidAt && o.payment === 'card') {
      if (!d.payments || !o.paymentIntent) fail(409, 'refund_unavailable', 'This order is paid but can’t be refunded from here. Refund it with the payment provider first.');
      await d.payments.refund(o.paymentIntent, o.id);
    }
  }
  const refunded = to === 'cancelled' && o.paidAt && o.payment === 'card';
  await d.db.transaction(async (tx) => {
    const done = await tx.update(t.orders).set({ status: to, ...(tracking ? { tracking } : {}), ...(refunded ? { refundedAt: new Date() } : {}), ...(to === 'delivered' && !o.paidAt ? { paidAt: new Date() } : {}) }).where(and(eq(t.orders.id, id), eq(t.orders.status, o.status))).returning({ id: t.orders.id });
    if (!done.length) fail(409, 'bad_move', 'Someone else has just updated this order.');
    if (to === 'cancelled') await restock(tx, o);
    await event(tx, id, to, refunded ? 'Refunded to your card' : tracking ? `Tracking number ${tracking}` : '');
    if (o.userId) await tx.insert(t.notifications).values({ userId: o.userId, title: `Order ${orderNumber(o.seq)} is ${to}`, href: `/order/?id=${id}` });
  });
  const words = { shipped: 'is on its way', delivered: 'was delivered', cancelled: 'was cancelled' } as Record<string, string>;
  await trySend(d.mail, o.email, `Order ${orderNumber(o.seq)} ${words[to]}`, `Your order ${orderNumber(o.seq)} ${words[to]}.${tracking ? `\nTracking number: ${tracking}` : ''}${refunded ? `\nWe refunded ${money(o.total)} to your card.` : ''}`);
}

export async function orderView(db: Db, o: Order) {
  const [lines, events, returns] = await Promise.all([
    db.select({ sku: t.orderLines.sku, name: t.orderLines.name, detail: t.orderLines.detail, unit: t.orderLines.unit, qty: t.orderLines.qty }).from(t.orderLines).where(eq(t.orderLines.orderId, o.id)),
    db.select({ status: t.orderEvents.status, note: t.orderEvents.note, at: t.orderEvents.createdAt }).from(t.orderEvents).where(eq(t.orderEvents.orderId, o.id)).orderBy(asc(t.orderEvents.id)),
    returnsOf(db, o.id),
  ]);
  const { id, email, status, payment, paidAt, refundedAt, subtotal, bundleDiscount, promoDiscount, promo, deliveryPrice, tax, total, delivery, address, tracking, createdAt } = o;
  return { id, number: orderNumber(o.seq), email, status, payment, paidAt, refundedAt, subtotal, bundleDiscount, promoDiscount, promo, deliveryPrice, tax, total, delivery, address, tracking, createdAt, lines, events, returns };
}
export const recentOrders = (db: Db, where?: ReturnType<typeof eq>, limit = 50) => db.select().from(t.orders).where(where).orderBy(desc(t.orders.createdAt)).limit(limit);
