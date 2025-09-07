import { type Signal } from '../schema';

export async function listSignals(): Promise<Signal[]> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is to fetch all current signal strengths
    // Should return signal strength for all assets
    return Promise.resolve([
        { id: 1, asset_symbol: 'BTC', strength: 85, updated_at: new Date() },
        { id: 2, asset_symbol: 'ETH', strength: 72, updated_at: new Date() },
        { id: 3, asset_symbol: 'USDT', strength: 45, updated_at: new Date() },
        { id: 4, asset_symbol: 'BNB', strength: 68, updated_at: new Date() },
        { id: 5, asset_symbol: 'LTC', strength: 55, updated_at: new Date() },
        { id: 6, asset_symbol: 'DOGE', strength: 42, updated_at: new Date() },
        { id: 7, asset_symbol: 'XRP', strength: 60, updated_at: new Date() },
        { id: 8, asset_symbol: 'SHIB', strength: 38, updated_at: new Date() },
        { id: 9, asset_symbol: 'SOL', strength: 75, updated_at: new Date() }
    ] as Signal[]);
}