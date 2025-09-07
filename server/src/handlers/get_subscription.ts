import { db } from '../db';
import { subscriptionsTable } from '../db/schema';
import { type Subscription } from '../schema';
import { eq, desc } from 'drizzle-orm';

export const getSubscription = async (): Promise<Subscription | null> => {
  const user_id = 1; // Hardcoded user_id for now - in production this would come from auth context
  try {
    // Get the user's most recent subscription
    const result = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.user_id, user_id))
      .orderBy(desc(subscriptionsTable.created_at))
      .limit(1)
      .execute();

    if (result.length === 0) {
      return null;
    }

    const subscription = result[0];
    return {
      ...subscription
    };
  } catch (error) {
    console.error('Get subscription failed:', error);
    throw error;
  }
};