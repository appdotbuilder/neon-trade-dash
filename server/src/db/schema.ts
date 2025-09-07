import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum, primaryKey } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userRoleEnum = pgEnum('user_role', ['USER', 'ADMIN']);
export const userTierEnum = pgEnum('user_tier', ['BASIC', 'PRO']);
export const currencyEnum = pgEnum('currency', ['NGN', 'USD']);
export const tradeSideEnum = pgEnum('trade_side', ['BUY', 'SELL']);
export const tradeStatusEnum = pgEnum('trade_status', ['PENDING', 'FILLED', 'CANCELED']);
export const transactionTypeEnum = pgEnum('transaction_type', ['DEPOSIT', 'WITHDRAWAL']);
export const transactionStatusEnum = pgEnum('transaction_status', ['PENDING', 'SUCCESS', 'FAILED']);
export const subscriptionPlanEnum = pgEnum('subscription_plan', ['BASIC', 'PRO']);
export const subscriptionStatusEnum = pgEnum('subscription_status', ['ACTIVE', 'EXPIRED']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: userRoleEnum('role').notNull().default('USER'),
  tier: userTierEnum('tier').notNull().default('BASIC'),
  verified: boolean('verified').notNull().default(false),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Balances table
export const balancesTable = pgTable('balances', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  currency: currencyEnum('currency').notNull(),
  amount: numeric('amount', { precision: 18, scale: 2 }).notNull().default('0.00'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Assets table
export const assetsTable = pgTable('assets', {
  symbol: text('symbol').primaryKey(),
  name: text('name').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Holdings table
export const holdingsTable = pgTable('holdings', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  asset_symbol: text('asset_symbol').notNull().references(() => assetsTable.symbol, { onDelete: 'cascade' }),
  quantity: numeric('quantity', { precision: 28, scale: 8 }).notNull().default('0.00000000'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Trades table
export const tradesTable = pgTable('trades', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  asset_symbol: text('asset_symbol').notNull().references(() => assetsTable.symbol, { onDelete: 'cascade' }),
  side: tradeSideEnum('side').notNull(),
  price: numeric('price', { precision: 18, scale: 2 }).notNull(),
  qty: numeric('qty', { precision: 28, scale: 8 }).notNull(),
  status: tradeStatusEnum('status').notNull().default('PENDING'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Transactions table
export const transactionsTable = pgTable('transactions', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  type: transactionTypeEnum('type').notNull(),
  amount: numeric('amount', { precision: 18, scale: 2 }).notNull(),
  status: transactionStatusEnum('status').notNull().default('PENDING'),
  ref: text('ref'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Signals table
export const signalsTable = pgTable('signals', {
  id: serial('id').primaryKey(),
  asset_symbol: text('asset_symbol').notNull().references(() => assetsTable.symbol, { onDelete: 'cascade' }),
  strength: integer('strength').notNull().default(0),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Subscriptions table
export const subscriptionsTable = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  plan: subscriptionPlanEnum('plan').notNull().default('BASIC'),
  status: subscriptionStatusEnum('status').notNull().default('ACTIVE'),
  current_period_end: timestamp('current_period_end').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(usersTable, ({ many, one }) => ({
  balances: many(balancesTable),
  holdings: many(holdingsTable),
  trades: many(tradesTable),
  transactions: many(transactionsTable),
  subscription: one(subscriptionsTable),
}));

export const balancesRelations = relations(balancesTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [balancesTable.user_id],
    references: [usersTable.id],
  }),
}));

export const assetsRelations = relations(assetsTable, ({ many }) => ({
  holdings: many(holdingsTable),
  trades: many(tradesTable),
  signals: many(signalsTable),
}));

export const holdingsRelations = relations(holdingsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [holdingsTable.user_id],
    references: [usersTable.id],
  }),
  asset: one(assetsTable, {
    fields: [holdingsTable.asset_symbol],
    references: [assetsTable.symbol],
  }),
}));

export const tradesRelations = relations(tradesTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [tradesTable.user_id],
    references: [usersTable.id],
  }),
  asset: one(assetsTable, {
    fields: [tradesTable.asset_symbol],
    references: [assetsTable.symbol],
  }),
}));

export const transactionsRelations = relations(transactionsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [transactionsTable.user_id],
    references: [usersTable.id],
  }),
}));

export const signalsRelations = relations(signalsTable, ({ one }) => ({
  asset: one(assetsTable, {
    fields: [signalsTable.asset_symbol],
    references: [assetsTable.symbol],
  }),
}));

export const subscriptionsRelations = relations(subscriptionsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [subscriptionsTable.user_id],
    references: [usersTable.id],
  }),
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;
export type Balance = typeof balancesTable.$inferSelect;
export type NewBalance = typeof balancesTable.$inferInsert;
export type Asset = typeof assetsTable.$inferSelect;
export type NewAsset = typeof assetsTable.$inferInsert;
export type Holding = typeof holdingsTable.$inferSelect;
export type NewHolding = typeof holdingsTable.$inferInsert;
export type Trade = typeof tradesTable.$inferSelect;
export type NewTrade = typeof tradesTable.$inferInsert;
export type Transaction = typeof transactionsTable.$inferSelect;
export type NewTransaction = typeof transactionsTable.$inferInsert;
export type Signal = typeof signalsTable.$inferSelect;
export type NewSignal = typeof signalsTable.$inferInsert;
export type Subscription = typeof subscriptionsTable.$inferSelect;
export type NewSubscription = typeof subscriptionsTable.$inferInsert;

// Export all tables for proper query building
export const tables = {
  users: usersTable,
  balances: balancesTable,
  assets: assetsTable,
  holdings: holdingsTable,
  trades: tradesTable,
  transactions: transactionsTable,
  signals: signalsTable,
  subscriptions: subscriptionsTable,
};