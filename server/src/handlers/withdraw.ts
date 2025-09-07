import { db } from '../db';
import { transactionsTable, balancesTable } from '../db/schema';
import { type WithdrawInput, type Transaction } from '../schema';
import { eq } from 'drizzle-orm';

export const withdraw = async (input: WithdrawInput): Promise<Transaction> => {
  try {
    // For this implementation, we'll use a hardcoded userId of 1 to match other handlers
    const userId = 1;

    // Check if user has sufficient balance (assuming NGN currency for simplicity)
    const userBalances = await db.select()
      .from(balancesTable)
      .where(eq(balancesTable.user_id, userId))
      .execute();

    const ngnBalance = userBalances.find(balance => balance.currency === 'NGN');
    
    if (!ngnBalance) {
      throw new Error('No NGN balance found for user');
    }

    const currentBalance = parseFloat(ngnBalance.amount);
    if (currentBalance < input.amount) {
      throw new Error('Insufficient balance for withdrawal');
    }

    // Generate unique reference for withdrawal
    const withdrawalRef = `WITH_${Date.now()}_${userId}`;

    // Insert withdrawal transaction record
    const result = await db.insert(transactionsTable)
      .values({
        user_id: userId,
        type: 'WITHDRAWAL',
        amount: input.amount.toString(), // Convert number to string for numeric column
        status: 'PENDING',
        ref: withdrawalRef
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
    console.error('Withdrawal failed:', error);
    throw error;
  }
};