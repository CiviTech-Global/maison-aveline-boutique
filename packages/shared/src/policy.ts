/**
 * Commercial terms. These are drafts written for the build, not decisions the business has made.
 * Confirm every line before taking real orders: the site prints them word for word.
 */
export const policy = {
  storeName: 'NOIRÉ',
  currency: 'EUR',
  /** Added to the total. Zero means prices are shown as they are, with no VAT or sales tax worked out separately. */
  taxRate: 0,
  shipsTo: ['FR', 'BE', 'DE', 'ES', 'IT', 'NL', 'GB', 'CH', 'US', 'AE'],
  delivery: [
    { id: 'standard', name: 'Standard', detail: '3 to 5 working days', price: 1500, freeFrom: 30000 },
    { id: 'express', name: 'Express', detail: 'Next working day, ordered before 2 pm', price: 3000, freeFrom: null },
  ],
  /** Counted from the day an order is marked delivered. */
  returnsDays: 30,
  /** Never taken back once worn, for hygiene. Staff decide on inspection. */
  sealedOnly: ['ear-line'],
  /** Buying two or more of the Alloy pieces together. */
  set: { name: 'Alloy set', percent: 10, from: 2, products: ['ripple-cuff', 'shard-ring', 'spine-collar'] },
  maxPerLine: 5,
} as const;
export type DeliveryId = (typeof policy.delivery)[number]['id'];
