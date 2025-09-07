import { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2 } from 'lucide-react';

// Demo OHLC data generator for development
const generateOHLCData = (days: number = 30) => {
  const data = [];
  let basePrice = 45000; // Starting price for BTC
  const now = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    const open = basePrice + (Math.random() - 0.5) * 2000;
    const close = open + (Math.random() - 0.5) * 1500;
    const high = Math.max(open, close) + Math.random() * 800;
    const low = Math.min(open, close) - Math.random() * 800;
    
    data.push({
      time: Math.floor(date.getTime() / 1000),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2))
    });
    
    basePrice = close;
  }
  
  return data;
};

export function TradingChart() {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [chartData] = useState(() => generateOHLCData());
  
  // Stub chart implementation - in real app would use lightweight-charts
  const [currentPrice] = useState(() => {
    const lastCandle = chartData[chartData.length - 1];
    return lastCandle?.close || 45000;
  });
  
  const [priceChange] = useState(() => {
    if (chartData.length < 2) return 0;
    const current = chartData[chartData.length - 1].close;
    const previous = chartData[chartData.length - 2].close;
    return ((current - previous) / previous) * 100;
  });

  useEffect(() => {
    // In a real implementation, this would initialize lightweight-charts
    console.log('Chart data loaded:', chartData.length, 'candles');
  }, [chartData]);

  const handleZoomIn = () => {
    console.log('Zoom in clicked');
  };

  const handleZoomOut = () => {
    console.log('Zoom out clicked');
  };

  const handleReset = () => {
    console.log('Reset zoom clicked');
  };

  const handleToggleMaximize = () => {
    setIsMaximized(!isMaximized);
  };

  return (
    <Card className={`glass hover-lift mb-6 transition-all duration-300 ${
      isMaximized ? 'fixed inset-4 z-50' : 'relative'
    }`}>
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center gap-4">
          <div>
            <h3 className="font-semibold font-league-spartan">BTC/USD</h3>
            <p className="text-sm text-white-60">Bitcoin Price Chart</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold">
              ${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className={`text-sm font-medium ${
              priceChange >= 0 ? 'text-success' : 'text-danger'
            }`}>
              {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%
            </span>
          </div>
        </div>

        <TooltipProvider>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="p-2 hover:bg-white/10"
                  onClick={handleZoomIn}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Zoom In</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="p-2 hover:bg-white/10"
                  onClick={handleZoomOut}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Zoom Out</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="p-2 hover:bg-white/10"
                  onClick={handleReset}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reset Zoom</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="p-2 hover:bg-white/10"
                  onClick={handleToggleMaximize}
                >
                  {isMaximized ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{isMaximized ? 'Minimize' : 'Maximize'}</TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </div>

      <div 
        ref={chartContainerRef}
        className={`relative bg-black/20 ${
          isMaximized ? 'h-[calc(100vh-12rem)]' : 'h-80'
        }`}
      >
        {/* Chart placeholder - in real app would render lightweight-charts here */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center space-y-2">
            <div className="text-4xl">📈</div>
            <p className="text-white-60">Chart visualization placeholder</p>
            <p className="text-sm text-white-40">
              In production: lightweight-charts candlestick chart
            </p>
          </div>
        </div>

        {/* Demo price visualization */}
        <div className="absolute inset-4 border border-white/5 rounded">
          <svg width="100%" height="100%" className="overflow-visible">
            {/* Demo candlesticks visualization */}
            {Array.from({ length: 20 }, (_, i) => {
              const x = (i / 19) * 100;
              const height = Math.random() * 60 + 20;
              const isGreen = Math.random() > 0.5;
              
              return (
                <rect
                  key={i}
                  x={`${x}%`}
                  y={`${80 - height}%`}
                  width="3%"
                  height={`${height}%`}
                  fill={isGreen ? '#00C688' : '#FF4D4F'}
                  opacity="0.7"
                />
              );
            })}
          </svg>
        </div>
      </div>
    </Card>
  );
}