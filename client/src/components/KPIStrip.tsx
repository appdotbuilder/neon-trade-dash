import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface KPIStripProps {
  totalEarning: {
    value: number;
    delta: number;
    isPositive: boolean;
  };
  tradeProgress: number; // 0-100
  signalStrength: number; // 0-100
}

export function KPIStrip({ totalEarning, tradeProgress, signalStrength }: KPIStripProps) {
  const getSignalColor = (strength: number) => {
    if (strength < 30) return 'signal-weak';
    if (strength < 70) return 'signal-medium';
    return 'signal-strong';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 fade-in">
      {/* Total Earning */}
      <Card className="glass hover-lift p-4">
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-white-60">Total Earning</h3>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold font-league-spartan">
              ₦{totalEarning.value.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </span>
            <div className={`flex items-center gap-1 text-sm ${
              totalEarning.isPositive ? 'text-success' : 'text-danger'
            }`}>
              {totalEarning.isPositive ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              <span className="font-medium">
                {totalEarning.isPositive ? '+' : ''}
                {totalEarning.delta.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Trade Progress */}
      <Card className="glass hover-lift p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-white-60">Trade Progress</h3>
            <span className="text-sm font-semibold">{tradeProgress}%</span>
          </div>
          <Progress 
            value={tradeProgress} 
            className="h-2" 
          />
        </div>
      </Card>

      {/* Signal Strength */}
      <Card className="glass hover-lift p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-white-60">Signal Strength</h3>
            <span className="text-sm font-semibold">{signalStrength}%</span>
          </div>
          <div className="signal-bar">
            <div 
              className={`signal-fill ${getSignalColor(signalStrength)}`}
              style={{ width: `${signalStrength}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-white-60">
            <span>Weak</span>
            <span>Medium</span>
            <span>Strong</span>
          </div>
        </div>
      </Card>
    </div>
  );
}