import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { assetsTable } from '../db/schema';
import { listAssets } from '../handlers/list_assets';
import { type Asset } from '../schema';

describe('listAssets', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no assets exist', async () => {
    const result = await listAssets();

    expect(result).toEqual([]);
  });

  it('should list all assets', async () => {
    // Create test assets
    const testAssets = [
      { symbol: 'BTC', name: 'Bitcoin' },
      { symbol: 'ETH', name: 'Ethereum' },
      { symbol: 'USDT', name: 'Tether' }
    ];

    await db.insert(assetsTable)
      .values(testAssets)
      .execute();

    const result = await listAssets();

    expect(result).toHaveLength(3);
    
    // Check structure and types
    result.forEach(asset => {
      expect(asset.symbol).toBeDefined();
      expect(asset.name).toBeDefined();
      expect(asset.created_at).toBeInstanceOf(Date);
      expect(typeof asset.symbol).toBe('string');
      expect(typeof asset.name).toBe('string');
    });

    // Verify specific assets are present
    const symbols = result.map(asset => asset.symbol);
    expect(symbols).toContain('BTC');
    expect(symbols).toContain('ETH');
    expect(symbols).toContain('USDT');

    const btcAsset = result.find(asset => asset.symbol === 'BTC');
    expect(btcAsset?.name).toEqual('Bitcoin');
  });

  it('should return assets in consistent order', async () => {
    // Create test assets in specific order
    const testAssets = [
      { symbol: 'ZZZ', name: 'Test Asset Z' },
      { symbol: 'AAA', name: 'Test Asset A' },
      { symbol: 'MMM', name: 'Test Asset M' }
    ];

    await db.insert(assetsTable)
      .values(testAssets)
      .execute();

    // Call multiple times to ensure consistent ordering
    const result1 = await listAssets();
    const result2 = await listAssets();

    expect(result1).toHaveLength(3);
    expect(result2).toHaveLength(3);

    // Order should be consistent between calls
    expect(result1.map(a => a.symbol)).toEqual(result2.map(a => a.symbol));
  });

  it('should handle large number of assets', async () => {
    // Create many test assets
    const testAssets = Array.from({ length: 100 }, (_, i) => ({
      symbol: `TEST${i.toString().padStart(3, '0')}`,
      name: `Test Asset ${i}`
    }));

    await db.insert(assetsTable)
      .values(testAssets)
      .execute();

    const result = await listAssets();

    expect(result).toHaveLength(100);
    
    // Verify all assets are returned with proper structure
    result.forEach((asset, index) => {
      expect(asset.symbol).toMatch(/^TEST\d{3}$/);
      expect(asset.name).toMatch(/^Test Asset \d+$/);
      expect(asset.created_at).toBeInstanceOf(Date);
    });
  });

  it('should return proper Asset type objects', async () => {
    // Create single test asset
    await db.insert(assetsTable)
      .values({ symbol: 'BTC', name: 'Bitcoin' })
      .execute();

    const result = await listAssets();

    expect(result).toHaveLength(1);
    
    const asset = result[0];
    
    // Verify Asset type structure
    expect(asset).toHaveProperty('symbol');
    expect(asset).toHaveProperty('name');
    expect(asset).toHaveProperty('created_at');
    
    // Verify types match Asset schema
    expect(typeof asset.symbol).toBe('string');
    expect(typeof asset.name).toBe('string');
    expect(asset.created_at).toBeInstanceOf(Date);
    
    // Should satisfy Asset type
    const assetTyped: Asset = asset;
    expect(assetTyped.symbol).toBe('BTC');
    expect(assetTyped.name).toBe('Bitcoin');
  });
});