import { Card } from '@/components/ui/card';

interface Asset {
  symbol: string;
  name: string;
  balance: number;
  price: number;
  change24h: number;
}

const demoAssets: Asset[] = [
  { symbol: 'BTC', name: 'Bitcoin', balance: 0, price: 45230.50, change24h: 2.34 },
  { symbol: 'ETH', name: 'Ethereum', balance: 0, price: 2890.75, change24h: -1.23 },
  { symbol: 'USDT', name: 'Tether', balance: 0, price: 1.00, change24h: 0.01 },
  { symbol: 'BNB', name: 'BNB', balance: 0, price: 315.25, change24h: 1.87 },
  { symbol: 'LTC', name: 'Litecoin', balance: 0, price: 95.45, change24h: -0.45 },
  { symbol: 'DOGE', name: 'Dogecoin', balance: 0, price: 0.085, change24h: 5.67 },
  { symbol: 'XRP', name: 'Ripple', balance: 0, price: 0.52, change24h: -2.11 },
  { symbol: 'SHIB', name: 'Shiba Inu', balance: 0, price: 0.000009, change24h: 8.92 },
  { symbol: 'SOL', name: 'Solana', balance: 0, price: 105.78, change24h: 3.45 }
];

interface AssetGridProps {
  assets?: Asset[];
}

export function AssetGrid({ assets = demoAssets }: AssetGridProps) {
  return (
    <div className="space-y-4 fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold font-league-spartan">Your Assets</h2>
        <span className="text-sm text-white-60">{assets.length} assets</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {assets.map((asset) => (
          <Card key={asset.symbol} className="glass hover-lift p-4 cursor-pointer transition-all duration-200">
            <div className="space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 flex items-center justify-center">
                    <span className="text-xs font-bold text-white">
                      {asset.symbol.slice(0, 2)}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{asset.symbol}</h3>
                    <p className="text-xs text-white-60">{asset.name}</p>
                  </div>
                </div>
                <div className={`text-xs px-2 py-1 rounded ${
                  asset.change24h >= 0 
                    ? 'bg-emerald-500/20 text-emerald-400' 
                    : 'bg-red-500/20 text-red-400'
                }`}>
                  {asset.change24h >= 0 ? '+' : ''}{asset.change24h.toFixed(2)}%
                </div>
              </div>

              {/* Price */}
              <div className="space-y-1">
                <div className="text-lg font-bold">
                  ${asset.price < 1 
                    ? asset.price.toFixed(6) 
                    : asset.price.toLocaleString('en-US', { minimumFractionDigits: 2 })
                  }
                </div>
                <div className="text-xs text-white-60">
                  Balance: {asset.balance} {asset.symbol}
                </div>
              </div>

              {/* Balance line (tiny chart placeholder) */}
              <div className="h-8 bg-white/5 rounded flex items-end justify-center space-x-1 px-2">
                {Array.from({ length: 12 }, (_, i) => {
                  const height = Math.random() * 20 + 5;
                  const isGreen = asset.change24h >= 0;
                  
                  return (
                    <div
                      key={i}
                      className={`w-1 rounded-sm ${
                        isGreen ? 'bg-emerald-400/60' : 'bg-red-400/60'
                      }`}
                      style={{ height: `${height}px` }}
                    />
                  );
                })}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}