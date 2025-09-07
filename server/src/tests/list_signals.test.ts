import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { signalsTable, assetsTable } from '../db/schema';
import { listSignals } from '../handlers/list_signals';

describe('listSignals', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no signals exist', async () => {
    const result = await listSignals();

    expect(result).toEqual([]);
  });

  it('should return all signals from database', async () => {
    // Create prerequisite assets
    await db.insert(assetsTable).values([
      { symbol: 'BTC', name: 'Bitcoin' },
      { symbol: 'ETH', name: 'Ethereum' },
      { symbol: 'USDT', name: 'Tether' }
    ]).execute();

    // Create test signals
    await db.insert(signalsTable).values([
      { asset_symbol: 'BTC', strength: 85 },
      { asset_symbol: 'ETH', strength: 72 },
      { asset_symbol: 'USDT', strength: 45 }
    ]).execute();

    const result = await listSignals();

    expect(result).toHaveLength(3);
    
    // Check signal data structure and types
    result.forEach(signal => {
      expect(signal.id).toBeDefined();
      expect(typeof signal.id).toBe('number');
      expect(typeof signal.asset_symbol).toBe('string');
      expect(typeof signal.strength).toBe('number');
      expect(signal.updated_at).toBeInstanceOf(Date);
    });

    // Check specific signal values
    const btcSignal = result.find(s => s.asset_symbol === 'BTC');
    expect(btcSignal).toBeDefined();
    expect(btcSignal!.strength).toBe(85);

    const ethSignal = result.find(s => s.asset_symbol === 'ETH');
    expect(ethSignal).toBeDefined();
    expect(ethSignal!.strength).toBe(72);

    const usdtSignal = result.find(s => s.asset_symbol === 'USDT');
    expect(usdtSignal).toBeDefined();
    expect(usdtSignal!.strength).toBe(45);
  });

  it('should return signals with valid strength range', async () => {
    // Create prerequisite asset
    await db.insert(assetsTable).values({
      symbol: 'BTC',
      name: 'Bitcoin'
    }).execute();

    // Create signal with valid strength values
    await db.insert(signalsTable).values([
      { asset_symbol: 'BTC', strength: 0 },    // Minimum valid strength
      { asset_symbol: 'BTC', strength: 100 },  // Maximum valid strength
      { asset_symbol: 'BTC', strength: 50 }    // Middle range strength
    ]).execute();

    const result = await listSignals();

    expect(result).toHaveLength(3);
    
    // Verify strength values are within valid range (0-100)
    result.forEach(signal => {
      expect(signal.strength).toBeGreaterThanOrEqual(0);
      expect(signal.strength).toBeLessThanOrEqual(100);
    });

    // Verify specific strength values
    const strengths = result.map(s => s.strength).sort((a, b) => a - b);
    expect(strengths).toEqual([0, 50, 100]);
  });

  it('should include updated_at timestamp for all signals', async () => {
    // Create prerequisite asset
    await db.insert(assetsTable).values({
      symbol: 'BTC',
      name: 'Bitcoin'
    }).execute();

    // Create signal
    await db.insert(signalsTable).values({
      asset_symbol: 'BTC',
      strength: 75
    }).execute();

    const result = await listSignals();

    expect(result).toHaveLength(1);
    
    const signal = result[0];
    expect(signal.updated_at).toBeInstanceOf(Date);
    
    // Should have a recent timestamp (within last minute)
    const now = new Date();
    const timeDiff = now.getTime() - signal.updated_at.getTime();
    expect(timeDiff).toBeLessThan(60000); // Less than 1 minute ago
  });
});