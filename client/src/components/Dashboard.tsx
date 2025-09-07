import { useState, useEffect, useCallback } from 'react';
import { Header } from './Header';
import { KPIStrip } from './KPIStrip';
import { ActionTiles } from './ActionTiles';
import { TradingChart } from './TradingChart';
import { AssetGrid } from './AssetGrid';
import { ChatBubble } from './ChatBubble';
import { NotificationSystem } from './NotificationSystem';
import { trpc } from '@/utils/trpc';
import type { User, Signal } from '../../../server/src/schema';

interface DashboardProps {
  user: User;
}

export function Dashboard({ user }: DashboardProps) {
  // State for dashboard data
  const [balance, setBalance] = useState(0);
  const [signalStrength, setSignalStrength] = useState(75);
  const [notifications, setNotifications] = useState<Array<{
    id: string;
    type: 'success' | 'warning' | 'error' | 'info';
    title: string;
    message: string;
  }>>([]);
  
  // KPI data with initial values - in production would come from API
  const [kpiData] = useState({
    totalEarning: {
      value: 0,
      delta: 0,
      isPositive: true
    },
    tradeProgress: 0
  });

  // Add notification helper
  const addNotification = useCallback((notification: Omit<typeof notifications[0], 'id'>) => {
    const id = Date.now().toString();
    setNotifications(prev => [...prev, { ...notification, id }]);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  }, []);

  // Load initial signal data
  const loadSignals = useCallback(async () => {
    try {
      const result = await trpc.signals.list.query();
      
      // Use BTC signal strength for KPI if available
      const btcSignal = result.find((s: Signal) => s.asset_symbol === 'BTC');
      if (btcSignal) {
        setSignalStrength(btcSignal.strength);
      }
    } catch (error) {
      console.error('Failed to load signals:', error);
      addNotification({
        type: 'error',
        title: 'Connection Error',
        message: 'Failed to load trading signals'
      });
    }
  }, [addNotification]);

  // Load user balance
  const loadBalance = useCallback(async () => {
    try {
      const result = await trpc.balances.getUserBalance.query();
      // Find NGN balance
      const ngnBalance = result.balances.find((b) => b.currency === 'NGN');
      setBalance(ngnBalance?.amount || 0);
    } catch (error) {
      console.error('Failed to load balance:', error);
      addNotification({
        type: 'error',
        title: 'Balance Error',
        message: 'Failed to load account balance'
      });
    }
  }, [addNotification]);

  useEffect(() => {
    loadSignals();
    loadBalance();
  }, [loadSignals, loadBalance]);

  // Subscribe to real-time signal updates
  useEffect(() => {
    let subscription: (() => void) | undefined;
    
    const subscribeToSignals = async () => {
      try {
        // Simulate real-time updates with timer
        const interval = setInterval(() => {
          const newStrength = Math.floor(Math.random() * 101);
          setSignalStrength(newStrength);
          
          // Notify on significant changes
          if (Math.abs(newStrength - signalStrength) > 20) {
            addNotification({
              type: 'info',
              title: 'Signal Update',
              message: `BTC signal strength: ${newStrength}%`
            });
          }
        }, 10000); // Update every 10 seconds

        return () => clearInterval(interval);
      } catch (error) {
        console.error('Failed to subscribe to signals:', error);
      }
    };

    subscribeToSignals().then(cleanup => {
      subscription = cleanup;
    });

    return () => {
      if (subscription) {
        subscription();
      }
    };
  }, [signalStrength, addNotification]);

  // Action handlers
  const handleDeposit = () => {
    addNotification({
      type: 'info',
      title: 'Deposit',
      message: 'Deposit feature will be available soon'
    });
  };

  const handleWithdraw = () => {
    addNotification({
      type: 'info',
      title: 'Withdraw',
      message: 'Withdraw feature will be available soon'
    });
  };

  const handleUpgrade = async () => {
    try {
      const result = await trpc.subscription.upgradeToPro.mutate();
      console.log('Upgrade successful:', result);
      addNotification({
        type: 'success',
        title: 'Upgrade Successful',
        message: 'Welcome to Pro! New features unlocked.'
      });
    } catch (error) {
      console.error('Upgrade failed:', error);
      addNotification({
        type: 'error',
        title: 'Upgrade Failed',
        message: 'Unable to process upgrade. Please try again.'
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B]">
      <Header 
        user={{
          name: user.name,
          verified: user.verified,
          tier: user.tier
        }}
        balance={balance}
      />

      <main className="container mx-auto px-4 py-6 max-w-7xl">
        <div className="space-y-6">
          {/* Welcome Section */}
          <div className="fade-in">
            <h1 className="text-2xl sm:text-3xl font-bold font-league-spartan mb-2">
              Welcome back, <span className="gradient-text">{user.name}</span>! 👋
            </h1>
            <p className="text-white-60 text-sm sm:text-base">
              Monitor your portfolio and execute trades with confidence
            </p>
          </div>

          {/* KPI Strip */}
          <KPIStrip
            totalEarning={kpiData.totalEarning}
            tradeProgress={kpiData.tradeProgress}
            signalStrength={signalStrength}
          />

          {/* Action Tiles */}
          <ActionTiles
            onDeposit={handleDeposit}
            onWithdraw={handleWithdraw}
            onUpgrade={handleUpgrade}
          />

          {/* Trading Chart */}
          <TradingChart />

          {/* Asset Grid */}
          <AssetGrid />
        </div>
      </main>

      {/* Floating Chat Bubble */}
      <ChatBubble />

      {/* Notification System */}
      <NotificationSystem 
        notifications={notifications}
        onRemove={(id) => setNotifications(prev => prev.filter(n => n.id !== id))}
      />
    </div>
  );
}