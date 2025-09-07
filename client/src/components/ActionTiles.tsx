import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowDownToLine, ArrowUpFromLine, Crown } from 'lucide-react';

interface ActionTilesProps {
  onDeposit: () => void;
  onWithdraw: () => void;
  onUpgrade: () => void;
}

export function ActionTiles({ onDeposit, onWithdraw, onUpgrade }: ActionTilesProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 fade-in">
      {/* Deposit */}
      <Card className="glass hover-lift p-6">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/20">
            <ArrowDownToLine className="h-6 w-6 text-emerald-400" />
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold font-league-spartan">Deposit Funds</h3>
            <p className="text-sm text-white-60">
              Add money to your trading account
            </p>
          </div>
          <Button 
            onClick={onDeposit}
            className="w-full gradient-button font-medium"
          >
            Deposit Now
          </Button>
        </div>
      </Card>

      {/* Withdraw */}
      <Card className="glass hover-lift p-6">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-500/20">
            <ArrowUpFromLine className="h-6 w-6 text-blue-400" />
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold font-league-spartan">Withdraw Funds</h3>
            <p className="text-sm text-white-60">
              Transfer money to your bank account
            </p>
          </div>
          <Button 
            onClick={onWithdraw}
            variant="outline"
            className="w-full border-white/20 hover:bg-white/10 font-medium"
          >
            Withdraw
          </Button>
        </div>
      </Card>

      {/* Upgrade */}
      <Card className="glass hover-lift p-6">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-yellow-500/20">
            <Crown className="h-6 w-6 text-yellow-400" />
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold font-league-spartan">Upgrade to Pro</h3>
            <p className="text-sm text-white-60">
              Unlock advanced trading features
            </p>
          </div>
          <Button 
            onClick={onUpgrade}
            className="w-full gradient-button font-medium"
          >
            Upgrade Now
          </Button>
        </div>
      </Card>
    </div>
  );
}