import { db } from '../db';
import { signalsTable } from '../db/schema';
import { type Signal } from '../schema';

export const listSignals = async (): Promise<Signal[]> => {
  try {
    // Fetch all signals from the database
    const results = await db.select()
      .from(signalsTable)
      .execute();

    // Return signals with proper type conversions
    return results.map(signal => ({
      ...signal,
      // No numeric conversions needed - strength is integer, updated_at is already Date
    }));
  } catch (error) {
    console.error('Failed to fetch signals:', error);
    throw error;
  }
};