import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, transactionsTable } from '../db/schema';
import { type DepositInput } from '../schema';
import { deposit } from '../handlers/deposit';
import { eq } from 'drizzle-orm';

// Test input
const testInput: DepositInput = {
  amount: 100.50
};

describe('deposit', () => {
  beforeEach(async () => {
    await createDB();
    
    // Create a test user with ID 1 (matching the mock user ID in handler)
    await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: false
      })
      .execute();
  });

  afterEach(resetDB);

  it('should create a deposit transaction', async () => {
    const result = await deposit(testInput);

    // Basic field validation
    expect(result.user_id).toEqual(1);
    expect(result.type).toEqual('DEPOSIT');
    expect(result.amount).toEqual(100.50);
    expect(typeof result.amount).toBe('number');
    expect(result.status).toEqual('PENDING');
    expect(result.ref).toBeDefined();
    expect(result.ref).toMatch(/^DEP_\d+_1$/);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save transaction to database', async () => {
    const result = await deposit(testInput);

    // Query database to verify transaction was saved
    const transactions = await db.select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, result.id))
      .execute();

    expect(transactions).toHaveLength(1);
    expect(transactions[0].user_id).toEqual(1);
    expect(transactions[0].type).toEqual('DEPOSIT');
    expect(parseFloat(transactions[0].amount)).toEqual(100.50);
    expect(transactions[0].status).toEqual('PENDING');
    expect(transactions[0].ref).toEqual(result.ref);
    expect(transactions[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle large deposit amounts', async () => {
    const largeInput: DepositInput = {
      amount: 99999.99
    };

    const result = await deposit(largeInput);

    expect(result.amount).toEqual(99999.99);
    expect(typeof result.amount).toBe('number');

    // Verify in database
    const transactions = await db.select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, result.id))
      .execute();

    expect(parseFloat(transactions[0].amount)).toEqual(99999.99);
  });

  it('should generate unique references for different deposits', async () => {
    const result1 = await deposit(testInput);
    
    // Add a small delay to ensure different timestamp
    await new Promise(resolve => setTimeout(resolve, 1));
    
    const result2 = await deposit(testInput);

    expect(result1.ref).not.toEqual(result2.ref);
    expect(result1.ref).toMatch(/^DEP_\d+_1$/);
    expect(result2.ref).toMatch(/^DEP_\d+_1$/);
  });

  it('should handle decimal amounts correctly', async () => {
    const decimalInput: DepositInput = {
      amount: 123.45
    };

    const result = await deposit(decimalInput);

    expect(result.amount).toEqual(123.45);
    
    // Verify database storage maintains precision
    const transactions = await db.select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, result.id))
      .execute();

    expect(parseFloat(transactions[0].amount)).toEqual(123.45);
  });

  it('should handle small amounts with high precision', async () => {
    const smallInput: DepositInput = {
      amount: 0.01
    };

    const result = await deposit(smallInput);

    expect(result.amount).toEqual(0.01);
    
    // Verify database storage maintains precision for small amounts
    const transactions = await db.select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, result.id))
      .execute();

    expect(parseFloat(transactions[0].amount)).toEqual(0.01);
  });
});