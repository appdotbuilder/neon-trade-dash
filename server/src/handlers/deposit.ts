import { db } from '../db';
import { transactionsTable } from '../db/schema';
import { type DepositInput, type Transaction } from '../schema';

export const deposit = async (input: DepositInput): Promise<Transaction> => {
  try {
    // TODO: Get actual user ID from authentication context
    // For now, using mock user ID similar to other handlers
    const userId = 1;
    
    // Generate unique reference for the deposit
    const ref = `DEP_${Date.now()}_${userId}`;

    // Insert transaction record
    const result = await db.insert(transactionsTable)
      .values({
        user_id: userId,
        type: 'DEPOSIT',
        amount: input.amount.toString(), // Convert number to string for numeric column
        status: 'PENDING',
        ref: ref
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const transaction = result[0];
    return {
      ...transaction,
      amount: parseFloat(transaction.amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Deposit creation failed:', error);
    throw error;
  }
};