import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as t from '../src/schema.ts';
import { ADDRESS, boot, HOOPS } from './harness.ts';

let s: Awaited<ReturnType<typeof boot>>;
beforeAll(async () => { s = await boot(); });
afterAll(() => s.close());

describe('accounts', () => {
  it('registers, signs out and signs back in', async () => {
    const c = s.client();
    const r = await c('POST', '/auth/register', { email: ' Ana@Example.com ', name: 'Ana', password: 'long enough pw' });
    expect(r.status).toBe(201); expect(r.headers.get('set-cookie')).toMatch(/HttpOnly/i); expect(r.headers.get('set-cookie')).toMatch(/SameSite=Lax/i);
    expect((await c('GET', '/me')).data.user).toEqual({ email: 'ana@example.com', name: 'Ana', role: 'customer' });
    await c('POST', '/auth/logout', {}); expect((await c('GET', '/me')).data.user).toBeNull();
    expect((await c('POST', '/auth/login', { email: 'ana@example.com', password: 'wrong' })).status).toBe(401);
    expect((await c('POST', '/auth/login', { email: 'ANA@example.com', password: 'long enough pw' })).status).toBe(200);
  });
  it('stores no readable secrets', async () => {
    const [u] = await s.db.select().from(t.users), [x] = await s.db.select().from(t.sessions);
    expect(u!.passwordHash).not.toContain('long enough'); expect(x!.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });
  it('refuses weak passwords, duplicates and self-promotion', async () => {
    const c = s.client();
    expect((await c('POST', '/auth/register', { email: 'b@example.com', name: 'B', password: 'short' })).data.error.fields.password).toMatch(/10/);
    expect((await c('POST', '/auth/register', { email: 'ana@example.com', name: 'B', password: 'long enough pw' })).status).toBe(409);
    await c('POST', '/auth/register', { email: 'b@example.com', name: 'B', password: 'long enough pw', role: 'admin' });
    await c('PATCH', '/me', { name: 'Bea', role: 'admin' });
    expect((await c('GET', '/me')).data.user).toMatchObject({ name: 'Bea', role: 'customer' });
  });
  it('slows down password guessing', async () => {
    const c = s.client(); let last = 0;
    for (let i = 0; i < 11; i++) last = (await c('POST', '/auth/login', { email: 'victim@example.com', password: 'x' })).status;
    expect(last).toBe(429);
  });
  it('resets a password once, by email, and ends other sessions', async () => {
    const old = await s.user('cy@example.com');
    expect((await s.client()('POST', '/auth/forgot', { email: 'nobody@example.com' })).status).toBe(200);
    const n = s.outbox.length; await s.client()('POST', '/auth/forgot', { email: 'cy@example.com' });
    expect(s.outbox).toHaveLength(n + 1);
    const token = /token=([\w-]+)/.exec(s.outbox.at(-1)!.text)![1];
    expect((await s.client()('POST', '/auth/reset', { token, password: 'a new long one' })).status).toBe(200);
    expect((await s.client()('POST', '/auth/reset', { token, password: 'a new long one' })).status).toBe(400);
    expect((await old('GET', '/me')).data.user).toBeNull();
    expect((await s.client()('POST', '/auth/login', { email: 'cy@example.com', password: 'a new long one' })).status).toBe(200);
  });
  it('keeps addresses and saved items private to their owner', async () => {
    const a = await s.user('d@example.com'), b = await s.user('e@example.com');
    const { data } = await a('POST', '/me/addresses', ADDRESS);
    await b('DELETE', `/me/addresses/${data.id}`); expect((await a('GET', '/me/addresses')).data).toHaveLength(1);
    expect((await b('GET', '/me/addresses')).data).toHaveLength(0);
    await a('PUT', '/me/saved', { cart: [{ sku: HOOPS, qty: 2 }], wishlist: ['ripple-cuff', 'ripple-cuff', 'made-up'] });
    expect((await a('GET', '/me/saved')).data).toEqual({ cart: [{ sku: HOOPS, qty: 2 }], wishlist: ['ripple-cuff'] });
    expect((await s.client()('GET', '/me/saved')).status).toBe(401);
  });
});

describe('the edge', () => {
  it('blocks cross-site writes but allows the shop', async () => {
    const body = { lines: [{ sku: HOOPS, qty: 1 }] };
    expect((await s.client()('POST', '/quote', body, { origin: 'https://evil.test' })).status).toBe(403);
    expect((await s.client()('POST', '/quote', body, { origin: 'http://shop.test' })).status).toBe(200);
  });
  it('survives junk', async () => {
    const c = s.client();
    expect((await c('GET', '/orders/1%27%20or%201=1')).status).toBe(404);
    expect((await c('GET', '/nope')).status).toBe(404);
    expect((await s.app.request('http://shop.test/api/quote', { method: 'POST', body: '{' })).status).toBe(400);
    expect((await c('POST', '/quote', { lines: [], pad: 'x'.repeat(200_000) })).status).toBe(413);
  });
  it('sends security headers and hides exact stock', async () => {
    const r = await s.client()('GET', '/catalog/live');
    expect(r.headers.get('x-frame-options')).toBe('DENY'); expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(r.headers.get('cache-control')).toBe('no-store');   // a sold-out answer must show at once
    expect(r.data.variants[HOOPS]).toEqual([48000, 5]);
  });
  it('refuses unsafe production settings', async () => {
    const { readEnv } = await import('../src/env.ts');
    expect(() => readEnv({ NODE_ENV: 'production' })).toThrow(/postgres/); expect(() => readEnv({ STRIPE_SECRET_KEY: 'x' })).toThrow(/together/);
  });
});
