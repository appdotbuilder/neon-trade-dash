import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, subscriptionsTable } from '../db/schema';
import { upgradeToPro } from '../handlers/upgrade_to_pro';
import { eq, and } from 'drizzle-orm';

describe('upgradeToPro', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create new PRO subscription for user without existing subscription', async () => {
    // Create test user (hardcoded user_id: 1 as per handler implementation)
    await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    const result = await upgradeToPro();

    // Verify subscription details
    expect(result.user_id).toEqual(1);
    expect(result.plan).toEqual('PRO');
    expect(result.status).toEqual('ACTIVE');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.current_period_end).toBeInstanceOf(Date);

    // Verify current_period_end is approximately 30 days from now
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const timeDiff = Math.abs(result.current_period_end.getTime() - thirtyDaysFromNow.getTime());
    expect(timeDiff).toBeLessThan(5000); // Within 5 seconds tolerance
  });

  it('should save PRO subscription to database', async () => {
    // Create test user (hardcoded user_id: 1 as per handler implementation)
    await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    const result = await upgradeToPro();

    // Query database to verify subscription was saved
    const subscriptions = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.id, result.id))
      .execute();

    expect(subscriptions).toHaveLength(1);
    expect(subscriptions[0].user_id).toEqual(1);
    expect(subscriptions[0].plan).toEqual('PRO');
    expect(subscriptions[0].status).toEqual('ACTIVE');
    expect(subscriptions[0].current_period_end).toBeInstanceOf(Date);
    expect(subscriptions[0].created_at).toBeInstanceOf(Date);
  });

  it('should upgrade existing BASIC subscription to PRO', async () => {
    // Create test user (hardcoded user_id: 1 as per handler implementation)
    await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create existing BASIC subscription
    const existingEndDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000); // 15 days from now
    const existingSubscription = await db.insert(subscriptionsTable)
      .values({
        user_id: 1,
        plan: 'BASIC',
        status: 'ACTIVE',
        current_period_end: existingEndDate
      })
      .returning()
      .execute();

    const result = await upgradeToPro();

    // Should return the updated subscription
    expect(result.id).toEqual(existingSubscription[0].id);
    expect(result.user_id).toEqual(1);
    expect(result.plan).toEqual('PRO');
    expect(result.status).toEqual('ACTIVE');

    // Should have extended the period to 30 days from now, not from existing end date
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const timeDiff = Math.abs(result.current_period_end.getTime() - thirtyDaysFromNow.getTime());
    expect(timeDiff).toBeLessThan(5000); // Within 5 seconds tolerance
  });

  it('should update existing PRO subscription period', async () => {
    // Create test user (hardcoded user_id: 1 as per handler implementation)
    await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'PRO',
        verified: true
      })
      .execute();

    // Create existing PRO subscription that expires soon
    const existingEndDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000); // 5 days from now
    const existingSubscription = await db.insert(subscriptionsTable)
      .values({
        user_id: 1,
        plan: 'PRO',
        status: 'ACTIVE',
        current_period_end: existingEndDate
      })
      .returning()
      .execute();

    const result = await upgradeToPro();

    // Should return the updated subscription with extended period
    expect(result.id).toEqual(existingSubscription[0].id);
    expect(result.user_id).toEqual(1);
    expect(result.plan).toEqual('PRO');
    expect(result.status).toEqual('ACTIVE');

    // Should have extended the period to 30 days from now
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const timeDiff = Math.abs(result.current_period_end.getTime() - thirtyDaysFromNow.getTime());
    expect(timeDiff).toBeLessThan(5000); // Within 5 seconds tolerance
  });

  it('should throw error for non-existent user', async () => {
    // Don't create any user - should fail since handler expects user_id: 1
    await expect(upgradeToPro())
      .rejects.toThrow(/user not found/i);
  });

  it('should handle user with expired subscription correctly', async () => {
    // Create test user (hardcoded user_id: 1 as per handler implementation)
    await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create expired subscription
    const pastDate = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000); // 10 days ago
    await db.insert(subscriptionsTable)
      .values({
        user_id: 1,
        plan: 'BASIC',
        status: 'EXPIRED',
        current_period_end: pastDate
      })
      .execute();

    const result = await upgradeToPro();

    // Should create a new subscription since the existing one is expired
    expect(result.user_id).toEqual(1);
    expect(result.plan).toEqual('PRO');
    expect(result.status).toEqual('ACTIVE');

    // Verify we have 2 subscriptions total (1 expired, 1 active)
    const allSubscriptions = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.user_id, 1))
      .execute();

    expect(allSubscriptions).toHaveLength(2);

    // Verify only one is active and PRO
    const activeSubscriptions = await db.select()
      .from(subscriptionsTable)
      .where(
        and(
          eq(subscriptionsTable.user_id, 1),
          eq(subscriptionsTable.status, 'ACTIVE')
        )
      )
      .execute();

    expect(activeSubscriptions).toHaveLength(1);
    expect(activeSubscriptions[0].plan).toEqual('PRO');
  });

  it('should verify subscription dates are handled correctly', async () => {
    // Create test user (hardcoded user_id: 1 as per handler implementation)
    await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    const beforeUpgrade = new Date();
    const result = await upgradeToPro();
    const afterUpgrade = new Date();

    // Verify created_at is within the test execution timeframe
    expect(result.created_at >= beforeUpgrade).toBe(true);
    expect(result.created_at <= afterUpgrade).toBe(true);

    // Verify current_period_end is in the future
    expect(result.current_period_end > afterUpgrade).toBe(true);

    // Verify current_period_end is approximately 30 days from now
    const expectedEndDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const timeDiff = Math.abs(result.current_period_end.getTime() - expectedEndDate.getTime());
    expect(timeDiff).toBeLessThan(10000); // Within 10 seconds tolerance
  });

  it('should maintain database consistency during upgrade', async () => {
    // Create test user (hardcoded user_id: 1 as per handler implementation)
    await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        tier: 'BASIC',
        verified: true
      })
      .execute();

    // Create multiple existing subscriptions with different statuses
    await db.insert(subscriptionsTable)
      .values([
        {
          user_id: 1,
          plan: 'BASIC',
          status: 'EXPIRED',
          current_period_end: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
        },
        {
          user_id: 1,
          plan: 'BASIC',
          status: 'ACTIVE',
          current_period_end: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
        }
      ])
      .execute();

    const result = await upgradeToPro();

    // Should upgrade only the active subscription
    expect(result.plan).toEqual('PRO');
    expect(result.status).toEqual('ACTIVE');

    // Verify database state
    const allSubscriptions = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.user_id, 1))
      .execute();

    expect(allSubscriptions).toHaveLength(2);

    // Find the active subscription
    const activeSubscription = allSubscriptions.find(sub => sub.status === 'ACTIVE');
    const expiredSubscription = allSubscriptions.find(sub => sub.status === 'EXPIRED');

    expect(activeSubscription).toBeDefined();
    expect(activeSubscription!.plan).toEqual('PRO');
    expect(expiredSubscription).toBeDefined();
    expect(expiredSubscription!.plan).toEqual('BASIC');
  });
});