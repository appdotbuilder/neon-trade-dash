import { db } from '../db';
import { tradesTable } from '../db/schema';
import { type ListTradesInput, type Trade } from '../schema';
import { eq, and } from 'drizzle-orm';
import { type SQL } from 'drizzle-orm';

export const listTrades = async (input?: ListTradesInput): Promise<Trade[]> => {
  try {
    // TODO: Get userId from authentication context
    // For now, using hardcoded user ID - in production, this should come from JWT token or session
    const userId = 1;

    // Build conditions array
    const conditions: SQL<unknown>[] = [eq(tradesTable.user_id, userId)];

    // Add status filter if provided
    if (input?.status) {
      conditions.push(eq(tradesTable.status, input.status));
    }

    // Build and execute query
    const results = await db.select()
      .from(tradesTable)
      .where(and(...conditions))
      .execute();

    // Convert numeric fields back to numbers before returning
    return results.map(trade => ({
      ...trade,
      price: parseFloat(trade.price),
      qty: parseFloat(trade.qty)
    }));
  } catch (error) {
    console.error('List trades failed:', error);
    throw error;
  }
};