import { db } from '../db';
import { balancesTable, holdingsTable, assetsTable } from '../db/schema';
import { type UserBalanceResponse } from '../schema';
import { eq } from 'drizzle-orm';

export async function getUserBalance(userId: number = 1): Promise<UserBalanceResponse> {
  try {
    // Fetch user balances
    const balances = await db.select()
      .from(balancesTable)
      .where(eq(balancesTable.user_id, userId))
      .execute();

    // Fetch user holdings with asset information
    const holdingsWithAssets = await db.select()
      .from(holdingsTable)
      .innerJoin(assetsTable, eq(holdingsTable.asset_symbol, assetsTable.symbol))
      .where(eq(holdingsTable.user_id, userId))
      .execute();

    // Convert numeric fields to numbers and format the response
    const formattedBalances = balances.map(balance => ({
      ...balance,
      amount: parseFloat(balance.amount) // Convert numeric to number
    }));

    const formattedHoldings = holdingsWithAssets.map(result => ({
      id: result.holdings.id,
      user_id: result.holdings.user_id,
      asset_symbol: result.holdings.asset_symbol,
      quantity: parseFloat(result.holdings.quantity), // Convert numeric to number
      created_at: result.holdings.created_at,
      asset: {
        symbol: result.assets.symbol,
        name: result.assets.name,
        created_at: result.assets.created_at
      }
    }));

    return {
      balances: formattedBalances,
      holdings: formattedHoldings
    };
  } catch (error) {
    console.error('Failed to get user balance:', error);
    throw error;
  }
}