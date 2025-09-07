import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, balancesTable, transactionsTable } from '../db/schema';
import { type WithdrawInput } from '../schema';
import { withdraw } from '../handlers/withdraw';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: WithdrawInput = {
  amount: 100.50
};

describe('withdraw', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a withdrawal transaction', async () => {
    // Create prerequisite user with ID 1 (hardcoded in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create sufficient balance for user
    await db.insert(balancesTable)
      .values({
        user_id: 1,
        currency: 'NGN',
        amount: '500.00' // More than withdrawal amount
      })
      .execute();

    const result = await withdraw(testInput);

    // Basic field validation
    expect(result.user_id).toEqual(1);
    expect(result.type).toEqual('WITHDRAWAL');
    expect(result.amount).toEqual(100.50);
    expect(result.status).toEqual('PENDING');
    expect(result.ref).toContain('WITH_');
    expect(result.ref).toContain('1'); // Should contain user ID
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(typeof result.amount).toBe('number');
  });

  it('should save withdrawal transaction to database', async () => {
    // Create prerequisite user with ID 1
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test2@example.com',
        name: 'Test User 2',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create sufficient balance for user
    await db.insert(balancesTable)
      .values({
        user_id: 1,
        currency: 'NGN',
        amount: '1000.00'
      })
      .execute();

    const result = await withdraw(testInput);

    // Query database to verify transaction was saved
    const transactions = await db.select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, result.id))
      .execute();

    expect(transactions).toHaveLength(1);
    expect(transactions[0].user_id).toEqual(1);
    expect(transactions[0].type).toEqual('WITHDRAWAL');
    expect(parseFloat(transactions[0].amount)).toEqual(100.50);
    expect(transactions[0].status).toEqual('PENDING');
    expect(transactions[0].ref).toContain('WITH_');
    expect(transactions[0].created_at).toBeInstanceOf(Date);
  });

  it('should reject withdrawal when user has no balance', async () => {
    // Create user without any balance
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'nobalance@example.com',
        name: 'No Balance User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Attempt withdrawal without balance should fail
    await expect(withdraw(testInput))
      .rejects.toThrow(/no ngn balance found/i);
  });

  it('should reject withdrawal when insufficient balance', async () => {
    // Create user with insufficient balance
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'poor@example.com',
        name: 'Poor User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create balance less than withdrawal amount
    await db.insert(balancesTable)
      .values({
        user_id: 1,
        currency: 'NGN',
        amount: '50.00' // Less than withdrawal amount of 100.50
      })
      .execute();

    // Attempt withdrawal with insufficient balance should fail
    await expect(withdraw(testInput))
      .rejects.toThrow(/insufficient balance/i);
  });

  it('should handle withdrawal with exact balance amount', async () => {
    // Create user with exact balance amount
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'exact@example.com',
        name: 'Exact Balance User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create balance exactly equal to withdrawal amount
    await db.insert(balancesTable)
      .values({
        user_id: 1,
        currency: 'NGN',
        amount: '100.50' // Exactly the withdrawal amount
      })
      .execute();

    const result = await withdraw(testInput);

    expect(result.amount).toEqual(100.50);
    expect(result.user_id).toEqual(1);
    expect(result.type).toEqual('WITHDRAWAL');
    expect(result.status).toEqual('PENDING');
  });

  it('should generate unique withdrawal references for multiple withdrawals', async () => {
    // Create user with sufficient balance
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'user@example.com',
        name: 'User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create balance for user
    await db.insert(balancesTable)
      .values({
        user_id: 1,
        currency: 'NGN',
        amount: '1000.00'
      })
      .execute();

    // Create two withdrawals with slight delay to ensure different timestamps
    const withdrawal1 = await withdraw(testInput);
    
    // Small delay to ensure different timestamp
    await new Promise(resolve => setTimeout(resolve, 10));
    
    const withdrawal2 = await withdraw({ amount: 50.25 });

    // References should be different due to timestamp
    expect(withdrawal1.ref).not.toEqual(withdrawal2.ref);
    expect(withdrawal1.ref).toContain('1'); // User ID
    expect(withdrawal2.ref).toContain('1'); // User ID
    expect(withdrawal1.ref).toMatch(/^WITH_\d+_1$/);
    expect(withdrawal2.ref).toMatch(/^WITH_\d+_1$/);
  });

  it('should handle different withdrawal amounts correctly', async () => {
    // Create user with sufficient balance
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'amounts@example.com',
        name: 'Amounts User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create large balance for user
    await db.insert(balancesTable)
      .values({
        user_id: 1,
        currency: 'NGN',
        amount: '5000.99'
      })
      .execute();

    // Test different withdrawal amounts
    const smallWithdrawal = await withdraw({ amount: 10.01 });
    const largeWithdrawal = await withdraw({ amount: 999.99 });

    expect(smallWithdrawal.amount).toEqual(10.01);
    expect(largeWithdrawal.amount).toEqual(999.99);
    expect(typeof smallWithdrawal.amount).toBe('number');
    expect(typeof largeWithdrawal.amount).toBe('number');
  });
});