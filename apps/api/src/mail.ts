import { createTransport } from 'nodemailer';
import { money, policy } from '@noire/shared';
import type { Env } from './env.ts';

export interface Mailer { send(to: string, subject: string, text: string): Promise<void> }

export function smtpMailer(env: Env): Mailer | null {
  if (!env.SMTP_URL) return null;
  const t = createTransport(env.SMTP_URL);
  return { send: async (to, subject, text) => { await t.sendMail({ from: env.MAIL_FROM, to, subject, text }); } };
}
/** Email must never break an order, so failures are logged and swallowed. */
export async function trySend(mail: Mailer | null, to: string, subject: string, text: string) {
  try { await mail?.send(to, subject, text); } catch (e) { console.error(JSON.stringify({ level: 'error', msg: 'email failed', subject, err: String(e) })); }
}
export const orderEmail = (o: { number: string; total: number; payment: string; lines: { name: string; detail: string; qty: number }[] }, link: string) =>
  `Thank you for your order.\n\n${o.lines.map((l) => `${l.qty} × ${l.name}, ${l.detail}`).join('\n')}\n\nTotal: ${money(o.total)}${o.payment === 'on_delivery' ? ', to pay on delivery' : ', paid'}\n\nFollow your order: ${link}\n\n${policy.storeName}`;
