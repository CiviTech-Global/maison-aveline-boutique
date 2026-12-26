import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { getConnInfo } from '@hono/node-server/conninfo';
import type { Context, MiddlewareHandler } from 'hono';
import { fail, type App } from './http.ts';

const N = 2 ** 16, r = 8, p = 1, LEN = 32;
const derive = (pw: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scryptCb(pw.normalize('NFKC'), salt, LEN, { N, r, p, maxmem: 256 * N * r }, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${(await derive(pw, salt)).toString('base64url')}`;
}
const DUMMY = await hashPassword(randomBytes(12).toString('hex'));
/** Takes the same time whether or not the account exists. */
export async function checkPassword(pw: string, stored: string | undefined) {
  const [salt, key] = (stored ?? DUMMY).split('.').map((s) => Buffer.from(s, 'base64url')) as [Buffer, Buffer];
  return timingSafeEqual(await derive(pw, salt), key) && stored !== undefined;
}
export const newToken = () => randomBytes(32).toString('base64url');
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export function clientIp(c: Context<App>) {
  const fwd = c.get('env').TRUST_PROXY ? c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim() : undefined;
  if (fwd) return fwd;
  try { return getConnInfo(c).remote.address ?? 'unknown'; } catch { return 'unknown'; }
}

/** Fixed-window limiter held in memory: right for one server. Use a shared store before running several. */
export function limiter(max: number, windowMs: number) {
  const hits = new Map<string, { n: number; until: number }>();
  return (key: string) => {
    const now = Date.now();
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
    const h = hits.get(key);
    if (!h || h.until < now) { hits.set(key, { n: 1, until: now + windowMs }); return; }
    if (++h.n > max) fail(429, 'too_many', 'Too many attempts. Wait a few minutes and try again.');
  };
}

/** Refuses state changes that a browser says came from another site. */
export const sameOrigin: MiddlewareHandler<App> = async (c, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && !c.req.path.startsWith('/api/webhooks/')) {
    const origin = c.req.header('origin');
    const env = c.get('env');
    if (origin && origin !== new URL(env.SITE_URL).origin && !env.WEB_ORIGINS.includes(origin) && !(env.NODE_ENV !== 'production' && new URL(origin).host === c.req.header('host'))) fail(403, 'bad_origin', 'This request came from another site.');
  }
  await next();
};
