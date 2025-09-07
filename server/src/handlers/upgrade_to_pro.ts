import { db } from '../db';
import { subscriptionsTable, usersTable } from '../db/schema';
import { type Subscription } from '../schema';
import { eq, and } from 'drizzle-orm';

export const upgradeToPro = async (): Promise<Subscription> => {
  try {
    // In a real application, this would come from authentication context
    // For now, we'll use a hardcoded user_id (user_id: 1)
    const user_id = 1;

    // Verify user exists
    const user = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, user_id))
      .limit(1)
      .execute();

    if (user.length === 0) {
      throw new Error('User not found');
    }

    // Check if user already has an active subscription
    const existingSubscription = await db.select()
      .from(subscriptionsTable)
      .where(
        and(
          eq(subscriptionsTable.user_id, user_id),
          eq(subscriptionsTable.status, 'ACTIVE')
        )
      )
      .limit(1)
      .execute();

    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    if (existingSubscription.length > 0) {
      // Update existing subscription to PRO
      const result = await db.update(subscriptionsTable)
        .set({
          plan: 'PRO',
          current_period_end: thirtyDaysFromNow
        })
        .where(eq(subscriptionsTable.id, existingSubscription[0].id))
        .returning()
        .execute();

      return {
        ...result[0],
        current_period_end: result[0].current_period_end,
        created_at: result[0].created_at
      };
    } else {
      // Create new PRO subscription
      const result = await db.insert(subscriptionsTable)
        .values({
          user_id: user_id,
          plan: 'PRO',
          status: 'ACTIVE',
          current_period_end: thirtyDaysFromNow
        })
        .returning()
        .execute();

      return {
        ...result[0],
        current_period_end: result[0].current_period_end,
        created_at: result[0].created_at
      };
    }
  } catch (error) {
    console.error('Upgrade to PRO failed:', error);
    throw error;
  }
};