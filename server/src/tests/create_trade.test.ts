import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, assetsTable, balancesTable, holdingsTable, tradesTable } from '../db/schema';
import { type CreateTradeInput } from '../schema';
import { createTrade } from '../handlers/create_trade';
import { eq, and } from 'drizzle-orm';

describe('createTrade', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Test setup helper to create prerequisite data
  const setupTestData = async () => {
    // Create a test user
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create test assets
    await db.insert(assetsTable)
      .values([
        { symbol: 'BTC', name: 'Bitcoin' },
        { symbol: 'ETH', name: 'Ethereum' }
      ])
      .execute();

    // Create NGN balance for the user
    await db.insert(balancesTable)
      .values({
        user_id: 1,
        currency: 'NGN',
        amount: '10000.00'
      })
      .execute();

    // Create some BTC holdings for sell tests
    await db.insert(holdingsTable)
      .values({
        user_id: 1,
        asset_symbol: 'BTC',
        quantity: '0.50000000'
      })
      .execute();
  };

  const validBuyInput: CreateTradeInput = {
    asset_symbol: 'BTC',
    side: 'BUY',
    price: 50000,
    qty: 0.1
  };

  const validSellInput: CreateTradeInput = {
    asset_symbol: 'BTC',
    side: 'SELL',
    price: 50000,
    qty: 0.2
  };

  it('should create a buy trade successfully', async () => {
    await setupTestData();

    const result = await createTrade(validBuyInput);

    // Verify trade properties
    expect(result.user_id).toBe(1);
    expect(result.asset_symbol).toBe('BTC');
    expect(result.side).toBe('BUY');
    expect(result.price).toBe(50000);
    expect(typeof result.price).toBe('number');
    expect(result.qty).toBe(0.1);
    expect(typeof result.qty).toBe('number');
    expect(result.status).toBe('PENDING');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a sell trade successfully', async () => {
    await setupTestData();

    const result = await createTrade(validSellInput);

    // Verify trade properties
    expect(result.user_id).toBe(1);
    expect(result.asset_symbol).toBe('BTC');
    expect(result.side).toBe('SELL');
    expect(result.price).toBe(50000);
    expect(result.qty).toBe(0.2);
    expect(result.status).toBe('PENDING');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save trade to database with correct numeric conversion', async () => {
    await setupTestData();

    const result = await createTrade(validBuyInput);

    // Query database to verify the trade was saved correctly
    const trades = await db.select()
      .from(tradesTable)
      .where(eq(tradesTable.id, result.id))
      .execute();

    expect(trades).toHaveLength(1);
    const savedTrade = trades[0];
    expect(savedTrade.user_id).toBe(1);
    expect(savedTrade.asset_symbol).toBe('BTC');
    expect(savedTrade.side).toBe('BUY');
    expect(parseFloat(savedTrade.price)).toBe(50000);
    expect(parseFloat(savedTrade.qty)).toBe(0.1);
    expect(savedTrade.status).toBe('PENDING');
    expect(savedTrade.created_at).toBeInstanceOf(Date);
  });

  it('should reject trade for non-existent asset', async () => {
    await setupTestData();

    const invalidInput: CreateTradeInput = {
      asset_symbol: 'INVALID',
      side: 'BUY',
      price: 100,
      qty: 1
    };

    await expect(createTrade(invalidInput)).rejects.toThrow(/asset invalid not found/i);
  });

  it('should reject buy trade with insufficient NGN balance', async () => {
    await setupTestData();

    const expensiveInput: CreateTradeInput = {
      asset_symbol: 'BTC',
      side: 'BUY',
      price: 100000,
      qty: 1 // This would cost 100,000 NGN, but user only has 10,000
    };

    await expect(createTrade(expensiveInput)).rejects.toThrow(/insufficient ngn balance/i);
  });

  it('should reject sell trade with insufficient asset holdings', async () => {
    await setupTestData();

    const oversellInput: CreateTradeInput = {
      asset_symbol: 'BTC',
      side: 'SELL',
      price: 50000,
      qty: 1.0 // User only has 0.5 BTC
    };

    await expect(createTrade(oversellInput)).rejects.toThrow(/insufficient btc holdings/i);
  });

  it('should reject sell trade for asset user does not hold', async () => {
    await setupTestData();

    const noHoldingsInput: CreateTradeInput = {
      asset_symbol: 'ETH',
      side: 'SELL',
      price: 3000,
      qty: 1
    };

    await expect(createTrade(noHoldingsInput)).rejects.toThrow(/insufficient eth holdings/i);
  });

  it('should handle exact balance amount for buy trades', async () => {
    await setupTestData();

    // Create a trade that exactly uses the available balance
    const exactBalanceInput: CreateTradeInput = {
      asset_symbol: 'BTC',
      side: 'BUY',
      price: 50000,
      qty: 0.2 // 50000 * 0.2 = 10000, exactly the user's balance
    };

    const result = await createTrade(exactBalanceInput);
    expect(result.price).toBe(50000);
    expect(result.qty).toBe(0.2);
    expect(result.status).toBe('PENDING');
  });

  it('should handle exact holding amount for sell trades', async () => {
    await setupTestData();

    // Create a sell trade that exactly uses all holdings
    const exactHoldingsInput: CreateTradeInput = {
      asset_symbol: 'BTC',
      side: 'SELL',
      price: 50000,
      qty: 0.5 // Exactly the user's BTC holding
    };

    const result = await createTrade(exactHoldingsInput);
    expect(result.price).toBe(50000);
    expect(result.qty).toBe(0.5);
    expect(result.status).toBe('PENDING');
  });

  it('should handle decimal prices and quantities correctly', async () => {
    await setupTestData();

    const decimalInput: CreateTradeInput = {
      asset_symbol: 'BTC',
      side: 'BUY',
      price: 49999.99,
      qty: 0.12345678
    };

    const result = await createTrade(decimalInput);
    expect(result.price).toBe(49999.99);
    expect(result.qty).toBe(0.12345678);
    expect(typeof result.price).toBe('number');
    expect(typeof result.qty).toBe('number');
  });
});