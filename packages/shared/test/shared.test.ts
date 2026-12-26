import { describe, expect, it } from 'vitest';
import { allSkus, CATEGORIES, COLLECTIONS, EDITS, STUDIOS, money, orderRequest, parseSku, policy, products, quote, returnRequest, supportRequest } from '../src/index.ts';

const pump = 'stem-pump.black.38', hoops = 'ripple-cuff.chrome.one', ring = 'shard-ring.chrome.52', scarf = 'fringe-scarf.crimson.one', scent = 'ear-line.silver.one';

describe('catalogue', () => {
  it('has unique ids and resolvable variants', () => {
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
    for (const s of allSkus()) expect(parseSku(s)?.sku).toBe(s);
  });
  it('only refers to products, pictures and collections that exist', () => {
    const ids = new Set(products.map((p) => p.id));
    for (const p of products) {
      for (const id of p.goesWith) expect(ids, `${p.id} -> ${id}`).toContain(id);
      expect(p.goesWith).not.toContain(p.id); expect(p.details.length, p.id).toBeGreaterThan(1);
      for (const f of p.finishes) { expect(f.shots.length, p.id).toBeGreaterThan(0); for (const s of f.shots) expect(s.key && s.view, p.id).toBeTruthy(); }
    }
    for (const c of COLLECTIONS) { expect(c.pictures).toHaveLength(3); for (const id of c.products) expect(ids, c.id).toContain(id); }
    for (const id of [...policy.set.products, ...policy.sealedOnly]) expect(ids).toContain(id);
  });
  it('fills every page of the shop, and leaves no product without one', () => {
    for (const e of EDITS) expect(products.filter(e.has).length, e.id).toBeGreaterThan(1);
    for (const p of products) { expect(CATEGORIES.some((c) => c.id === p.category), p.id).toBe(true); expect(STUDIOS.some((s) => s.id === p.studio), p.id).toBe(true); if (p.drop) expect(p.limited, `${p.id} is a drop, so it is limited`).toBe(true); }
  });
  it('rejects unknown variants', () => { for (const s of ['', 'stem-pump', 'stem-pump.crimson.38', 'stem-pump.black.99', '__proto__.a.b']) expect(parseSku(s)).toBeNull(); });
});

describe('quote', () => {
  it('takes 10% off Alloy pieces from the second one on, and off nothing else', () => {
    expect(quote([{ sku: hoops, qty: 1 }]).bundleDiscount).toBe(0);
    expect(quote([{ sku: hoops, qty: 1 }, { sku: pump, qty: 1 }]).bundleDiscount).toBe(0);
    expect(quote([{ sku: hoops, qty: 1 }, { sku: ring, qty: 1 }, { sku: pump, qty: 1 }]).bundleDiscount).toBe(8700);
    expect(quote([{ sku: ring, qty: 2 }]).bundleDiscount).toBe(7800);
  });
  it('charges delivery below the threshold and waives it above', () => {
    expect(quote([{ sku: scarf, qty: 1 }]).delivery).toBe(1500);
    expect(quote([{ sku: pump, qty: 1 }]).delivery).toBe(0);
    expect(quote([{ sku: pump, qty: 1 }], { delivery: 'express' }).delivery).toBe(3000);
    expect(quote([]).total).toBe(0);
  });
  it('applies promo codes after the set, never below zero, and honours the minimum', () => {
    const l = [{ sku: scent, qty: 1 }];
    expect(quote(l, { promo: { code: 'A', percent: 10 } }).promoDiscount).toBe(1950);
    expect(quote([{ sku: ring, qty: 2 }], { promo: { code: 'A', percent: 10 } }).promoDiscount).toBe(7020);
    expect(quote(l, { promo: { code: 'A', amount: 999999 } }).total).toBe(1500);
    expect(quote(l, { promo: { code: 'A', percent: 10, minSubtotal: 50000 } }).promo).toBeNull();
  });
  it('always adds up, for every variant', () => {
    for (const sku of allSkus()) {
      const q = quote([{ sku, qty: 2 }, ...(sku === hoops ? [] : [{ sku: hoops, qty: 1 }])], { promo: { code: 'X', percent: 7 } });
      expect(Number.isInteger(q.total)).toBe(true);
      expect(q.subtotal - q.bundleDiscount - q.promoDiscount + q.delivery + q.tax).toBe(q.total);
    }
  });
  it('prefers live prices', () => expect(quote([{ sku: pump, qty: 1 }], { priceOf: () => 100 }).subtotal).toBe(100));
  it('formats money', () => { expect(money(119900)).toBe('€1,199'); expect(money(129999)).toBe('€1,299.99'); });
});

describe('validation', () => {
  const ok = { lines: [{ sku: pump, qty: 1 }], delivery: 'standard', email: ' A@B.co ', payment: 'card', expectedTotal: 1, address: { name: 'A', line1: 'x', city: 'y', postcode: '1', country: 'FR', phone: '+1 555 010 0000' } };
  it('normalises good input', () => expect(orderRequest.parse(ok).email).toBe('a@b.co'));
  it.each([['no lines', { lines: [] }], ['too many', { lines: [{ sku: pump, qty: policy.maxPerLine + 1 }] }], ['fraction', { lines: [{ sku: pump, qty: 1.5 }] }], ['duplicate', { lines: [{ sku: pump, qty: 1 }, { sku: pump, qty: 1 }] }], ['bad payment', { payment: 'free' }], ['bad email', { email: 'nope' }]])('refuses %s', (_, patch) => expect(orderRequest.safeParse({ ...ok, ...patch }).success).toBe(false));
  it('checks returns and messages', () => {
    expect(returnRequest.safeParse({ lines: [{ sku: pump, qty: 1 }], reason: 'fit' }).success).toBe(true);
    for (const bad of [{ lines: [], reason: 'fit' }, { lines: [{ sku: pump, qty: 0 }], reason: 'fit' }, { lines: [{ sku: pump, qty: 1 }], reason: 'boredom' }]) expect(returnRequest.safeParse(bad).success).toBe(false);
    expect(supportRequest.safeParse({ name: 'A', email: 'a@b.co', topic: 'sizing', body: 'Hello' }).success).toBe(true);
    expect(supportRequest.safeParse({ name: 'A', email: 'a@b.co', topic: 'designer', body: 'Two coats' }).success).toBe(true);
    expect(supportRequest.safeParse({ name: 'A', email: 'a@b.co', topic: 'sizing', body: ' ' }).success).toBe(false);
  });
});
