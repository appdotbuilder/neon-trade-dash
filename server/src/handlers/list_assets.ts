import { db } from '../db';
import { assetsTable } from '../db/schema';
import { type Asset } from '../schema';

export const listAssets = async (): Promise<Asset[]> => {
  try {
    const results = await db.select()
      .from(assetsTable)
      .execute();

    // Convert database results to proper Asset type
    return results.map(asset => ({
      symbol: asset.symbol,
      name: asset.name,
      created_at: asset.created_at
    }));
  } catch (error) {
    console.error('Failed to list assets:', error);
    throw error;
  }
};