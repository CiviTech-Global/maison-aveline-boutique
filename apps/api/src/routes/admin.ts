import { asc, desc, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDER_STATUSES, parseSku, policy, productById, promoCode, RETURN_STATUSES } from '@noire/shared';
import { body, fail, me, uuidParam, type App } from '../http.ts';
import { moveOrder, orderView, recentOrders } from '../orders.ts';
import { moveReturn, recentReturns } from '../returns.ts';
import * as t from '../schema.ts';

export function adminRoutes() {
  const r = new Hono<App>();
  r.use('*', async (c, next) => { if (me(c).role !== 'admin') fail(403, 'forbidden', 'Staff only.'); await next(); });
  return r
    .get('/orders', async (c) => {
      const s = z.enum(ORDER_STATUSES).safeParse(c.req.query('status')); const db = c.get('db');
      return c.json(await Promise.all((await recentOrders(db, s.success ? eq(t.orders.status, s.data) : undefined, 100)).map((o) => orderView(db, o))));
    })
    .patch('/orders/:id', async (c) => {
      const b = await body(c, z.object({ status: z.enum(ORDER_STATUSES), tracking: z.string().trim().max(80).optional() }));
      await moveOrder({ db: c.get('db'), env: c.get('env'), mail: c.get('mail'), payments: c.get('payments') }, uuidParam(c), b.status, b.tracking || undefined);
      return c.json({ ok: true });
    })
    .get('/returns', async (c) => c.json(await recentReturns(c.get('db'))))
    .patch('/returns/:id', async (c) => {
      const b = await body(c, z.object({ status: z.enum(RETURN_STATUSES), reply: z.string().trim().max(2000).optional(), refund: z.number().int().min(0).optional(), restock: z.boolean().optional() }));
      await moveReturn({ db: c.get('db'), env: c.get('env'), mail: c.get('mail'), payments: c.get('payments') }, uuidParam(c), b.status, b);
      return c.json({ ok: true });
    })
    .get('/messages', async (c) => c.json(await c.get('db').select().from(t.messages).orderBy(sql`${t.messages.closedAt} is not null`, desc(t.messages.createdAt)).limit(100)))
    .patch('/messages/:id', async (c) => {
      const b = await body(c, z.object({ reply: z.string().trim().min(1, 'Write an answer').max(4000).optional() })), db = c.get('db');
      const [m] = await db.select().from(t.messages).where(eq(t.messages.id, uuidParam(c)));
      if (!m) fail(404, 'not_found', 'Message not found.');
      if (b.reply) {
        const mail = c.get('mail') ?? fail(409, 'no_email', 'This shop can’t send email yet. Answer from your own mailbox, then mark it as done.');
        await mail.send(m.email, `Your message to ${policy.storeName}`, `${b.reply}\n\n${policy.storeName}\n\nYou wrote:\n${m.body}`).catch(() => fail(502, 'email_failed', 'The answer couldn’t be sent. Nothing was saved. Try again.'));
      }
      await db.update(t.messages).set({ closedAt: new Date(), ...(b.reply ? { reply: b.reply } : {}) }).where(eq(t.messages.id, m.id));
      return c.json({ ok: true });
    })
    .get('/variants', async (c) => c.json(await c.get('db').select().from(t.variants).orderBy(asc(t.variants.sku))))
    // Stock changes are sent as a difference, so a sale in the meantime is never overwritten.
    .patch('/variants/:sku', async (c) => {
      const sku = c.req.param('sku'), v = parseSku(sku) ?? fail(404, 'not_found', 'Unknown item.');
      const b = await body(c, z.object({ price: z.number().int().min(1).max(10_000_000).optional(), addStock: z.number().int().min(-10_000).max(10_000).optional() }));
      const db = c.get('db');
      const row = await db.transaction(async (tx) => {
        const [before] = await tx.select().from(t.variants).where(eq(t.variants.sku, sku)).for('update');
        if (!before) fail(404, 'not_found', 'Unknown item.');
        if (before.stock + (b.addStock ?? 0) < 0) fail(409, 'negative', `Only ${before.stock} in stock.`);
        const [after] = await tx.update(t.variants).set({ ...(b.price ? { price: b.price } : {}), stock: sql`${t.variants.stock} + ${b.addStock ?? 0}`, updatedAt: new Date() }).where(eq(t.variants.sku, sku)).returning();
        if (before.stock === 0 && after!.stock > 0) {
          const waiting = await tx.delete(t.stockAlerts).where(eq(t.stockAlerts.sku, sku)).returning();
          if (waiting.length) await tx.insert(t.notifications).values(waiting.map((w) => ({ userId: w.userId, title: `${v.product.name} in ${v.finish.name} is back in stock`, href: `/shop/${v.product.id}/` })));
        }
        return after!;
      });
      return c.json(row);
    })
    .get('/drops', async (c) => c.json(await c.get('db').select().from(t.drops).orderBy(asc(t.drops.opensAt))))
    .put('/drops/:id', async (c) => {
      const id = c.req.param('id'), b = await body(c, z.object({ opensAt: z.coerce.date().nullable() })), db = c.get('db');
      if (!productById(id)) fail(404, 'not_found', 'Unknown piece.');
      if (b.opensAt) await db.insert(t.drops).values({ productId: id, opensAt: b.opensAt }).onConflictDoUpdate({ target: t.drops.productId, set: { opensAt: b.opensAt } });
      else await db.delete(t.drops).where(eq(t.drops.productId, id));
      return c.json({ ok: true });
    })
    .get('/promos', async (c) => c.json(await c.get('db').select().from(t.promos).orderBy(asc(t.promos.code))))
    .post('/promos', async (c) => {
      const b = await body(c, z.object({
        code: promoCode, percent: z.number().int().min(1).max(90).nullish(), amount: z.number().int().min(1).nullish(), minSubtotal: z.number().int().min(0).default(0),
        maxUses: z.number().int().min(1).nullish(), endsAt: z.coerce.date().nullish(), active: z.boolean().default(true),
      }).refine((p) => (p.percent == null) !== (p.amount == null), 'Give either a percentage or an amount'));
      await c.get('db').insert(t.promos).values(b).onConflictDoUpdate({ target: t.promos.code, set: b });
      return c.json({ ok: true }, 201);
    })
    .delete('/promos/:code', async (c) => { await c.get('db').update(t.promos).set({ active: false }).where(eq(t.promos.code, c.req.param('code'))); return c.json({ ok: true }); })
    .get('/reviews', async (c) => c.json(await c.get('db').select().from(t.reviews).orderBy(desc(t.reviews.createdAt)).limit(100)))
    .patch('/reviews/:id', async (c) => { const b = await body(c, z.object({ hidden: z.boolean() })); await c.get('db').update(t.reviews).set(b).where(eq(t.reviews.id, uuidParam(c))); return c.json({ ok: true }); });
}
