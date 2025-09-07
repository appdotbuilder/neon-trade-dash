import { db } from '../db';
import { signalsTable } from '../db/schema';
import { type GetSignalInput, type Signal } from '../schema';
import { eq } from 'drizzle-orm';

export const getSignal = async (input: GetSignalInput): Promise<Signal | null> => {
  try {
    // Query signal by asset symbol
    const results = await db.select()
      .from(signalsTable)
      .where(eq(signalsTable.asset_symbol, input.asset_symbol))
      .limit(1)
      .execute();

    // Return null if no signal found
    if (results.length === 0) {
      return null;
    }

    const signal = results[0];
    
    // Return signal with proper type conversion
    return {
      id: signal.id,
      asset_symbol: signal.asset_symbol,
      strength: signal.strength,
      updated_at: signal.updated_at
    };
  } catch (error) {
    console.error('Signal retrieval failed:', error);
    throw error;
  }
};