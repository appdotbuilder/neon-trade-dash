import { db } from '../db';
import { transactionsTable } from '../db/schema';
import { type Transaction } from '../schema';
import { eq, desc } from 'drizzle-orm';

export const listTransactions = async (): Promise<Transaction[]> => {
  try {
    // In a real implementation, userId would come from authentication context
    // For now, using a mock user ID for demonstration
    const userId = 1;

    // Query transactions for the user, ordered by most recent first
    const results = await db.select()
      .from(transactionsTable)
      .where(eq(transactionsTable.user_id, userId))
      .orderBy(desc(transactionsTable.created_at))
      .execute();

    // Convert numeric fields back to numbers before returning
    return results.map(transaction => ({
      ...transaction,
      amount: parseFloat(transaction.amount) // Convert string back to number
    }));
  } catch (error) {
    console.error('Transaction listing failed:', error);
    throw error;
  }
};