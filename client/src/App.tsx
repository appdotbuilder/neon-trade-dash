/**
 * Trading Dashboard Application
 * 
 * A comprehensive dark-neon themed trading platform featuring:
 * - Real-time signal updates and KPI monitoring
 * - Interactive trading charts with lightweight-charts integration (stubbed)
 * - Responsive asset grid with portfolio tracking
 * - Glassmorphism UI with Tailwind CSS and shadcn/ui components
 * - Real-time notifications and chat support
 * - Full tRPC integration for type-safe API communication
 * 
 * Key Features:
 * - Dark background (#0A0A0B) with blue-cyan gradient accents
 * - Responsive design optimized for mobile and desktop
 * - Accessible navigation with focus management and keyboard shortcuts
 * - Real-time data updates via tRPC subscriptions
 * - Comprehensive error handling and user feedback
 * 
 * Technology Stack:
 * - React 18 with TypeScript
 * - Tailwind CSS for styling
 * - Radix UI / shadcn/ui for components
 * - tRPC for API communication
 * - League Spartan font for headings, Inter for body text
 * 
 * Note: This implementation uses demo data for development purposes.
 * In production, all API calls would connect to real backend services.
 */

import { useState } from 'react';
import { Dashboard } from '@/components/Dashboard';
import type { User } from '../../server/src/schema';

function App() {
  // Demo user data - this would come from authentication in production
  const [user] = useState<User>({
    id: 1,
    email: 'miracle@example.com',
    name: 'Miracle',
    role: 'USER',
    tier: 'BASIC',
    verified: true,
    created_at: new Date()
  });

  return <Dashboard user={user} />;
}

export default App;