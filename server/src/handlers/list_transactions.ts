import { type Transaction } from '../schema';

export async function listTransactions(): Promise<Transaction[]> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is to fetch user's transaction history
    // Should get all deposit/withdrawal transactions for authenticated user
    return Promise.resolve([
        {
            id: 1,
            user_id: 1,
            type: 'DEPOSIT',
            amount: 1000.00,
            status: 'SUCCESS',
            ref: 'DEP_001',
            created_at: new Date(Date.now() - 86400000) // Yesterday
        },
        {
            id: 2,
            user_id: 1,
            type: 'WITHDRAWAL',
            amount: 100.00,
            status: 'PENDING',
            ref: 'WITH_001',
            created_at: new Date()
        }
    ] as Transaction[]);
}