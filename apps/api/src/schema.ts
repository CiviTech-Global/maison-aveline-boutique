import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, jsonb, pgTable, primaryKey, serial, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import type { Address, Line, OrderStatus, ReturnReason, ReturnStatus, Topic } from '@noire/shared';

const at = (name: string) => timestamp(name, { withTimezone: true });
const created = at('created_at').notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(), email: text().notNull().unique(), name: text().notNull(), passwordHash: text('password_hash').notNull(),
  role: text().$type<'customer' | 'admin'>().notNull().default('customer'), createdAt: created,
});
export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(), userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), expiresAt: at('expires_at').notNull(),
}, (t) => [index().on(t.userId)]);
export const resets = pgTable('password_resets', {
  tokenHash: text('token_hash').primaryKey(), userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), expiresAt: at('expires_at').notNull(),
});
export const addresses = pgTable('addresses', {
  id: uuid().primaryKey().defaultRandom(), userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), data: jsonb().$type<Address>().notNull(), createdAt: created,
}, (t) => [index().on(t.userId)]);
export const saved = pgTable('saved', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }), cart: jsonb().$type<Line[]>().notNull().default([]), wishlist: jsonb().$type<string[]>().notNull().default([]),
});

export const variants = pgTable('variants', {
  sku: text().primaryKey(), productId: text('product_id').notNull(), price: integer().notNull(), stock: integer().notNull().default(0), updatedAt: at('updated_at').notNull().defaultNow(),
}, (t) => [check('stock_not_negative', sql`${t.stock} >= 0`), check('price_positive', sql`${t.price} > 0`)]);
/** A drop: the piece can be seen, but not ordered, until it opens. No row means it is on sale. */
export const drops = pgTable('drops', { productId: text('product_id').primaryKey(), opensAt: at('opens_at').notNull() });
export const promos = pgTable('promos', {
  code: text().primaryKey(), percent: integer(), amount: integer(), minSubtotal: integer('min_subtotal').notNull().default(0), endsAt: at('ends_at'), maxUses: integer('max_uses'), uses: integer().notNull().default(0), active: boolean().notNull().default(true),
}, (t) => [check('one_kind', sql`(${t.percent} is null) <> (${t.amount} is null)`), check('percent_range', sql`${t.percent} between 1 and 90`)]);

export const orders = pgTable('orders', {
  id: uuid().primaryKey().defaultRandom(), seq: serial().notNull(), userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }), email: text().notNull(),
  status: text().$type<OrderStatus>().notNull(), payment: text().$type<'card' | 'on_delivery'>().notNull(), paidAt: at('paid_at'), refundedAt: at('refunded_at'),
  sessionId: text('session_id').unique(), paymentIntent: text('payment_intent'), payUrl: text('pay_url'),
  subtotal: integer().notNull(), bundleDiscount: integer('bundle_discount').notNull(), promoDiscount: integer('promo_discount').notNull(), promo: text(),
  deliveryPrice: integer('delivery_price').notNull(), tax: integer().notNull(), total: integer().notNull(),
  delivery: text().notNull(), address: jsonb().$type<Address>().notNull(), tracking: text(),
  idempotencyKey: text('idempotency_key').notNull().unique(), accessHash: text('access_hash').notNull(), createdAt: created,
}, (t) => [index().on(t.userId), index().on(t.status)]);
export const orderLines = pgTable('order_lines', {
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }), sku: text().notNull(), productId: text('product_id').notNull(), name: text().notNull(), detail: text().notNull(), unit: integer().notNull(), qty: integer().notNull(),
}, (t) => [primaryKey({ columns: [t.orderId, t.sku] }), index().on(t.productId)]);
export const orderEvents = pgTable('order_events', {
  id: serial().primaryKey(), orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }), status: text().$type<OrderStatus>().notNull(), note: text().notNull().default(''), createdAt: created,
}, (t) => [index().on(t.orderId)]);

export const returns = pgTable('returns', {
  id: uuid().primaryKey().defaultRandom(), seq: serial().notNull(), orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }), status: text().$type<ReturnStatus>().notNull().default('requested'),
  lines: jsonb().$type<Line[]>().notNull(), reason: text().$type<ReturnReason>().notNull(), note: text().notNull().default(''), reply: text().notNull().default(''),
  /** What the shop owes for these pieces, worked out when the return is asked for. Staff may change it before refunding. */
  refund: integer().notNull(), createdAt: created, updatedAt: at('updated_at').notNull().defaultNow(),
}, (t) => [index().on(t.orderId), index().on(t.status), check('refund_not_negative', sql`${t.refund} >= 0`)]);
export const messages = pgTable('messages', {
  id: uuid().primaryKey().defaultRandom(), userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }), name: text().notNull(), email: text().notNull(), topic: text().$type<Topic>().notNull(), order: text().notNull().default(''),
  body: text().notNull(), reply: text().notNull().default(''), closedAt: at('closed_at'), createdAt: created,
}, (t) => [index().on(t.createdAt)]);

export const reviews = pgTable('reviews', {
  id: uuid().primaryKey().defaultRandom(), productId: text('product_id').notNull(), userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), rating: integer().notNull(), title: text().notNull(), body: text().notNull(), hidden: boolean().notNull().default(false), createdAt: created,
}, (t) => [unique().on(t.userId, t.productId), index().on(t.productId), check('rating_range', sql`${t.rating} between 1 and 5`)]);
export const stockAlerts = pgTable('stock_alerts', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), sku: text().notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.sku] })]);
export const notifications = pgTable('notifications', {
  id: uuid().primaryKey().defaultRandom(), userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), title: text().notNull(), href: text().notNull(), readAt: at('read_at'), createdAt: created,
}, (t) => [index().on(t.userId)]);
