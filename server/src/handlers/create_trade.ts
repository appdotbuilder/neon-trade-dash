import { db } from '../db';
import { tradesTable, balancesTable, holdingsTable, assetsTable } from '../db/schema';
import { type CreateTradeInput, type Trade } from '../schema';
import { eq, and } from 'drizzle-orm';

export const createTrade = async (input: CreateTradeInput): Promise<Trade> => {
  try {
    // Validate that the asset exists
    const asset = await db.select()
      .from(assetsTable)
      .where(eq(assetsTable.symbol, input.asset_symbol))
      .execute();

    if (asset.length === 0) {
      throw new Error(`Asset ${input.asset_symbol} not found`);
    }

    // For BUY orders: Check if user has sufficient NGN balance
    if (input.side === 'BUY') {
      const totalCost = input.price * input.qty;
      
      const ngnBalance = await db.select()
        .from(balancesTable)
        .where(and(
          eq(balancesTable.user_id, 1), // Using user_id = 1 as default for now
          eq(balancesTable.currency, 'NGN')
        ))
        .execute();

      if (ngnBalance.length === 0 || parseFloat(ngnBalance[0].amount) < totalCost) {
        throw new Error('Insufficient NGN balance for buy order');
      }
    }

    // For SELL orders: Check if user has sufficient asset holdings
    if (input.side === 'SELL') {
      const holding = await db.select()
        .from(holdingsTable)
        .where(and(
          eq(holdingsTable.user_id, 1), // Using user_id = 1 as default for now
          eq(holdingsTable.asset_symbol, input.asset_symbol)
        ))
        .execute();

      if (holding.length === 0 || parseFloat(holding[0].quantity) < input.qty) {
        throw new Error(`Insufficient ${input.asset_symbol} holdings for sell order`);
      }
    }

    // Create the trade record
    const result = await db.insert(tradesTable)
      .values({
        user_id: 1, // Using user_id = 1 as default for now
        asset_symbol: input.asset_symbol,
        side: input.side,
        price: input.price.toString(),
        qty: input.qty.toString(),
        status: 'PENDING'
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const trade = result[0];
    return {
      ...trade,
      price: parseFloat(trade.price),
      qty: parseFloat(trade.qty)
    };
  } catch (error) {
    console.error('Trade creation failed:', error);
    throw error;
  }
};