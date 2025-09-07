import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, assetsTable, tradesTable } from '../db/schema';
import { type ListTradesInput } from '../schema';
import { listTrades } from '../handlers/list_trades';
import { eq } from 'drizzle-orm';

describe('listTrades', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let otherUserId: number;

  const setupTestData = async () => {
    // Create test users - ensuring the first user gets ID 1 for the hardcoded handler
    const users = await db.insert(usersTable)
      .values([
        {
          email: 'testuser@example.com',
          name: 'Test User',
          role: 'USER',
          tier: 'BASIC',
          verified: true
        },
        {
          email: 'otheruser@example.com',
          name: 'Other User',
          role: 'USER',
          tier: 'BASIC',
          verified: true
        }
      ])
      .returning()
      .execute();

    testUserId = users[0].id; // This should be 1
    otherUserId = users[1].id;

    // Create test assets
    await db.insert(assetsTable)
      .values([
        { symbol: 'BTC', name: 'Bitcoin' },
        { symbol: 'ETH', name: 'Ethereum' },
        { symbol: 'ADA', name: 'Cardano' }
      ])
      .execute();

    // Create test trades for the test user
    await db.insert(tradesTable)
      .values([
        {
          user_id: testUserId,
          asset_symbol: 'BTC',
          side: 'BUY',
          price: '45000.00',
          qty: '0.001',
          status: 'FILLED'
        },
        {
          user_id: testUserId,
          asset_symbol: 'ETH',
          side: 'SELL',
          price: '3200.50',
          qty: '0.1',
          status: 'PENDING'
        },
        {
          user_id: testUserId,
          asset_symbol: 'ADA',
          side: 'BUY',
          price: '1.25',
          qty: '1000.0',
          status: 'CANCELED'
        },
        {
          user_id: testUserId,
          asset_symbol: 'BTC',
          side: 'SELL',
          price: '46000.00',
          qty: '0.0005',
          status: 'FILLED'
        }
      ])
      .execute();

    // Create trades for other user (should not be returned)
    await db.insert(tradesTable)
      .values([
        {
          user_id: otherUserId,
          asset_symbol: 'BTC',
          side: 'BUY',
          price: '44000.00',
          qty: '0.01',
          status: 'FILLED'
        }
      ])
      .execute();
  };

  it('should list all trades for user without filter', async () => {
    await setupTestData();

    const result = await listTrades();

    expect(result).toHaveLength(4);
    
    // Verify all trades belong to user ID 1 (the hardcoded user in handler)
    result.forEach(trade => {
      expect(trade.user_id).toEqual(1);
      expect(trade.id).toBeDefined();
      expect(trade.created_at).toBeInstanceOf(Date);
      expect(typeof trade.price).toBe('number');
      expect(typeof trade.qty).toBe('number');
    });

    // Check specific trade details
    const btcBuyTrade = result.find(t => t.asset_symbol === 'BTC' && t.side === 'BUY');
    expect(btcBuyTrade).toBeDefined();
    expect(btcBuyTrade!.price).toEqual(45000.00);
    expect(btcBuyTrade!.qty).toEqual(0.001);
    expect(btcBuyTrade!.status).toEqual('FILLED');

    const ethSellTrade = result.find(t => t.asset_symbol === 'ETH' && t.side === 'SELL');
    expect(ethSellTrade).toBeDefined();
    expect(ethSellTrade!.price).toEqual(3200.50);
    expect(ethSellTrade!.qty).toEqual(0.1);
    expect(ethSellTrade!.status).toEqual('PENDING');
  });

  it('should filter trades by status', async () => {
    await setupTestData();

    const input: ListTradesInput = { status: 'FILLED' };
    const result = await listTrades(input);

    expect(result).toHaveLength(2);
    result.forEach(trade => {
      expect(trade.status).toEqual('FILLED');
      expect(trade.user_id).toEqual(1);
    });

    // Verify we get the correct FILLED trades
    const symbols = result.map(t => t.asset_symbol).sort();
    expect(symbols).toEqual(['BTC', 'BTC']);
  });

  it('should filter trades by PENDING status', async () => {
    await setupTestData();

    const input: ListTradesInput = { status: 'PENDING' };
    const result = await listTrades(input);

    expect(result).toHaveLength(1);
    expect(result[0].status).toEqual('PENDING');
    expect(result[0].asset_symbol).toEqual('ETH');
    expect(result[0].side).toEqual('SELL');
    expect(result[0].user_id).toEqual(1);
  });

  it('should filter trades by CANCELED status', async () => {
    await setupTestData();

    const input: ListTradesInput = { status: 'CANCELED' };
    const result = await listTrades(input);

    expect(result).toHaveLength(1);
    expect(result[0].status).toEqual('CANCELED');
    expect(result[0].asset_symbol).toEqual('ADA');
    expect(result[0].side).toEqual('BUY');
    expect(result[0].price).toEqual(1.25);
    expect(result[0].qty).toEqual(1000.0);
  });

  it('should return empty array when user has no trades', async () => {
    // Don't call setupTestData to have no trades for user ID 1
    
    // Create just the user with ID 1 but no trades
    await db.insert(usersTable)
      .values({
        email: 'notradeuser@example.com',
        name: 'No Trade User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create test assets for foreign key constraints
    await db.insert(assetsTable)
      .values([
        { symbol: 'BTC', name: 'Bitcoin' },
        { symbol: 'ETH', name: 'Ethereum' }
      ])
      .execute();

    const result = await listTrades();

    expect(result).toHaveLength(0);
  });

  it('should return empty array when no user exists', async () => {
    // Don't create any users, so user ID 1 doesn't exist
    
    // Create test assets for potential foreign key constraints
    await db.insert(assetsTable)
      .values([
        { symbol: 'BTC', name: 'Bitcoin' },
        { symbol: 'ETH', name: 'Ethereum' }
      ])
      .execute();

    const result = await listTrades();

    expect(result).toHaveLength(0);
  });

  it('should return empty array when status filter matches no trades', async () => {
    // Create user with ID 1 and only FILLED trades
    await db.insert(usersTable)
      .values({
        email: 'filledonly@example.com',
        name: 'Filled Only User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    await db.insert(assetsTable)
      .values({ symbol: 'BTC', name: 'Bitcoin' })
      .execute();

    await db.insert(tradesTable)
      .values({
        user_id: 1, // Use user ID 1 directly
        asset_symbol: 'BTC',
        side: 'BUY',
        price: '50000.00',
        qty: '0.01',
        status: 'FILLED'
      })
      .execute();

    // Filter for PENDING trades when only FILLED exist
    const input: ListTradesInput = { status: 'PENDING' };
    const result = await listTrades(input);

    expect(result).toHaveLength(0);
  });

  it('should verify trades are properly saved to database', async () => {
    await setupTestData();

    const result = await listTrades();

    // Verify data was actually saved by querying directly
    const dbTrades = await db.select()
      .from(tradesTable)
      .where(eq(tradesTable.user_id, 1))
      .execute();

    expect(dbTrades).toHaveLength(4);
    expect(result).toHaveLength(4);

    // Compare handler results with direct DB query
    result.forEach(handlerTrade => {
      const dbTrade = dbTrades.find(t => t.id === handlerTrade.id);
      expect(dbTrade).toBeDefined();
      expect(handlerTrade.price).toEqual(parseFloat(dbTrade!.price));
      expect(handlerTrade.qty).toEqual(parseFloat(dbTrade!.qty));
      expect(handlerTrade.asset_symbol).toEqual(dbTrade!.asset_symbol);
      expect(handlerTrade.side).toEqual(dbTrade!.side);
      expect(handlerTrade.status).toEqual(dbTrade!.status);
    });
  });

  it('should handle numeric conversions correctly', async () => {
    await setupTestData();

    const result = await listTrades();

    result.forEach(trade => {
      expect(typeof trade.price).toBe('number');
      expect(typeof trade.qty).toBe('number');
      expect(trade.price).toBeGreaterThan(0);
      expect(trade.qty).toBeGreaterThan(0);
    });

    // Verify specific numeric conversions
    const btcTrade = result.find(t => t.asset_symbol === 'BTC' && t.price === 45000.00);
    expect(btcTrade).toBeDefined();
    expect(btcTrade!.price).toEqual(45000.00);
    expect(btcTrade!.qty).toEqual(0.001);
  });
});