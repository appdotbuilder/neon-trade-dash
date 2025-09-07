import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, transactionsTable } from '../db/schema';
import { listTransactions } from '../handlers/list_transactions';
import { eq } from 'drizzle-orm';

describe('listTransactions', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when user has no transactions', async () => {
    // Create test user with ID 1 (matches mock userId in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User'
      })
      .execute();

    const result = await listTransactions();

    expect(result).toEqual([]);
  });

  it('should return user transactions ordered by most recent first', async () => {
    // Create test user with ID 1 (matches mock userId in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User'
      })
      .execute();

    const userId = 1;

    // Create transactions with different timestamps
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const today = new Date();

    await db.insert(transactionsTable)
      .values([
        {
          user_id: userId,
          type: 'DEPOSIT',
          amount: '1000.00',
          status: 'SUCCESS',
          ref: 'DEP_001',
          created_at: yesterday
        },
        {
          user_id: userId,
          type: 'WITHDRAWAL',
          amount: '250.50',
          status: 'PENDING',
          ref: 'WITH_001',
          created_at: today
        }
      ])
      .execute();

    const result = await listTransactions();

    expect(result).toHaveLength(2);
    
    // Should be ordered by most recent first
    expect(result[0].type).toEqual('WITHDRAWAL');
    expect(result[0].amount).toEqual(250.50);
    expect(typeof result[0].amount).toEqual('number');
    expect(result[0].status).toEqual('PENDING');
    expect(result[0].ref).toEqual('WITH_001');
    expect(result[0].created_at).toBeInstanceOf(Date);

    expect(result[1].type).toEqual('DEPOSIT');
    expect(result[1].amount).toEqual(1000.00);
    expect(typeof result[1].amount).toEqual('number');
    expect(result[1].status).toEqual('SUCCESS');
    expect(result[1].ref).toEqual('DEP_001');
    expect(result[1].created_at).toBeInstanceOf(Date);

    // Verify order - more recent transaction should be first
    expect(result[0].created_at > result[1].created_at).toBe(true);
  });

  it('should only return transactions for the authenticated user', async () => {
    // Create test user with ID 1 (matches mock userId in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'user1@example.com',
        name: 'User One'
      })
      .execute();

    // Create another user with different ID
    await db.insert(usersTable)
      .values({
        id: 2,
        email: 'user2@example.com',
        name: 'User Two'
      })
      .execute();

    // Create transactions for both users
    await db.insert(transactionsTable)
      .values([
        {
          user_id: 1,
          type: 'DEPOSIT',
          amount: '500.00',
          status: 'SUCCESS',
          ref: 'DEP_USER1'
        },
        {
          user_id: 2,
          type: 'WITHDRAWAL',
          amount: '300.00',
          status: 'SUCCESS',
          ref: 'WITH_USER2'
        },
        {
          user_id: 1,
          type: 'WITHDRAWAL',
          amount: '100.00',
          status: 'PENDING',
          ref: 'WITH_USER1'
        }
      ])
      .execute();

    const result = await listTransactions();

    // Should only return transactions for user 1 (authenticated user)
    expect(result).toHaveLength(2);
    result.forEach(transaction => {
      expect(transaction.user_id).toEqual(1);
    });

    // Verify the correct transactions are returned
    expect(result.some(t => t.ref === 'DEP_USER1')).toBe(true);
    expect(result.some(t => t.ref === 'WITH_USER1')).toBe(true);
    expect(result.some(t => t.ref === 'WITH_USER2')).toBe(false);
  });

  it('should handle transactions with null ref values', async () => {
    // Create test user with ID 1 (matches mock userId in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User'
      })
      .execute();

    const userId = 1;

    // Create transaction with null ref
    await db.insert(transactionsTable)
      .values({
        user_id: userId,
        type: 'DEPOSIT',
        amount: '750.25',
        status: 'SUCCESS',
        ref: null
      })
      .execute();

    const result = await listTransactions();

    expect(result).toHaveLength(1);
    expect(result[0].ref).toBeNull();
    expect(result[0].amount).toEqual(750.25);
    expect(typeof result[0].amount).toEqual('number');
  });

  it('should save transactions to database correctly', async () => {
    // Create test user with ID 1 (matches mock userId in handler)
    await db.insert(usersTable)
      .values({
        id: 1,
        email: 'test@example.com',
        name: 'Test User'
      })
      .execute();

    const userId = 1;

    // Create transaction
    await db.insert(transactionsTable)
      .values({
        user_id: userId,
        type: 'WITHDRAWAL',
        amount: '999.99',
        status: 'FAILED',
        ref: 'FAIL_001'
      })
      .execute();

    // Verify in database using direct query
    const dbTransactions = await db.select()
      .from(transactionsTable)
      .where(eq(transactionsTable.user_id, userId))
      .execute();

    expect(dbTransactions).toHaveLength(1);
    expect(dbTransactions[0].type).toEqual('WITHDRAWAL');
    expect(dbTransactions[0].amount).toEqual('999.99'); // String in DB
    expect(dbTransactions[0].status).toEqual('FAILED');
    expect(dbTransactions[0].ref).toEqual('FAIL_001');
    expect(dbTransactions[0].created_at).toBeInstanceOf(Date);

    // Test handler returns converted values
    const result = await listTransactions();
    expect(result[0].amount).toEqual(999.99); // Number from handler
    expect(typeof result[0].amount).toEqual('number');
  });
});