import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, assetsTable, holdingsTable } from '../db/schema';
import { getHoldings } from '../handlers/get_holdings';

describe('getHoldings', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array for user with no holdings', async () => {
    // Create a user with ID 1 (hardcoded in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User'
      })
      .execute();

    const result = await getHoldings();
    expect(result).toEqual([]);
  });

  it('should return holdings for user with assets', async () => {
    // Create test user with ID 1 (hardcoded in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User'
      })
      .execute();

    // Create test assets
    await db.insert(assetsTable)
      .values([
        { symbol: 'BTC', name: 'Bitcoin' },
        { symbol: 'ETH', name: 'Ethereum' }
      ])
      .execute();

    // Create test holdings
    const [btcHolding, ethHolding] = await db.insert(holdingsTable)
      .values([
        {
          user_id: 1,
          asset_symbol: 'BTC',
          quantity: '1.50000000'
        },
        {
          user_id: 1,
          asset_symbol: 'ETH',
          quantity: '10.25000000'
        }
      ])
      .returning()
      .execute();

    const result = await getHoldings();

    expect(result).toHaveLength(2);
    
    // Test BTC holding
    const btcResult = result.find(h => h.asset_symbol === 'BTC');
    expect(btcResult).toBeDefined();
    expect(btcResult!.id).toEqual(btcHolding.id);
    expect(btcResult!.user_id).toEqual(1);
    expect(btcResult!.asset_symbol).toEqual('BTC');
    expect(btcResult!.quantity).toEqual(1.5);
    expect(typeof btcResult!.quantity).toEqual('number');
    expect(btcResult!.created_at).toBeInstanceOf(Date);

    // Test ETH holding
    const ethResult = result.find(h => h.asset_symbol === 'ETH');
    expect(ethResult).toBeDefined();
    expect(ethResult!.id).toEqual(ethHolding.id);
    expect(ethResult!.user_id).toEqual(1);
    expect(ethResult!.asset_symbol).toEqual('ETH');
    expect(ethResult!.quantity).toEqual(10.25);
    expect(typeof ethResult!.quantity).toEqual('number');
    expect(ethResult!.created_at).toBeInstanceOf(Date);
  });

  it('should only return holdings for the authenticated user', async () => {
    // Create two users - one with ID 1 (hardcoded in handler) and another
    await db.insert(usersTable)
      .values([
        {
          id: 1,
          email: 'user1@example.com',
          name: 'User 1'
        },
        {
          id: 2,
          email: 'user2@example.com',
          name: 'User 2'
        }
      ])
      .execute();

    // Create test asset
    await db.insert(assetsTable)
      .values({ symbol: 'BTC', name: 'Bitcoin' })
      .execute();

    // Create holdings for both users
    await db.insert(holdingsTable)
      .values([
        {
          user_id: 1,
          asset_symbol: 'BTC',
          quantity: '1.00000000'
        },
        {
          user_id: 2,
          asset_symbol: 'BTC',
          quantity: '2.00000000'
        }
      ])
      .execute();

    // Handler should only return holdings for user 1
    const result = await getHoldings();

    expect(result).toHaveLength(1);
    expect(result[0].user_id).toEqual(1);
    expect(result[0].quantity).toEqual(1.0);
  });

  it('should handle multiple holdings for same user', async () => {
    // Create test user with ID 1 (hardcoded in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User'
      })
      .execute();

    // Create multiple test assets
    await db.insert(assetsTable)
      .values([
        { symbol: 'BTC', name: 'Bitcoin' },
        { symbol: 'ETH', name: 'Ethereum' },
        { symbol: 'ADA', name: 'Cardano' }
      ])
      .execute();

    // Create multiple holdings for the same user
    await db.insert(holdingsTable)
      .values([
        {
          user_id: 1,
          asset_symbol: 'BTC',
          quantity: '0.50000000'
        },
        {
          user_id: 1,
          asset_symbol: 'ETH',
          quantity: '5.25000000'
        },
        {
          user_id: 1,
          asset_symbol: 'ADA',
          quantity: '1000.00000000'
        }
      ])
      .execute();

    const result = await getHoldings();

    expect(result).toHaveLength(3);
    expect(result.every(h => h.user_id === 1)).toBe(true);
    
    const symbols = result.map(h => h.asset_symbol).sort();
    expect(symbols).toEqual(['ADA', 'BTC', 'ETH']);

    const quantities = result.reduce((acc, h) => {
      acc[h.asset_symbol] = h.quantity;
      return acc;
    }, {} as Record<string, number>);

    expect(quantities['BTC']).toEqual(0.5);
    expect(quantities['ETH']).toEqual(5.25);
    expect(quantities['ADA']).toEqual(1000.0);
  });

  it('should handle precise decimal quantities correctly', async () => {
    // Create test user with ID 1 (hardcoded in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User'
      })
      .execute();

    // Create test asset
    await db.insert(assetsTable)
      .values({ symbol: 'BTC', name: 'Bitcoin' })
      .execute();

    // Create holding with precise decimal quantity
    await db.insert(holdingsTable)
      .values({
        user_id: 1,
        asset_symbol: 'BTC',
        quantity: '0.12345678' // Max precision for crypto holdings
      })
      .execute();

    const result = await getHoldings();

    expect(result).toHaveLength(1);
    expect(result[0].quantity).toEqual(0.12345678);
    expect(typeof result[0].quantity).toEqual('number');
  });
});