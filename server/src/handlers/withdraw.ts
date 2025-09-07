import { type WithdrawInput, type Transaction } from '../schema';

export async function withdraw(input: WithdrawInput): Promise<Transaction> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is to create a withdrawal transaction
    // Should validate user has sufficient balance and create withdrawal record
    return Promise.resolve({
        id: Date.now(), // Mock ID using timestamp
        user_id: 1,
        type: 'WITHDRAWAL',
        amount: input.amount,
        status: 'PENDING',
        ref: `WITH_${Date.now()}`,
        created_at: new Date()
    } as Transaction);
}