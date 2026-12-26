import { and, asc, desc, eq, ne, sql } from 'drizzle-orm';
import { money, NEXT_RETURN, policy, type ReturnStatus, type returnRequest } from '@noire/shared';
import type { z } from 'zod';
import type { Db, Tx } from './db.ts';
import { fail } from './http.ts';
import { trySend } from './mail.ts';
import { orderNumber, type Deps } from './orders.ts';
import * as t from './schema.ts';

type Order = typeof t.orders.$inferSelect;
export const returnNumber = (seq: number) => `RT-${String(1000 + seq)}`;
const DAY = 864e5;

export const returnsOf = async (db: Db | Tx, orderId: string) => (await db.select().from(t.returns).where(eq(t.returns.orderId, orderId)).orderBy(asc(t.returns.seq)))
  .map(({ id, seq, status, lines, reason, note, reply, refund, createdAt }) => ({ id, number: returnNumber(seq), status, lines, reason, note, reply, refund, createdAt }));

/** Opens a return for some of the pieces in a delivered order. */
export async function askReturn(d: Deps, order: Order, input: z.infer<typeof returnRequest>) {
  const made = await d.db.transaction(async (tx) => {
    // Holding the order row keeps two requests from claiming the same piece.
    const [o] = await tx.select().from(t.orders).where(eq(t.orders.id, order.id)).for('update');
    if (o!.status !== 'delivered') fail(409, 'not_delivered', 'You can return pieces once the order has been delivered.');
    const [delivered] = await tx.select({ at: t.orderEvents.createdAt }).from(t.orderEvents).where(and(eq(t.orderEvents.orderId, order.id), eq(t.orderEvents.status, 'delivered')));
    if (Date.now() > delivered!.at.getTime() + policy.returnsDays * DAY) fail(409, 'too_late', `Returns close ${policy.returnsDays} days after delivery. Write to us if something is wrong with a piece.`);
    const bought = await tx.select().from(t.orderLines).where(eq(t.orderLines.orderId, order.id));
    const open = await tx.select().from(t.returns).where(and(eq(t.returns.orderId, order.id), ne(t.returns.status, 'declined')));
    const taken = (sku: string) => open.flatMap((r) => r.lines).filter((l) => l.sku === sku).reduce((s, l) => s + l.qty, 0);
    let worth = 0, left = bought.reduce((s, l) => s + l.qty - taken(l.sku), 0);
    for (const l of input.lines) {
      const line = bought.find((b) => b.sku === l.sku) ?? fail(422, 'not_in_order', 'That piece isn’t in this order.');
      if (l.qty > line.qty - taken(l.sku)) fail(409, 'already_returned', `${line.name} is already being returned.`);
      worth += line.unit * l.qty; left -= l.qty;
    }
    // Each piece is worth what was really paid for it, after discounts. Sending everything back returns standard delivery too.
    const goods = o!.subtotal - o!.bundleDiscount - o!.promoDiscount, spent = open.reduce((s, r) => s + r.refund, 0);
    const refund = left === 0 ? Math.max(0, goods - spent + Math.min(o!.deliveryPrice, policy.delivery[0].price)) : Math.round((goods * worth) / o!.subtotal);
    const [r] = await tx.insert(t.returns).values({ orderId: order.id, ...input, refund: Math.min(refund, Math.max(0, o!.total - spent)) }).returning();
    return r!;
  });
  const number = returnNumber(made.seq);
  await trySend(d.mail, order.email, `Return ${number} received`, `We have your request to return part of order ${orderNumber(order.seq)}. We’ll answer within two working days with a return label.\n\nExpected refund: ${money(made.refund)}\n\n${policy.storeName}`);
  return { id: made.id, number, refund: made.refund };
}

export async function moveReturn(d: Deps, id: string, to: ReturnStatus, o: { reply?: string; refund?: number; restock?: boolean }) {
  const [row] = await d.db.select({ r: t.returns, order: t.orders }).from(t.returns).innerJoin(t.orders, eq(t.orders.id, t.returns.orderId)).where(eq(t.returns.id, id));
  if (!row) fail(404, 'not_found', 'Return not found.');
  const { r, order } = row, card = order.payment === 'card';
  if (!NEXT_RETURN[r.status].includes(to)) fail(409, 'bad_move', `A return that is ${r.status} can’t become ${to}.`);
  const amount = o.refund ?? r.refund;
  if (to === 'refunded') {
    const others = await d.db.select({ refund: t.returns.refund }).from(t.returns).where(and(eq(t.returns.orderId, order.id), eq(t.returns.status, 'refunded')));
    const most = order.total - others.reduce((s, x) => s + x.refund, 0);
    if (amount > most) fail(409, 'too_much', `No more than ${money(most)} of this order is left to refund.`);
    if (card && amount > 0) {
      if (!d.payments || !order.paymentIntent) fail(409, 'refund_unavailable', 'This order can’t be refunded from here. Refund it with the payment provider first.');
      await d.payments.refund(order.paymentIntent, `return-${r.id}`, amount);
    }
  }
  const said = { approved: 'is approved', refunded: 'is refunded', declined: 'was declined', requested: '' }[to];
  await d.db.transaction(async (tx) => {
    const done = await tx.update(t.returns).set({ status: to, updatedAt: new Date(), ...(o.reply ? { reply: o.reply } : {}), ...(to === 'refunded' ? { refund: amount } : {}) }).where(and(eq(t.returns.id, id), eq(t.returns.status, r.status))).returning({ id: t.returns.id });
    if (!done.length) fail(409, 'bad_move', 'Someone else has just updated this return.');
    if (to === 'refunded' && o.restock) for (const l of [...r.lines].sort((a, b) => (a.sku < b.sku ? -1 : 1))) await tx.update(t.variants).set({ stock: sql`${t.variants.stock} + ${l.qty}`, updatedAt: new Date() }).where(eq(t.variants.sku, l.sku));
    if (order.userId) await tx.insert(t.notifications).values({ userId: order.userId, title: `Return ${returnNumber(r.seq)} ${said}`, href: `/order/?id=${order.id}` });
  });
  await trySend(d.mail, order.email, `Return ${returnNumber(r.seq)} ${said}`, [`Your return ${returnNumber(r.seq)} for order ${orderNumber(order.seq)} ${said}.`, to === 'refunded' ? `${money(amount)} ${card ? 'is on its way to your card' : 'will be paid back the way you paid'}.` : '', o.reply ?? '', policy.storeName].filter(Boolean).join('\n\n'));
}

export const recentReturns = async (db: Db) => (await db.select({ r: t.returns, order: t.orders }).from(t.returns).innerJoin(t.orders, eq(t.orders.id, t.returns.orderId)).orderBy(desc(t.returns.createdAt)).limit(100))
  .map(({ r, order }) => ({ ...r, number: returnNumber(r.seq), orderNumber: orderNumber(order.seq), email: order.email, payment: order.payment }));
