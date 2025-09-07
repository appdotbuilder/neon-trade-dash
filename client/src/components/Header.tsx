import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Menu, Check } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { ConnectionStatus } from './ConnectionStatus';

interface HeaderProps {
  user: {
    name: string;
    verified: boolean;
    tier: 'BASIC' | 'PRO';
  };
  balance: number;
}

export function Header({ user, balance }: HeaderProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 glass border-b border-white/10 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              className="p-2 hover:bg-white/10"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle sidebar</span>
            </Button>
            
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-gradient-to-r from-blue-600 to-cyan-400 text-white text-sm font-semibold">
                  {user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{user.name}</span>
                {user.verified && (
                  <Check className="h-4 w-4 text-success" aria-label="Verified account" />
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="text-xs sm:text-sm">
              <span className="text-white-60 hidden sm:inline">Deposit Balance</span>
              <span className="text-white-60 sm:hidden">Balance</span>
              <span className="ml-1 sm:ml-2 font-semibold">₦{balance.toLocaleString('en-NG', { minimumFractionDigits: 2 })}</span>
            </div>
            
            <Badge 
              variant="secondary" 
              className="bg-success/20 text-success border-success/30 hover:bg-success/30 text-xs"
            >
              ACTIVE
            </Badge>

            <ConnectionStatus />
          </div>
        </div>
      </header>

      <Sidebar 
        open={sidebarOpen} 
        onOpenChange={setSidebarOpen}
        user={user}
      />
    </>
  );
}