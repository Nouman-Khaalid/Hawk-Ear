import { AuthProvider, useAuth } from './context/AuthContext';
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import LiveDashboard from './components/LiveDashboard';
import UserManagement from './components/UserManagement';
import AlertManager from './components/AlertManager';
import StreamManager from './components/StreamManager';
import KeywordManager from './components/KeywordManager';
import SettingsManager from './components/SettingsManager';
import SystemSettings from './components/SystemSettings';
import SystemLogs from './components/SystemLogs';
import { TranscriptionDashboard } from './components/TranscriptionDashboard';
import DiarizationDashboard from './components/DiarizationDashboard';
import SupervisorDashboard from './components/SupervisorDashboard';
import AnalystDashboard from './components/AnalystDashboard';
import ViewerDashboard from './components/ViewerDashboard';
import { useRole } from './hooks/useRole';
import { type NavItemId } from './utils/rolePermissions';

// ─── Global Error Boundary ────────────────────────────────────────────────────
// Catches any unhandled component crash and shows a friendly error instead of
// a blank white screen.
interface ErrorBoundaryState { hasError: boolean; message: string; }
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unknown error' };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('💥 React Error Boundary caught:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh', background: '#0f172a', display: 'flex',
          flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: '#f1f5f9', fontFamily: 'system-ui, sans-serif', padding: '2rem', textAlign: 'center'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f87171', marginBottom: '0.5rem' }}>
            Something went wrong
          </h1>
          <p style={{ color: '#94a3b8', marginBottom: '1.5rem', maxWidth: 480 }}>
            {this.state.message}
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '0.6rem 1.6rem', borderRadius: '0.5rem', background: '#3b82f6',
              color: 'white', border: 'none', cursor: 'pointer', fontSize: '1rem', fontWeight: 600
            }}
          >
            🔄 Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
// ─────────────────────────────────────────────────────────────────────────────

type PageType = 'dashboard' | 'live-dashboard' | 'transcription' | 'diarization' | 'user-management' | 'alerts' | 'streams' | 'keywords' | 'settings' | 'logs' | 'supervisor-dashboard' | 'analyst-dashboard' | 'viewer-dashboard';

// ─── Route guard: checks if user's role can access a nav item ────────────────
function RoleGuard({ navId, children }: { navId: NavItemId; children: React.ReactNode }) {
  const { canAccessNav, defaultRoute } = useRole();
  if (!canAccessNav(navId)) {
    return <Navigate to={defaultRoute} replace />;
  }
  return <>{children}</>;
}

// ─── Redirect "/" to the correct dashboard for the user's role ────────────────
function RoleRedirect() {
  const { defaultRoute } = useRole();
  return <Navigate to={defaultRoute} replace />;
}

function AppContent() {
  const { user, loading, authenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  console.log('AppContent - User:', user, 'Loading:', loading, 'Authenticated:', authenticated);

  const handleNavigate = (page: PageType) => {
    navigate(`/${page === 'dashboard' ? '' : page}`);
  };

  if (loading) {
    console.log('Showing loading screen...');
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-300">Loading...</p>
        </div>
      </div>
    );
  }

  if (authenticated && user) {
    console.log('User authenticated, showing main app...');
    return (
      <div className="animate-fade-in">
        <Layout onNavigate={handleNavigate}>
          <Routes>
            {/* Root redirects to role-appropriate dashboard */}
            <Route path="/" element={<RoleRedirect />} />

            {/* Admin routes (existing) */}
            <Route path="/dashboard" element={<RoleGuard navId="dashboard"><Dashboard /></RoleGuard>} />
            <Route path="/live-dashboard" element={<RoleGuard navId="live-dashboard"><LiveDashboard /></RoleGuard>} />
            <Route path="/transcription" element={<RoleGuard navId="transcription"><TranscriptionDashboard /></RoleGuard>} />
            <Route path="/diarization" element={<RoleGuard navId="diarization"><DiarizationDashboard /></RoleGuard>} />
            <Route path="/user-management" element={<RoleGuard navId="user-management"><UserManagement /></RoleGuard>} />
            <Route path="/alerts" element={<RoleGuard navId="alerts"><AlertManager /></RoleGuard>} />
            <Route path="/streams" element={<RoleGuard navId="streams"><StreamManager /></RoleGuard>} />
            <Route path="/keywords" element={<RoleGuard navId="keywords"><KeywordManager /></RoleGuard>} />
            <Route path="/settings" element={<RoleGuard navId="settings"><SystemSettings onNavigate={handleNavigate} /></RoleGuard>} />
            <Route path="/logs" element={<RoleGuard navId="logs"><SystemLogs onNavigate={handleNavigate} /></RoleGuard>} />

            {/* Role-specific dashboards */}
            <Route path="/supervisor-dashboard" element={<RoleGuard navId="supervisor-dashboard"><SupervisorDashboard /></RoleGuard>} />
            <Route path="/analyst-dashboard" element={<RoleGuard navId="analyst-dashboard"><AnalystDashboard /></RoleGuard>} />
            <Route path="/viewer-dashboard" element={<RoleGuard navId="viewer-dashboard"><ViewerDashboard /></RoleGuard>} />

            {/* Catch-all: redirect unknown routes to role default */}
            <Route path="*" element={<RoleRedirect />} />
          </Routes>
        </Layout>
      </div>
    );
  } else {
    console.log('User not authenticated, showing login...');
    return (
      <div className="animate-fade-in">
        <LoginPage />
      </div>
    );
  }
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
