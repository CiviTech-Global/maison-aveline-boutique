import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { compress } from 'hono/compress';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import type { Db } from './db.ts';
import type { Env } from './env.ts';
import { ApiError, fail, type App } from './http.ts';
import type { Mailer } from './mail.ts';
import type { Payments } from './payments.ts';
import { accountRoutes, currentUser } from './routes/account.ts';
import { adminRoutes } from './routes/admin.ts';
import { storeRoutes } from './routes/store.ts';
import { newToken, sameOrigin } from './security.ts';

export interface Services { env: Env; db: Db; mail: Mailer | null; payments: Payments | null }

export function createApp(s: Services) {
  const app = new Hono<App>();
  const quiet = s.env.NODE_ENV === 'test';

  app.use('*', async (c, next) => {
    const id = newToken().slice(0, 12), t0 = performance.now();
    c.set('env', s.env); c.set('db', s.db); c.set('mail', s.mail); c.set('payments', s.payments); c.set('requestId', id); c.set('user', null);
    c.header('X-Request-Id', id);
    await next();
    if (!quiet && c.req.path.startsWith('/api/')) console.log(JSON.stringify({ level: 'info', id, method: c.req.method, path: c.req.path, status: c.res.status, ms: Math.round(performance.now() - t0) }));
  });
  // Script rules are set page by page in the built HTML, which carries a hash for each inline script.
  app.use('*', secureHeaders({ strictTransportSecurity: s.env.NODE_ENV === 'production' ? 'max-age=31536000; includeSubDomains' : false, xFrameOptions: 'DENY', referrerPolicy: 'strict-origin-when-cross-origin', permissionsPolicy: { camera: [], microphone: [], geolocation: [] }, contentSecurityPolicy: { frameAncestors: ["'none'"], baseUri: ["'self'"], objectSrc: ["'none'"] } }));
  app.use('*', compress());

  const api = new Hono<App>();
  if (s.env.WEB_ORIGINS.length) api.use('*', cors({ origin: s.env.WEB_ORIGINS, credentials: true, allowHeaders: ['Content-Type', 'Idempotency-Key'], allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }));
  api.use('*', bodyLimit({ maxSize: 128 * 1024, onError: () => fail(413, 'too_large', 'That request is too large.') }));
  api.use('*', sameOrigin);
  api.use('*', async (c, next) => { c.header('Cache-Control', 'no-store'); c.set('user', await currentUser(c)); await next(); });
  api.route('/', storeRoutes()); api.route('/', accountRoutes()); api.route('/admin', adminRoutes());
  api.all('*', () => fail(404, 'not_found', 'Not found.'));
  app.route('/api', api);

  app.onError((e, c) => {
    if (e instanceof ApiError) return c.json({ error: { code: e.code, message: e.message, ...e.extra } }, e.status);
    if (e instanceof HTTPException) return c.json({ error: { code: 'http', message: e.message } }, e.status);
    console.error(JSON.stringify({ level: 'error', id: c.get('requestId'), path: c.req.path, err: e.stack ?? String(e) }));
    return c.json({ error: { code: 'server', message: 'Something went wrong on our side. Please try again.', requestId: c.get('requestId') } }, 500);
  });

  if (s.env.WEB_DIR) {
    const root = s.env.WEB_DIR, missing = join(root, '404.html');
    app.use('*', async (c, next) => { await next(); if (c.res.ok && !c.req.path.startsWith('/api/')) c.header('Cache-Control', c.req.path.startsWith('/_next/static/') ? 'public, max-age=31536000, immutable' : c.req.path.startsWith('/media/') ? 'public, max-age=604800' : 'no-cache'); });
    app.use('*', serveStatic({ root }));
    app.notFound((c) => (existsSync(missing) ? c.html(readFileSync(missing, 'utf8'), 404) : c.text('Not found', 404)));
  }
  return app;
}
