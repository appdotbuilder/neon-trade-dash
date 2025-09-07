import { z } from 'zod';

// Enums
export const userRoleSchema = z.enum(['USER', 'ADMIN']);
export const userTierSchema = z.enum(['BASIC', 'PRO']);
export const currencySchema = z.enum(['NGN', 'USD']);
export const tradeSideSchema = z.enum(['BUY', 'SELL']);
export const tradeStatusSchema = z.enum(['PENDING', 'FILLED', 'CANCELED']);
export const transactionTypeSchema = z.enum(['DEPOSIT', 'WITHDRAWAL']);
export const transactionStatusSchema = z.enum(['PENDING', 'SUCCESS', 'FAILED']);
export const subscriptionPlanSchema = z.enum(['BASIC', 'PRO']);
export const subscriptionStatusSchema = z.enum(['ACTIVE', 'EXPIRED']);

// User schema
export const userSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  name: z.string(),
  role: userRoleSchema,
  tier: userTierSchema,
  verified: z.boolean(),
  created_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

// Balance schema
export const balanceSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  currency: currencySchema,
  amount: z.number(), // Drizzle numeric returns string, but we'll handle conversion
  created_at: z.coerce.date()
});

export type Balance = z.infer<typeof balanceSchema>;

// Asset schema
export const assetSchema = z.object({
  symbol: z.string(),
  name: z.string(),
  created_at: z.coerce.date()
});

export type Asset = z.infer<typeof assetSchema>;

// Holding schema
export const holdingSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  asset_symbol: z.string(),
  quantity: z.number(), // Drizzle numeric returns string, but we'll handle conversion
  created_at: z.coerce.date()
});

export type Holding = z.infer<typeof holdingSchema>;

// Trade schema
export const tradeSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  asset_symbol: z.string(),
  side: tradeSideSchema,
  price: z.number(), // Drizzle numeric returns string, but we'll handle conversion
  qty: z.number(), // Drizzle numeric returns string, but we'll handle conversion
  status: tradeStatusSchema,
  created_at: z.coerce.date()
});

export type Trade = z.infer<typeof tradeSchema>;

// Transaction schema
export const transactionSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  type: transactionTypeSchema,
  amount: z.number(), // Drizzle numeric returns string, but we'll handle conversion
  status: transactionStatusSchema,
  ref: z.string().nullable(),
  created_at: z.coerce.date()
});

export type Transaction = z.infer<typeof transactionSchema>;

// Signal schema
export const signalSchema = z.object({
  id: z.number(),
  asset_symbol: z.string(),
  strength: z.number().int().min(0).max(100),
  updated_at: z.coerce.date()
});

export type Signal = z.infer<typeof signalSchema>;

// Subscription schema
export const subscriptionSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  plan: subscriptionPlanSchema,
  status: subscriptionStatusSchema,
  current_period_end: z.coerce.date(),
  created_at: z.coerce.date()
});

export type Subscription = z.infer<typeof subscriptionSchema>;

// Input schemas for authentication
export const registerInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1)
});

export type RegisterInput = z.infer<typeof registerInputSchema>;

export const loginInputSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

export type LoginInput = z.infer<typeof loginInputSchema>;

// Input schemas for trades
export const createTradeInputSchema = z.object({
  asset_symbol: z.string(),
  side: tradeSideSchema,
  price: z.number().positive(),
  qty: z.number().positive()
});

export type CreateTradeInput = z.infer<typeof createTradeInputSchema>;

export const listTradesInputSchema = z.object({
  status: tradeStatusSchema.optional()
});

export type ListTradesInput = z.infer<typeof listTradesInputSchema>;

// Input schemas for transactions
export const depositInputSchema = z.object({
  amount: z.number().positive()
});

export type DepositInput = z.infer<typeof depositInputSchema>;

export const withdrawInputSchema = z.object({
  amount: z.number().positive()
});

export type WithdrawInput = z.infer<typeof withdrawInputSchema>;

// Input schemas for signals
export const getSignalInputSchema = z.object({
  asset_symbol: z.string()
});

export type GetSignalInput = z.infer<typeof getSignalInputSchema>;

// Response schemas
export const userBalanceResponseSchema = z.object({
  balances: z.array(balanceSchema),
  holdings: z.array(holdingSchema.extend({
    asset: assetSchema
  }))
});

export type UserBalanceResponse = z.infer<typeof userBalanceResponseSchema>;

export const authResponseSchema = z.object({
  user: userSchema,
  token: z.string().optional()
});

export type AuthResponse = z.infer<typeof authResponseSchema>;