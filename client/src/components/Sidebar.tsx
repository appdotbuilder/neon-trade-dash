import { useCallback, useEffect } from 'react';
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle 
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import {
  Briefcase,
  ArrowDownToLine,
  ArrowUpFromLine,
  TrendingUp,
  History,
  Play,
  Crown,
  BarChart3,
  Radio,
  Bitcoin,
  Users,
  Receipt,
  UserCircle,
  ShieldCheck,
  LogOut
} from 'lucide-react';

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    name: string;
    tier: 'BASIC' | 'PRO';
  };
}

const menuItems = [
  { icon: Briefcase, label: 'Portfolio', href: '/app/portfolio' },
  { icon: ArrowDownToLine, label: 'Deposit', href: '/app/deposit' },
  { icon: ArrowUpFromLine, label: 'Withdraw', href: '/app/withdraw' },
  { icon: TrendingUp, label: 'Trades', href: '/app/trades' },
  { icon: History, label: 'Trade History', href: '/app/trade-history' },
  { icon: Play, label: 'Educational Videos', href: '/app/education' },
  { icon: Crown, label: 'Subscription', href: '/app/subscription' },
  { icon: BarChart3, label: 'Stocks', href: '/app/stocks' },
  { icon: Radio, label: 'Signal', href: '/app/signals' },
  { icon: Bitcoin, label: 'Buy Crypto', href: '/app/buy-crypto' },
  { icon: Users, label: 'Copy Experts', href: '/app/copy-experts' },
  { icon: Receipt, label: 'Transactions', href: '/app/transactions' },
  { icon: UserCircle, label: 'Account Profile', href: '/app/profile' },
  { icon: ShieldCheck, label: 'Verify Account', href: '/app/verify' },
];

export function Sidebar({ open, onOpenChange, user }: SidebarProps) {
  // Handle escape key
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape' && open) {
      onOpenChange(false);
    }
  }, [open, onOpenChange]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleLogout = () => {
    // In a real app, this would call auth logout
    console.log('Logout clicked');
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent 
        side="left" 
        className="w-80 p-0 glass border-r border-white/10"
        onOpenAutoFocus={(e) => e.preventDefault()} // Prevent auto focus to maintain focus trap
      >
        <SheetHeader className="px-6 py-4 border-b border-white/10">
          <SheetTitle className="text-left font-bold text-lg">
            Navigation
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 custom-scrollbar">
          <nav className="px-2 py-4 space-y-1">
            {menuItems.map((item) => (
              <Button
                key={item.label}
                variant="ghost"
                className="w-full justify-start px-4 py-3 h-auto text-left hover:bg-white/10 focus-visible-ring"
                onClick={() => {
                  console.log(`Navigate to: ${item.href}`);
                  onOpenChange(false);
                }}
              >
                <item.icon className="mr-3 h-5 w-5 text-white-80" />
                <span className="text-sm font-medium">{item.label}</span>
              </Button>
            ))}
            
            <Separator className="my-4 bg-white/10" />
            
            <Button
              variant="ghost"
              className="w-full justify-start px-4 py-3 h-auto text-left hover:bg-red-500/20 text-red-400 hover:text-red-300 focus-visible-ring"
              onClick={handleLogout}
            >
              <LogOut className="mr-3 h-5 w-5" />
              <span className="text-sm font-medium">Logout</span>
            </Button>
          </nav>
        </ScrollArea>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{user.name}</span>
            <span className="text-xs px-2 py-1 bg-white/10 rounded-md text-white-80">
              {user.tier}
            </span>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}