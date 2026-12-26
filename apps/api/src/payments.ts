import Stripe from 'stripe';
import { policy } from '@noire/shared';
import type { Env } from './env.ts';

export type PaymentEvent = { type: 'paid'; sessionId: string; intent: string | null } | { type: 'expired'; sessionId: string } | null;

/** Everything the shop needs from a card processor. Add another gateway by implementing this. */
export interface Payments {
  checkout(o: { id: string; number: string; total: number; email: string; summary: string; doneUrl: string; backUrl: string }): Promise<{ id: string; url: string }>;
  state(sessionId: string): Promise<PaymentEvent>;
  expire(sessionId: string): Promise<void>;
  /** Gives back the whole payment, or part of it. The key makes a repeated call harmless. */
  refund(intent: string, key: string, amount?: number): Promise<void>;
  event(rawBody: string, signature: string): PaymentEvent;
}

export function stripePayments(env: Env): Payments | null {
  if (!env.STRIPE_SECRET_KEY) return null;
  const stripe = new Stripe(env.STRIPE_SECRET_KEY);
  const read = (s: Stripe.Checkout.Session): PaymentEvent =>
    s.payment_status === 'paid' ? { type: 'paid', sessionId: s.id, intent: typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id ?? null }
      : s.status === 'expired' ? { type: 'expired', sessionId: s.id } : null;
  return {
    async checkout(o) {
      const s = await stripe.checkout.sessions.create({
        mode: 'payment', customer_email: o.email, client_reference_id: o.id, metadata: { order: o.number }, payment_intent_data: { metadata: { order: o.number } },
        // One line for the whole order: set and promo discounts are already in the total.
        line_items: [{ quantity: 1, price_data: { currency: policy.currency.toLowerCase(), unit_amount: o.total, product_data: { name: `${policy.storeName} order ${o.number}`, description: o.summary.slice(0, 500) } } }],
        success_url: o.doneUrl, cancel_url: o.backUrl, expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      }, { idempotencyKey: `checkout-${o.id}` });
      return { id: s.id, url: s.url! };
    },
    state: async (id) => read(await stripe.checkout.sessions.retrieve(id)),
    expire: async (id) => { await stripe.checkout.sessions.expire(id); },
    refund: async (intent, key, amount) => { await stripe.refunds.create({ payment_intent: intent, ...(amount ? { amount } : {}) }, { idempotencyKey: `refund-${key}` }); },
    event(raw, sig) {
      const e = stripe.webhooks.constructEvent(raw, sig, env.STRIPE_WEBHOOK_SECRET);
      return e.type.startsWith('checkout.session.') ? read(e.data.object as Stripe.Checkout.Session) : null;
    },
  };
}
