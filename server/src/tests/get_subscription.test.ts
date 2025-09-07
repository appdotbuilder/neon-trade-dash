import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, subscriptionsTable } from '../db/schema';
import { getSubscription } from '../handlers/get_subscription';
import { eq } from 'drizzle-orm';

describe('getSubscription', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return subscription for authenticated user', async () => {
    const userId = 1; // Using hardcoded user_id to match handler implementation
    
    // Create test user with specific ID
    await db.insert(usersTable)
      .values({
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create subscription for the user
    const subscriptionDate = new Date();
    const endDate = new Date(subscriptionDate.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days later
    
    await db.insert(subscriptionsTable)
      .values({
        user_id: userId,
        plan: 'PRO',
        status: 'ACTIVE',
        current_period_end: endDate,
        created_at: subscriptionDate
      })
      .execute();

    const result = await getSubscription();

    expect(result).not.toBeNull();
    expect(result!.user_id).toEqual(userId);
    expect(result!.plan).toEqual('PRO');
    expect(result!.status).toEqual('ACTIVE');
    expect(result!.current_period_end).toBeInstanceOf(Date);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.id).toBeDefined();
  });

  it('should return null when user has no subscription', async () => {
    const userId = 1;
    
    // Create test user without subscription
    await db.insert(usersTable)
      .values({
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    const result = await getSubscription();

    expect(result).toBeNull();
  });

  it('should return most recent subscription when user has multiple subscriptions', async () => {
    const userId = 1;
    
    // Create test user
    await db.insert(usersTable)
      .values({
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    const oldDate = new Date('2023-01-01');
    const newDate = new Date('2023-06-01');
    const endDate = new Date('2023-07-01');

    // Create older subscription
    await db.insert(subscriptionsTable)
      .values({
        user_id: userId,
        plan: 'BASIC',
        status: 'EXPIRED',
        current_period_end: new Date('2023-02-01'),
        created_at: oldDate
      })
      .execute();

    // Create newer subscription
    await db.insert(subscriptionsTable)
      .values({
        user_id: userId,
        plan: 'PRO',
        status: 'ACTIVE',
        current_period_end: endDate,
        created_at: newDate
      })
      .execute();

    const result = await getSubscription();

    expect(result).not.toBeNull();
    expect(result!.plan).toEqual('PRO');
    expect(result!.status).toEqual('ACTIVE');
    expect(result!.created_at).toEqual(newDate);
  });

  it('should return null when user does not exist', async () => {
    // Don't create any user - should return null
    const result = await getSubscription();

    expect(result).toBeNull();
  });

  it('should handle different subscription plans and statuses', async () => {
    const userId = 1;
    
    // Create test user
    await db.insert(usersTable)
      .values({
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create subscription with EXPIRED status
    const endDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 day ago
    
    await db.insert(subscriptionsTable)
      .values({
        user_id: userId,
        plan: 'BASIC',
        status: 'EXPIRED',
        current_period_end: endDate
      })
      .execute();

    const result = await getSubscription();

    expect(result).not.toBeNull();
    expect(result!.plan).toEqual('BASIC');
    expect(result!.status).toEqual('EXPIRED');
    expect(result!.current_period_end).toBeInstanceOf(Date);
    expect(result!.current_period_end.getTime()).toBeLessThan(Date.now());
  });

  it('should verify subscription is saved correctly in database', async () => {
    const userId = 1;
    
    // Create test user
    await db.insert(usersTable)
      .values({
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'PRO',
        verified: true
      })
      .execute();

    // Create subscription
    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    
    const subscriptionResult = await db.insert(subscriptionsTable)
      .values({
        user_id: userId,
        plan: 'PRO',
        status: 'ACTIVE',
        current_period_end: endDate
      })
      .returning()
      .execute();

    const subscriptionId = subscriptionResult[0].id;

    // Get subscription via handler
    const result = await getSubscription();

    // Verify it matches database record
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(subscriptionId);
    expect(result!.user_id).toEqual(userId);

    // Verify database consistency by querying directly
    const directQuery = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.id, subscriptionId))
      .execute();

    expect(directQuery).toHaveLength(1);
    expect(directQuery[0].plan).toEqual('PRO');
    expect(directQuery[0].status).toEqual('ACTIVE');
    expect(directQuery[0].user_id).toEqual(userId);
  });

  it('should handle subscription with default values correctly', async () => {
    const userId = 1;
    
    // Create test user
    await db.insert(usersTable)
      .values({
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create subscription with default values (BASIC plan, ACTIVE status)
    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    
    await db.insert(subscriptionsTable)
      .values({
        user_id: userId,
        current_period_end: endDate
        // plan and status will use defaults: 'BASIC' and 'ACTIVE'
      })
      .execute();

    const result = await getSubscription();

    expect(result).not.toBeNull();
    expect(result!.plan).toEqual('BASIC'); // Default value
    expect(result!.status).toEqual('ACTIVE'); // Default value
    expect(result!.user_id).toEqual(userId);
    expect(result!.current_period_end).toBeInstanceOf(Date);
  });
});