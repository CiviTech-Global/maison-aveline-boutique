import { and, count, desc, eq, gt, isNull, lt } from 'drizzle-orm';
import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import { address, credentials, email, lines, parseSku, password, policy, productById, registration } from '@noire/shared';
import { body, fail, me, uuidParam, type App, type Ctx } from '../http.ts';
import { trySend } from '../mail.ts';
import { orderView, recentOrders } from '../orders.ts';
import * as t from '../schema.ts';
import { checkPassword, clientIp, hashPassword, limiter, newToken, sha } from '../security.ts';

const DAYS = 30;
const cookieName = (c: Ctx) => (c.get('env').NODE_ENV === 'production' ? '__Host-noire' : 'noire');
const cookieOptions = (c: Ctx) => {
  const secure = c.get('env').NODE_ENV === 'production';
  return c.get('env').WEB_ORIGINS.length && secure ? { httpOnly: true, secure, sameSite: 'None', partitioned: true, path: '/' } as const : { httpOnly: true, secure, sameSite: 'Lax', path: '/' } as const;
};
async function startSession(c: Ctx, userId: string) {
  const token = newToken(), db = c.get('db');
  await db.delete(t.sessions).where(lt(t.sessions.expiresAt, new Date()));
  await db.insert(t.sessions).values({ tokenHash: sha(token), userId, expiresAt: new Date(Date.now() + DAYS * 864e5) });
  setCookie(c, cookieName(c), token, { ...cookieOptions(c), maxAge: DAYS * 86400 });
}
export async function currentUser(c: Ctx) {
  const token = getCookie(c, cookieName(c));
  if (!token) return null;
  const [u] = await c.get('db').select({ id: t.users.id, email: t.users.email, name: t.users.name, role: t.users.role }).from(t.sessions).innerJoin(t.users, eq(t.users.id, t.sessions.userId)).where(and(eq(t.sessions.tokenHash, sha(token)), gt(t.sessions.expiresAt, new Date())));
  return u ?? null;
}

export function accountRoutes() {
  const signIn = limiter(10, 15 * 60_000), signUp = limiter(10, 60 * 60_000), forgot = limiter(5, 60 * 60_000);
  return new Hono<App>()
    .post('/auth/register', async (c) => {
      signUp(clientIp(c));
      const b = await body(c, registration);
      const [u] = await c.get('db').insert(t.users).values({ email: b.email, name: b.name, passwordHash: await hashPassword(b.password) }).onConflictDoNothing().returning({ id: t.users.id });
      if (!u) fail(409, 'email_taken', 'There is already an account with this email. Sign in instead.', { fields: { email: 'Already registered' } });
      await startSession(c, u.id);
      return c.json({ ok: true }, 201);
    })
    .post('/auth/login', async (c) => {
      const b = await body(c, credentials);
      signIn(`${clientIp(c)}|${b.email}`);
      const [u] = await c.get('db').select().from(t.users).where(eq(t.users.email, b.email));
      if (!(await checkPassword(b.password, u?.passwordHash))) fail(401, 'bad_login', 'That email and password don’t match.');
      await startSession(c, u!.id);
      return c.json({ ok: true });
    })
    .post('/auth/logout', async (c) => {
      const token = getCookie(c, cookieName(c));
      if (token) await c.get('db').delete(t.sessions).where(eq(t.sessions.tokenHash, sha(token)));
      deleteCookie(c, cookieName(c), cookieOptions(c));
      return c.json({ ok: true });
    })
    .post('/auth/forgot', async (c) => {
      forgot(clientIp(c));
      const mail = c.get('mail') ?? fail(409, 'no_email', 'This shop can’t send email yet, so passwords can’t be reset online.');
      const b = await body(c, z.object({ email }));
      const [u] = await c.get('db').select().from(t.users).where(eq(t.users.email, b.email));
      if (u) {
        const token = newToken();
        await c.get('db').insert(t.resets).values({ tokenHash: sha(token), userId: u.id, expiresAt: new Date(Date.now() + 36e5) });
        await trySend(mail, u.email, 'Reset your password', `Use this link within an hour to choose a new password:\n\n${c.get('env').SITE_URL}/account/reset/?token=${token}\n\nIf you didn’t ask for this, you can ignore it.\n\n${policy.storeName}`);
      }
      return c.json({ ok: true });                 // the same answer whether or not the account exists
    })
    .post('/auth/reset', async (c) => {
      forgot(clientIp(c));
      const b = await body(c, z.object({ token: z.string().min(20).max(100), password }));
      const [r] = await c.get('db').delete(t.resets).where(eq(t.resets.tokenHash, sha(b.token))).returning();
      if (!r || r.expiresAt < new Date()) fail(400, 'bad_token', 'This link has expired. Ask for a new one.');
      await c.get('db').update(t.users).set({ passwordHash: await hashPassword(b.password) }).where(eq(t.users.id, r.userId));
      await c.get('db').delete(t.sessions).where(eq(t.sessions.userId, r.userId));
      await startSession(c, r.userId);
      return c.json({ ok: true });
    })

    .get('/me', async (c) => {
      const u = c.get('user');
      if (!u) return c.json({ user: null });
      const [n] = await c.get('db').select({ n: count() }).from(t.notifications).where(and(eq(t.notifications.userId, u.id), isNull(t.notifications.readAt)));
      return c.json({ user: { email: u.email, name: u.name, role: u.role }, unread: n!.n });
    })
    .patch('/me', async (c) => {
      const u = me(c), b = await body(c, z.object({ name: z.string().trim().min(1, 'Enter your name').max(100) }));
      await c.get('db').update(t.users).set(b).where(eq(t.users.id, u.id));
      return c.json({ ok: true });
    })
    .post('/me/password', async (c) => {
      const u = me(c), b = await body(c, z.object({ current: z.string().max(200), next: password }));
      signIn(`pw|${u.id}`);
      const [row] = await c.get('db').select().from(t.users).where(eq(t.users.id, u.id));
      if (!(await checkPassword(b.current, row?.passwordHash))) fail(403, 'bad_login', 'Your current password isn’t right.', { fields: { current: 'Not right' } });
      await c.get('db').update(t.users).set({ passwordHash: await hashPassword(b.next) }).where(eq(t.users.id, u.id));
      await c.get('db').delete(t.sessions).where(eq(t.sessions.userId, u.id));   // sign out everywhere else
      await startSession(c, u.id);
      return c.json({ ok: true });
    })

    .get('/me/orders', async (c) => {
      const db = c.get('db'); const os = await recentOrders(db, eq(t.orders.userId, me(c).id));
      return c.json(await Promise.all(os.map((o) => orderView(db, o))));
    })
    .get('/me/addresses', async (c) => c.json(await c.get('db').select({ id: t.addresses.id, data: t.addresses.data }).from(t.addresses).where(eq(t.addresses.userId, me(c).id)).orderBy(desc(t.addresses.createdAt))))
    .post('/me/addresses', async (c) => {
      const u = me(c), data = await body(c, address), db = c.get('db');
      const [n] = await db.select({ n: count() }).from(t.addresses).where(eq(t.addresses.userId, u.id));
      if (n!.n >= 10) fail(409, 'too_many', 'You can save up to 10 addresses.');
      const [row] = await db.insert(t.addresses).values({ userId: u.id, data }).returning({ id: t.addresses.id, data: t.addresses.data });
      return c.json(row, 201);
    })
    .delete('/me/addresses/:id', async (c) => { await c.get('db').delete(t.addresses).where(and(eq(t.addresses.id, uuidParam(c)), eq(t.addresses.userId, me(c).id))); return c.json({ ok: true }); })

    .get('/me/saved', async (c) => {
      const [s] = await c.get('db').select().from(t.saved).where(eq(t.saved.userId, me(c).id));
      return c.json({ cart: (s?.cart ?? []).filter((l) => parseSku(l.sku)), wishlist: (s?.wishlist ?? []).filter(productById) });
    })
    .put('/me/saved', async (c) => {
      const u = me(c), b = await body(c, z.object({ cart: lines, wishlist: z.array(z.string().max(80)).max(100).transform((a) => [...new Set(a)].filter((id) => productById(id))) }));
      await c.get('db').insert(t.saved).values({ userId: u.id, ...b }).onConflictDoUpdate({ target: t.saved.userId, set: b });
      return c.json({ ok: true });
    })
    .get('/me/notifications', async (c) => c.json(await c.get('db').select({ id: t.notifications.id, title: t.notifications.title, href: t.notifications.href, readAt: t.notifications.readAt, at: t.notifications.createdAt }).from(t.notifications).where(eq(t.notifications.userId, me(c).id)).orderBy(desc(t.notifications.createdAt)).limit(30)))
    .post('/me/notifications/read', async (c) => { await c.get('db').update(t.notifications).set({ readAt: new Date() }).where(and(eq(t.notifications.userId, me(c).id), isNull(t.notifications.readAt))); return c.json({ ok: true }); });
}
