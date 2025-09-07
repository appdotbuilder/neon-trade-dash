import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, balancesTable, assetsTable, holdingsTable } from '../db/schema';
import { getUserBalance } from '../handlers/get_user_balance';

describe('getUserBalance', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty balances and holdings for user with no data', async () => {
    // Create a user first
    const users = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User'
      })
      .returning()
      .execute();

    const result = await getUserBalance(users[0].id);

    expect(result.balances).toEqual([]);
    expect(result.holdings).toEqual([]);
  });

  it('should return user balances correctly', async () => {
    // Create a user
    const users = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User'
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create balances for the user
    await db.insert(balancesTable)
      .values([
        {
          user_id: userId,
          currency: 'NGN',
          amount: '1000.50'
        },
        {
          user_id: userId,
          currency: 'USD',
          amount: '250.75'
        }
      ])
      .execute();

    const result = await getUserBalance(userId);

    expect(result.balances).toHaveLength(2);
    
    // Check NGN balance
    const ngnBalance = result.balances.find(b => b.currency === 'NGN');
    expect(ngnBalance).toBeDefined();
    expect(ngnBalance!.amount).toEqual(1000.50);
    expect(typeof ngnBalance!.amount).toBe('number');
    expect(ngnBalance!.user_id).toEqual(userId);
    expect(ngnBalance!.created_at).toBeInstanceOf(Date);

    // Check USD balance
    const usdBalance = result.balances.find(b => b.currency === 'USD');
    expect(usdBalance).toBeDefined();
    expect(usdBalance!.amount).toEqual(250.75);
    expect(typeof usdBalance!.amount).toBe('number');
    expect(usdBalance!.user_id).toEqual(userId);
  });

  it('should return user holdings with asset information', async () => {
    // Create a user
    const users = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User'
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create assets
    await db.insert(assetsTable)
      .values([
        {
          symbol: 'BTC',
          name: 'Bitcoin'
        },
        {
          symbol: 'ETH',
          name: 'Ethereum'
        }
      ])
      .execute();

    // Create holdings for the user
    await db.insert(holdingsTable)
      .values([
        {
          user_id: userId,
          asset_symbol: 'BTC',
          quantity: '0.50000000'
        },
        {
          user_id: userId,
          asset_symbol: 'ETH',
          quantity: '10.25000000'
        }
      ])
      .execute();

    const result = await getUserBalance(userId);

    expect(result.holdings).toHaveLength(2);

    // Check BTC holding
    const btcHolding = result.holdings.find(h => h.asset_symbol === 'BTC');
    expect(btcHolding).toBeDefined();
    expect(btcHolding!.quantity).toEqual(0.5);
    expect(typeof btcHolding!.quantity).toBe('number');
    expect(btcHolding!.user_id).toEqual(userId);
    expect(btcHolding!.asset).toBeDefined();
    expect(btcHolding!.asset.symbol).toEqual('BTC');
    expect(btcHolding!.asset.name).toEqual('Bitcoin');
    expect(btcHolding!.asset.created_at).toBeInstanceOf(Date);
    expect(btcHolding!.created_at).toBeInstanceOf(Date);

    // Check ETH holding
    const ethHolding = result.holdings.find(h => h.asset_symbol === 'ETH');
    expect(ethHolding).toBeDefined();
    expect(ethHolding!.quantity).toEqual(10.25);
    expect(typeof ethHolding!.quantity).toBe('number');
    expect(ethHolding!.asset.symbol).toEqual('ETH');
    expect(ethHolding!.asset.name).toEqual('Ethereum');
  });

  it('should return both balances and holdings for a complete user', async () => {
    // Create a user
    const users = await db.insert(usersTable)
      .values({
        email: 'complete@example.com',
        name: 'Complete User'
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create balances
    await db.insert(balancesTable)
      .values([
        {
          user_id: userId,
          currency: 'NGN',
          amount: '500000.00'
        },
        {
          user_id: userId,
          currency: 'USD',
          amount: '1200.00'
        }
      ])
      .execute();

    // Create asset
    await db.insert(assetsTable)
      .values({
        symbol: 'BTC',
        name: 'Bitcoin'
      })
      .execute();

    // Create holding
    await db.insert(holdingsTable)
      .values({
        user_id: userId,
        asset_symbol: 'BTC',
        quantity: '2.50000000'
      })
      .execute();

    const result = await getUserBalance(userId);

    // Verify balances
    expect(result.balances).toHaveLength(2);
    expect(result.balances.some(b => b.currency === 'NGN' && b.amount === 500000.00)).toBe(true);
    expect(result.balances.some(b => b.currency === 'USD' && b.amount === 1200.00)).toBe(true);

    // Verify holdings
    expect(result.holdings).toHaveLength(1);
    expect(result.holdings[0].asset_symbol).toEqual('BTC');
    expect(result.holdings[0].quantity).toEqual(2.5);
    expect(result.holdings[0].asset.name).toEqual('Bitcoin');
  });

  it('should only return data for the specified user', async () => {
    // Create two users
    const users = await db.insert(usersTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One'
        },
        {
          email: 'user2@example.com',
          name: 'User Two'
        }
      ])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

    // Create balances for both users
    await db.insert(balancesTable)
      .values([
        {
          user_id: user1Id,
          currency: 'NGN',
          amount: '1000.00'
        },
        {
          user_id: user2Id,
          currency: 'NGN',
          amount: '2000.00'
        }
      ])
      .execute();

    // Create asset
    await db.insert(assetsTable)
      .values({
        symbol: 'BTC',
        name: 'Bitcoin'
      })
      .execute();

    // Create holdings for both users
    await db.insert(holdingsTable)
      .values([
        {
          user_id: user1Id,
          asset_symbol: 'BTC',
          quantity: '1.00000000'
        },
        {
          user_id: user2Id,
          asset_symbol: 'BTC',
          quantity: '3.00000000'
        }
      ])
      .execute();

    // Get balance for user1 only
    const result = await getUserBalance(user1Id);

    // Should only return user1's data
    expect(result.balances).toHaveLength(1);
    expect(result.balances[0].user_id).toEqual(user1Id);
    expect(result.balances[0].amount).toEqual(1000.00);

    expect(result.holdings).toHaveLength(1);
    expect(result.holdings[0].user_id).toEqual(user1Id);
    expect(result.holdings[0].quantity).toEqual(1.0);
  });

  it('should handle large numeric values correctly', async () => {
    // Create a user
    const users = await db.insert(usersTable)
      .values({
        email: 'whale@example.com',
        name: 'Crypto Whale'
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create balance with large amount
    await db.insert(balancesTable)
      .values({
        user_id: userId,
        currency: 'NGN',
        amount: '999999999.99' // Large amount
      })
      .execute();

    // Create asset
    await db.insert(assetsTable)
      .values({
        symbol: 'BTC',
        name: 'Bitcoin'
      })
      .execute();

    // Create holding with precise quantity
    await db.insert(holdingsTable)
      .values({
        user_id: userId,
        asset_symbol: 'BTC',
        quantity: '123.12345678' // 8 decimal places
      })
      .execute();

    const result = await getUserBalance(userId);

    // Verify numeric conversion handles large values
    expect(result.balances[0].amount).toEqual(999999999.99);
    expect(typeof result.balances[0].amount).toBe('number');

    // Verify precise decimal handling
    expect(result.holdings[0].quantity).toEqual(123.12345678);
    expect(typeof result.holdings[0].quantity).toBe('number');
  });
});