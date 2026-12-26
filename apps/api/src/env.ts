import { z } from 'zod';

const flag = z.stringbool().default(false);
const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(8787),
  /** postgres://... or, for development only, a folder path or "memory" for the embedded database. */
  DATABASE_URL: z.string().default('.data/pg'),
  /** Public address of the shop, used in emails and payment redirects. */
  SITE_URL: z.url().default('http://localhost:8787').transform((u) => u.replace(/\/$/, '')),
  /** Folder holding the built storefront. Leave empty to run the API alone. */
  WEB_DIR: z.string().default(''),
  /** Other origins allowed to call the API with cookies, comma separated. */
  WEB_ORIGINS: z.string().default('').transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean)),
  TRUST_PROXY: flag,
  STRIPE_SECRET_KEY: z.string().default(''),
  STRIPE_WEBHOOK_SECRET: z.string().default(''),
  PAY_ON_DELIVERY: flag,
  SMTP_URL: z.string().default(''),
  MAIL_FROM: z.string().default('NOIRÉ <no-reply@localhost>'),
  /** Where messages from the contact page are copied to. They are always kept in Admin as well. */
  SUPPORT_EMAIL: z.string().default(''),
  /** Opening stock for new variants. Keep 0 in production and enter real counts in Admin. */
  SEED_STOCK: z.coerce.number().int().min(0).default(0),
}).superRefine((e, ctx) => {
  if (!!e.STRIPE_SECRET_KEY !== !!e.STRIPE_WEBHOOK_SECRET) ctx.addIssue({ code: 'custom', message: 'Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET together' });
  if (e.NODE_ENV === 'production' && !e.DATABASE_URL.startsWith('postgres')) ctx.addIssue({ code: 'custom', message: 'Production needs a postgres:// DATABASE_URL' });
});
export type Env = z.infer<typeof Env>;

export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const r = Env.safeParse(source);
  if (!r.success) throw new Error(`Bad configuration:\n${z.prettifyError(r.error)}`);
  return r.data;
}
