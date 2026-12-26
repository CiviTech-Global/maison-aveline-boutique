import { parseSku } from './catalog.ts';
import { policy, type DeliveryId } from './policy.ts';

export interface Line { sku: string; qty: number }
export interface Promo { code: string; percent?: number | null; amount?: number | null; minSubtotal?: number | null }
export interface QuoteLine extends Line { unit: number; total: number }
export interface Quote {
  lines: QuoteLine[]; subtotal: number; bundleDiscount: number; promoDiscount: number;
  promo: string | null; delivery: number; tax: number; total: number;
}

/** Works out an order total in whole cents. The only place in the project that does. */
export function quote(lines: Line[], o: { priceOf?: (sku: string) => number | undefined; promo?: Promo | null; delivery?: DeliveryId } = {}): Quote {
  const priced = lines.map((l) => {
    const v = parseSku(l.sku);
    if (!v) throw new Error(`Unknown item: ${l.sku}`);
    const unit = o.priceOf?.(l.sku) ?? v.option.price;
    return { sku: l.sku, qty: l.qty, unit, total: unit * l.qty, product: v.product.id };
  });
  const subtotal = priced.reduce((s, l) => s + l.total, 0);

  // The set offer counts pieces, not lines: two of the same ring qualify.
  const inSet = priced.filter((l) => (policy.set.products as readonly string[]).includes(l.product));
  const bundleDiscount = inSet.reduce((s, l) => s + l.qty, 0) >= policy.set.from ? Math.round((inSet.reduce((s, l) => s + l.total, 0) * policy.set.percent) / 100) : 0;

  const after = subtotal - bundleDiscount;
  const promoOk = o.promo && after >= (o.promo.minSubtotal ?? 0);
  const promoDiscount = promoOk ? Math.min(after, o.promo!.amount ?? Math.round((after * (o.promo!.percent ?? 0)) / 100)) : 0;
  const goods = after - promoDiscount;

  const d = policy.delivery.find((x) => x.id === (o.delivery ?? 'standard'))!;
  const delivery = !lines.length || (d.freeFrom !== null && goods >= d.freeFrom) ? 0 : d.price;
  const tax = Math.round((goods + delivery) * policy.taxRate);
  return {
    lines: priced.map(({ product: _, ...l }) => l), subtotal, bundleDiscount, promoDiscount,
    promo: promoOk ? o.promo!.code : null, delivery, tax, total: goods + delivery + tax,
  };
}

const fmt = new Intl.NumberFormat('en-IE', { style: 'currency', currency: policy.currency });
const whole = new Intl.NumberFormat('en-IE', { style: 'currency', currency: policy.currency, maximumFractionDigits: 0 });
/** 119900 becomes "€1,199"; 129999 becomes "€1,299.99". */
export const money = (cents: number) => (cents % 100 ? fmt : whole).format(cents / 100);
