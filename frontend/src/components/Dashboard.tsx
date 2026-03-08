import { CheckCircle, Users, AlertTriangle, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRole } from '../hooks/useRole';
import EnhancedAdminDashboard from './EnhancedAdminDashboard';
import { useEffect, useState } from 'react';

interface DashboardProps {
  // Layout handles navigation now
}

export default function Dashboard({ }: DashboardProps) {
  const { user, loading } = useAuth();
  const { isAdmin } = useRole();
  const [showWelcome, setShowWelcome] = useState(false);

  console.log('Dashboard rendering - User:', user, 'Loading:', loading);

  useEffect(() => {
    // Show welcome message for new login sessions
    const hasShownWelcome = sessionStorage.getItem('welcomeShown');
    if (!hasShownWelcome && user) {
      setShowWelcome(true);
      sessionStorage.setItem('welcomeShown', 'true');
      
      // Auto-hide welcome message after 3 seconds
      const timer = setTimeout(() => {
        setShowWelcome(false);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [user]);

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-300">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Ensure we have a user before rendering
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-300">No user found. Please log in again.</p>
        </div>
      </div>
    );
  }

  // Route admin users to the EnhancedAdminDashboard
  if (isAdmin()) {
    console.log('Rendering admin dashboard for user:', user.username);
    return (
      <div className="relative">
        {showWelcome && (
          <div className="fixed top-4 right-4 z-50 animate-fade-in-up">
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-lg shadow-xl border border-green-400/20 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">Welcome back, {user?.fullName || user?.username}! </span>
              </div>
            </div>
          </div>
        )}
        <EnhancedAdminDashboard />
      </div>
    );
  }

  // For non-admin users, show a basic dashboard or redirect
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-8 border border-slate-700/50 shadow-xl text-center">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-4">
            Welcome, {user?.fullName || user?.username}
          </h1>
          <p className="text-slate-400 text-lg mb-8">
            Your access level does not include administrative features.
          </p>
          <div className="text-slate-500">
            Contact your administrator for additional permissions.
          </div>
        </div>
      </div>
    </div>
  );
}
