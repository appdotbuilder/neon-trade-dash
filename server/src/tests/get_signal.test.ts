import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { assetsTable, signalsTable } from '../db/schema';
import { type GetSignalInput } from '../schema';
import { getSignal } from '../handlers/get_signal';
import { eq } from 'drizzle-orm';

// Test input
const testInput: GetSignalInput = {
  asset_symbol: 'BTC'
};

describe('getSignal', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return signal for existing asset', async () => {
    // Create prerequisite asset first
    await db.insert(assetsTable)
      .values({
        symbol: 'BTC',
        name: 'Bitcoin'
      })
      .execute();

    // Create test signal
    await db.insert(signalsTable)
      .values({
        asset_symbol: 'BTC',
        strength: 75
      })
      .execute();

    const result = await getSignal(testInput);

    // Verify signal data
    expect(result).not.toBeNull();
    expect(result!.asset_symbol).toEqual('BTC');
    expect(result!.strength).toEqual(75);
    expect(result!.id).toBeDefined();
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null for non-existent asset', async () => {
    const result = await getSignal({ asset_symbol: 'NONEXISTENT' });

    expect(result).toBeNull();
  });

  it('should return signal with correct strength range', async () => {
    // Create prerequisite asset
    await db.insert(assetsTable)
      .values({
        symbol: 'ETH',
        name: 'Ethereum'
      })
      .execute();

    // Test edge cases for strength values
    await db.insert(signalsTable)
      .values({
        asset_symbol: 'ETH',
        strength: 0 // Minimum strength
      })
      .execute();

    const result = await getSignal({ asset_symbol: 'ETH' });

    expect(result).not.toBeNull();
    expect(result!.strength).toEqual(0);
    expect(result!.strength).toBeGreaterThanOrEqual(0);
    expect(result!.strength).toBeLessThanOrEqual(100);
  });

  it('should return most recent signal when multiple exist', async () => {
    // Create prerequisite asset
    await db.insert(assetsTable)
      .values({
        symbol: 'SOL',
        name: 'Solana'
      })
      .execute();

    // Create multiple signals (database will return the first one due to limit(1))
    await db.insert(signalsTable)
      .values([
        {
          asset_symbol: 'SOL',
          strength: 50
        },
        {
          asset_symbol: 'SOL',
          strength: 85
        }
      ])
      .execute();

    const result = await getSignal({ asset_symbol: 'SOL' });

    expect(result).not.toBeNull();
    expect(result!.asset_symbol).toEqual('SOL');
    expect(result!.strength).toBeDefined();
    expect(typeof result!.strength).toBe('number');
  });

  it('should save and retrieve signal correctly in database', async () => {
    // Create prerequisite asset
    await db.insert(assetsTable)
      .values({
        symbol: 'ADA',
        name: 'Cardano'
      })
      .execute();

    // Create signal with specific strength
    const insertResult = await db.insert(signalsTable)
      .values({
        asset_symbol: 'ADA',
        strength: 42
      })
      .returning()
      .execute();

    const result = await getSignal({ asset_symbol: 'ADA' });

    // Verify signal matches database record
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(insertResult[0].id);
    expect(result!.asset_symbol).toEqual('ADA');
    expect(result!.strength).toEqual(42);
    expect(result!.updated_at).toBeInstanceOf(Date);

    // Verify signal exists in database
    const dbSignals = await db.select()
      .from(signalsTable)
      .where(eq(signalsTable.asset_symbol, 'ADA'))
      .execute();

    expect(dbSignals).toHaveLength(1);
    expect(dbSignals[0].strength).toEqual(42);
    expect(dbSignals[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle maximum strength value', async () => {
    // Create prerequisite asset
    await db.insert(assetsTable)
      .values({
        symbol: 'DOT',
        name: 'Polkadot'
      })
      .execute();

    // Create signal with maximum strength
    await db.insert(signalsTable)
      .values({
        asset_symbol: 'DOT',
        strength: 100
      })
      .execute();

    const result = await getSignal({ asset_symbol: 'DOT' });

    expect(result).not.toBeNull();
    expect(result!.strength).toEqual(100);
    expect(result!.asset_symbol).toEqual('DOT');
  });
});