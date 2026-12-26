// The full shop for browser tests: the real app on an embedded (or CI) Postgres, plus one staff account.
// It exists because staff access can only be given on the server, never through the site.
import { serve } from '@hono/node-server';
import { createApp } from '../apps/api/src/app.ts';
import { openDb, seedVariants } from '../apps/api/src/db.ts';
import { readEnv } from '../apps/api/src/env.ts';
import { users } from '../apps/api/src/schema.ts';
import { hashPassword } from '../apps/api/src/security.ts';
import { STAFF } from './staff.ts';

const PORT = '4100', env = readEnv({ NODE_ENV: 'test', PORT, SITE_URL: `http://localhost:${PORT}`, DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'memory', WEB_DIR: 'apps/web/dist-full', SEED_STOCK: '40', PAY_ON_DELIVERY: 'true', TRUST_PROXY: 'true' });
const { db } = await openDb(env);
await seedVariants(db, env.SEED_STOCK);
await db.insert(users).values({ email: STAFF.email, name: 'Test staff', passwordHash: await hashPassword(STAFF.password), role: 'admin' }).onConflictDoNothing();
serve({ fetch: createApp({ env, db, mail: null, payments: null }).fetch, port: env.PORT }, () => console.log('ready'));
