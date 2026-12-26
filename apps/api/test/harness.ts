import pg from 'pg';
import Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { createApp } from '../src/app.ts';
import { openDb, seedVariants } from '../src/db.ts';
import { readEnv } from '../src/env.ts';
import type { Payments } from '../src/payments.ts';
import { stripePayments } from '../src/payments.ts';
import * as t from '../src/schema.ts';

export const SECRET = 'whsec_test';
/** With TEST_DATABASE_URL set, every boot gets a database of its own on that server. */
async function ownDatabase() {
  const server = process.env.TEST_DATABASE_URL;
  if (!server) return { url: 'memory', drop: async () => {} };
  const run = async (sql: string) => { const c = new pg.Client(server); await c.connect(); await c.query(sql); await c.end(); };
  const name = `noire_test_${crypto.randomUUID().replaceAll('-', '')}`, url = new URL(server); url.pathname = `/${name}`;
  await run(`create database ${name}`);
  return { url: url.href, drop: () => run(`drop database ${name}`) };
}

/** The real app on a real (embedded or CI) Postgres. Only the outbound Stripe and SMTP calls are stood in for. */
export async function boot(over: Record<string, string> = {}) {
  const own = await ownDatabase();
  const env = readEnv({ NODE_ENV: 'test', DATABASE_URL: own.url, SITE_URL: 'http://shop.test', PAY_ON_DELIVERY: 'true', TRUST_PROXY: 'true', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: SECRET, ...over });
  const { db, close: shut } = await openDb(env), close = async () => { await shut(); await own.drop(); };
  await seedVariants(db, 5);
  const outbox: { to: string; subject: string; text: string }[] = [], calls = { expired: [] as string[], refunds: [] as [string, string, number | undefined][] };
  let n = 0, people = 0;
  const stub = { down: false, state: null as Awaited<ReturnType<Payments['state']>> };
  const payments: Payments = {
    async checkout() { if (stub.down) throw new Error('gateway down'); return { id: `cs_${++n}_${Date.now()}`, url: `https://pay.test/${n}` }; },
    state: async () => stub.state, expire: async (id) => { calls.expired.push(id); }, refund: async (...a) => { calls.refunds.push([a[0], a[1], a[2]]); },
    event: stripePayments(env)!.event,        // genuine signature checking
  };
  const services = { env, db, mail: { send: async (to: string, subject: string, text: string) => { outbox.push({ to, subject, text }); } }, payments };
  const app = createApp(services);

  function client() {
    let cookie = ''; const ip = `10.0.${++people >> 8}.${people & 255}`;
    return async (method: string, path: string, json?: unknown, headers: Record<string, string> = {}) => {
      const res = await app.request(`http://shop.test/api${path}`, { method, headers: { 'x-forwarded-for': ip, ...(json !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers }, body: json === undefined ? undefined : JSON.stringify(json) });
      const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0]!;
      const text = await res.text(); let data: any; try { data = JSON.parse(text); } catch { data = text; }
      return { status: res.status, data, headers: res.headers };
    };
  }
  const webhook = (type: string, object: object, secret = SECRET) => {
    const payload = JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object } });
    return app.request('http://shop.test/api/webhooks/stripe', { method: 'POST', body: payload, headers: { 'stripe-signature': new Stripe('sk_test_x').webhooks.generateTestHeaderString({ payload, secret }) } });
  };
  const stock = async (sku: string) => (await db.select().from(t.variants).where(eq(t.variants.sku, sku)))[0]!.stock;
  const user = async (email: string, role: 'customer' | 'admin' = 'customer') => {
    const c = client(); const r = await c('POST', '/auth/register', { email, name: 'Test Person', password: 'correct horse' });
    if (r.status !== 201) throw new Error(JSON.stringify(r.data));
    if (role === 'admin') await db.update(t.users).set({ role }).where(eq(t.users.email, email));
    return c;
  };
  return { app, db, env, services, client, webhook, stock, user, outbox, calls, stub, close };
}
export const HOOPS = 'ripple-cuff.chrome.one', RING = 'shard-ring.chrome.52', SMALL = 'fringe-scarf.crimson.one';
export const ADDRESS = { name: 'A Person', line1: '1 High Street', city: 'Leeds', postcode: 'LS1 1AA', country: 'GB', phone: '+44 113 496 0000' };
export const order = (over: object = {}) => ({ lines: [{ sku: HOOPS, qty: 1 }, { sku: RING, qty: 1 }], delivery: 'standard', email: 'guest@example.com', address: ADDRESS, payment: 'on_delivery', expectedTotal: 48000 + 39000 - 8700, ...over });
export const key = () => ({ 'idempotency-key': crypto.randomUUID() });
