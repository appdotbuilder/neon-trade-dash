import { useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react';

interface Notification {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
}

interface NotificationSystemProps {
  notifications: Notification[];
  onRemove: (id: string) => void;
}

const getNotificationStyles = (type: Notification['type']) => {
  switch (type) {
    case 'success':
      return {
        icon: CheckCircle,
        iconColor: 'text-emerald-400',
        borderColor: 'border-emerald-400/20',
        bgColor: 'bg-emerald-400/10'
      };
    case 'warning':
      return {
        icon: AlertTriangle,
        iconColor: 'text-yellow-400',
        borderColor: 'border-yellow-400/20',
        bgColor: 'bg-yellow-400/10'
      };
    case 'error':
      return {
        icon: XCircle,
        iconColor: 'text-red-400',
        borderColor: 'border-red-400/20',
        bgColor: 'bg-red-400/10'
      };
    case 'info':
      return {
        icon: Info,
        iconColor: 'text-blue-400',
        borderColor: 'border-blue-400/20',
        bgColor: 'bg-blue-400/10'
      };
  }
};

export function NotificationSystem({ notifications, onRemove }: NotificationSystemProps) {
  // Auto-remove notifications after 5 seconds
  useEffect(() => {
    notifications.forEach((notification) => {
      const timer = setTimeout(() => {
        onRemove(notification.id);
      }, 5000);

      return () => clearTimeout(timer);
    });
  }, [notifications, onRemove]);

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-20 right-4 z-50 space-y-2 max-w-sm">
      {notifications.map((notification) => {
        const styles = getNotificationStyles(notification.type);
        const IconComponent = styles.icon;

        return (
          <Card
            key={notification.id}
            className={`glass border ${styles.borderColor} ${styles.bgColor} animate-in slide-in-from-right duration-300`}
          >
            <div className="flex items-start gap-3 p-4">
              <IconComponent className={`h-5 w-5 ${styles.iconColor} mt-0.5 flex-shrink-0`} />
              
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm text-white">
                  {notification.title}
                </h4>
                <p className="text-sm text-white-80 mt-1">
                  {notification.message}
                </p>
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="p-1 hover:bg-white/10 flex-shrink-0"
                onClick={() => onRemove(notification.id)}
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Close notification</span>
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}