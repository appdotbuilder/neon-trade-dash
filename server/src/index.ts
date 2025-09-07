import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import schemas
import {
  registerInputSchema,
  loginInputSchema,
  createTradeInputSchema,
  listTradesInputSchema,
  depositInputSchema,
  withdrawInputSchema,
  getSignalInputSchema
} from './schema';

// Import handlers
import { register } from './handlers/auth_register';
import { login } from './handlers/auth_login';
import { me } from './handlers/auth_me';
import { getUserBalance } from './handlers/get_user_balance';
import { getHoldings } from './handlers/get_holdings';
import { listAssets } from './handlers/list_assets';
import { listTrades } from './handlers/list_trades';
import { createTrade } from './handlers/create_trade';
import { listTransactions } from './handlers/list_transactions';
import { deposit } from './handlers/deposit';
import { withdraw } from './handlers/withdraw';
import { listSignals } from './handlers/list_signals';
import { getSignal } from './handlers/get_signal';
import { getSubscription } from './handlers/get_subscription';
import { upgradeToPro } from './handlers/upgrade_to_pro';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Auth procedures
  auth: router({
    register: publicProcedure
      .input(registerInputSchema)
      .mutation(({ input }) => register(input)),
    
    login: publicProcedure
      .input(loginInputSchema)
      .mutation(({ input }) => login(input)),
    
    me: publicProcedure
      .query(() => me()),
  }),

  // Balance procedures
  balances: router({
    getUserBalance: publicProcedure
      .query(() => getUserBalance()),
    
    getHoldings: publicProcedure
      .query(() => getHoldings()),
  }),

  // Asset procedures
  assets: router({
    list: publicProcedure
      .query(() => listAssets()),
  }),

  // Trade procedures
  trades: router({
    list: publicProcedure
      .input(listTradesInputSchema.optional())
      .query(({ input }) => listTrades(input)),
    
    create: publicProcedure
      .input(createTradeInputSchema)
      .mutation(({ input }) => createTrade(input)),
  }),

  // Transaction procedures
  transactions: router({
    list: publicProcedure
      .query(() => listTransactions()),
    
    deposit: publicProcedure
      .input(depositInputSchema)
      .mutation(({ input }) => deposit(input)),
    
    withdraw: publicProcedure
      .input(withdrawInputSchema)
      .mutation(({ input }) => withdraw(input)),
  }),

  // Signal procedures
  signals: router({
    list: publicProcedure
      .query(() => listSignals()),
    
    get: publicProcedure
      .input(getSignalInputSchema)
      .query(({ input }) => getSignal(input)),
    
    // Subscription for real-time signal updates
    onUpdate: publicProcedure
      .subscription(async function* () {
        // This is a placeholder for real-time signal updates
        // In a real implementation, this would use WebSocket or Server-Sent Events
        while (true) {
          // Mock signal update every 5 seconds
          await new Promise(resolve => setTimeout(resolve, 5000));
          
          // Emit mock signal update
          yield {
            asset_symbol: 'BTC',
            strength: Math.floor(Math.random() * 101),
            updated_at: new Date()
          };
        }
      }),
  }),

  // Subscription procedures
  subscription: router({
    get: publicProcedure
      .query(() => getSubscription()),
    
    upgradeToPro: publicProcedure
      .mutation(() => upgradeToPro()),
  }),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start().catch(console.error);