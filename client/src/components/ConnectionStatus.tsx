import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Wifi, WifiOff } from 'lucide-react';

export function ConnectionStatus() {
  const [isConnected, setIsConnected] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  useEffect(() => {
    // Simulate connection monitoring
    const interval = setInterval(() => {
      // In real app, this would check actual WebSocket/tRPC connection status
      const connected = Math.random() > 0.1; // 90% uptime simulation
      setIsConnected(connected);
      
      if (connected) {
        setLastUpdate(new Date());
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-2">
      <Badge
        variant="secondary"
        className={`text-xs ${
          isConnected
            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
            : 'bg-red-500/20 text-red-400 border-red-500/30'
        }`}
      >
        {isConnected ? (
          <>
            <Wifi className="h-3 w-3 mr-1" />
            Live
          </>
        ) : (
          <>
            <WifiOff className="h-3 w-3 mr-1" />
            Offline
          </>
        )}
      </Badge>
      
      {isConnected && (
        <span className="text-xs text-white-60 hidden sm:inline">
          Updated {lastUpdate.toLocaleTimeString()}
        </span>
      )}
    </div>
  );
}