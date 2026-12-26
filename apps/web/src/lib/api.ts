import type { Address, OrderStatus, Quote, ReturnReason, ReturnStatus } from '@noire/shared';

const ROOT = process.env.NEXT_PUBLIC_API ?? '';
/** False on hosts without the API, such as GitHub Pages. Nothing that needs a server is offered there. */
export const hasApi = ROOT !== '';

export class ApiFailure extends Error {
  code: string; status: number; fields: Record<string, string>; quote?: Quote; sku?: string; available?: number;
  constructor(status: number, e: { code?: string; message?: string; fields?: Record<string, string>; quote?: Quote; sku?: string; available?: number }) {
    super(e.message ?? 'We can’t reach the shop right now. Check your connection and try again.');
    this.status = status; this.code = e.code ?? 'network'; this.fields = e.fields ?? {}; this.quote = e.quote; this.sku = e.sku; this.available = e.available;
  }
}

export async function api<T = { ok: true }>(method: string, path: string, json?: unknown, headers: Record<string, string> = {}, keepalive = false): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${ROOT}${path}`, { method, credentials: 'include', keepalive, headers: { ...(json === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers }, body: json === undefined ? undefined : JSON.stringify(json) });
  } catch { throw new ApiFailure(0, {}); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiFailure(res.status, data.error ?? {});
  return data as T;
}

export interface Me { user: { email: string; name: string; role: 'customer' | 'admin' } | null; unread?: number }
export interface ShopConfig { card: boolean; onDelivery: boolean; email: boolean }
export interface Live { variants: Record<string, [price: number, stock: number]>; ratings: Record<string, [average: number, count: number]>; sold: Record<string, number>; /** When a piece goes on sale, for those that haven’t yet. */ drops: Record<string, string> }
export interface PricedBag { quote: Quote; short: { sku: string; available: number }[]; promoProblem: string | null }
export interface OrderView {
  id: string; number: string; email: string; status: OrderStatus; payment: 'card' | 'on_delivery'; paidAt: string | null; refundedAt: string | null;
  subtotal: number; bundleDiscount: number; promoDiscount: number; promo: string | null; deliveryPrice: number; tax: number; total: number; delivery: string; address: Address; tracking: string | null; createdAt: string;
  lines: { sku: string; name: string; detail: string; unit: number; qty: number }[]; events: { status: OrderStatus; note: string; at: string }[]; returns: ReturnView[];
}
export interface ReturnView { id: string; number: string; status: ReturnStatus; lines: { sku: string; qty: number }[]; reason: ReturnReason; note: string; reply: string; refund: number; createdAt: string }
export interface SavedAddress { id: string; data: Address }
export interface Review { id: string; rating: number; title: string; body: string; at: string; name: string }
