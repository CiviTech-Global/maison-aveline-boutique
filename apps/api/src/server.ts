import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { openDb, seedVariants } from './db.ts';
import { readEnv } from './env.ts';
import { smtpMailer } from './mail.ts';
import { reconcile } from './orders.ts';
import { stripePayments } from './payments.ts';

const env = readEnv();
const { db, close } = await openDb(env);
await seedVariants(db, env.SEED_STOCK);
const services = { env, db, mail: smtpMailer(env), payments: stripePayments(env) };
const server = serve({ fetch: createApp(services).fetch, port: env.PORT }, (i) => console.log(JSON.stringify({ level: 'info', msg: 'ready', port: i.port, card: !!services.payments, email: !!services.mail, payOnDelivery: env.PAY_ON_DELIVERY })));
const timer = setInterval(() => void reconcile(services).catch((e) => console.error(JSON.stringify({ level: 'error', msg: 'reconcile', err: String(e) }))), 5 * 60_000);

for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => { clearInterval(timer); server.close(() => void close().then(() => process.exit(0))); setTimeout(() => process.exit(1), 10_000).unref(); });
