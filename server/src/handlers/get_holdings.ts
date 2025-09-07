import { db } from '../db';
import { holdingsTable, assetsTable } from '../db/schema';
import { type Holding } from '../schema';
import { eq } from 'drizzle-orm';

export const getHoldings = async (): Promise<Holding[]> => {
  // In a real implementation, this would get user_id from authentication context
  const user_id = 1; // Mock user ID for now
  try {
    // Query holdings with asset details using inner join
    const results = await db.select()
      .from(holdingsTable)
      .innerJoin(assetsTable, eq(holdingsTable.asset_symbol, assetsTable.symbol))
      .where(eq(holdingsTable.user_id, user_id))
      .execute();

    // Transform the joined results and convert numeric fields
    return results.map(result => ({
      id: result.holdings.id,
      user_id: result.holdings.user_id,
      asset_symbol: result.holdings.asset_symbol,
      quantity: parseFloat(result.holdings.quantity), // Convert numeric string to number
      created_at: result.holdings.created_at
    }));
  } catch (error) {
    console.error('Failed to get holdings:', error);
    throw error;
  }
};