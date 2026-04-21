import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authService, type User } from '../lib/apiService';
import { type UserRole } from '../utils/rolePermissions';

// TODO: TEMPORARY BYPASS - REMOVE BEFORE PRODUCTION
// To test different roles, change TEST_ROLE to:
// 'admin'
// 'security_supervisor'
// 'security_analyst'
// 'viewer'
const TEST_ROLE: UserRole = 'admin';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  authenticated: boolean;
  signIn: (email: string, password: string, verificationCode?: string) => Promise<{ error: Error | null; success: boolean }>;
  signUp: (userData: {
    email: string;
    password: string;
    username: string;
    firstName?: string;
    lastName?: string;
  }) => Promise<{ error: Error | null; success: boolean }>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      // TODO: TEMPORARY BYPASS - REMOVE BEFORE PRODUCTION
      const bypassUser: User = {
        userId: 'test-001',
        email: 'test@hawkear.com',
        username: 'testuser',
        fullName: 'Test User',
        role: TEST_ROLE,
        status: 'Active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setUser(bypassUser);
      setAuthenticated(true);
      setLoading(false);
      console.log(`🔓 [BYPASS] Auto-logged in as "${TEST_ROLE}" — REMOVE BEFORE PRODUCTION`);
      return;
      // END BYPASS

      if (authService.isAuthenticated()) {
        await loadUserProfile();
      } else {
        setUser(null);
        setAuthenticated(false);
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      authService.logout();
      setUser(null);
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const loadUserProfile = async () => {
    try {
      const response = await authService.getProfile();
      if (response.success && response.data) {
        setUser(response.data);
        setAuthenticated(true);
      } else {
        throw new Error('Failed to load profile');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      setUser(null);
      setAuthenticated(false);
      throw error;
    }
  };

  const signIn = async (email: string, password: string, verificationCode?: string) => {
    setLoading(true);
    try {
      const response = await authService.login(email, password, verificationCode);

      if (response.success && response.data && response.data.user) {
        setUser(response.data.user);
        setAuthenticated(true);

        console.log(`✅ User ${response.data.user.email} logged in successfully - Role: ${response.data.user.role}`);

        return { error: null, success: true };
      } else {
        return {
          error: new Error(response.message || response.error || 'Login failed'),
          success: false
        };
      }
    } catch (error) {
      console.error('❌ Sign in error:', error);
      return {
        error: error instanceof Error ? error : new Error('Authentication failed'),
        success: false
      };
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (userData: {
    email: string;
    password: string;
    username: string;
    firstName?: string;
    lastName?: string;
  }) => {
    setLoading(true);
    try {
      const response = await authService.register(userData);
      
      if (response.success) {
        return { error: null, success: true };
      } else {
        return { 
          error: new Error(response.message || response.error || 'Registration failed'), 
          success: false 
        };
      }
    } catch (error) {
      console.error('Sign up error:', error);
      return { 
        error: error instanceof Error ? error : new Error('Registration failed'), 
        success: false 
      };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    setLoading(true);
    try {
      await authService.logout();
      setUser(null);
      setAuthenticated(false);
      localStorage.removeItem('mock_auth_enabled');
    } catch (error) {
      console.error('Sign out error:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshAuth = async () => {
    if (!authService.isAuthenticated()) {
      setUser(null);
      setAuthenticated(false);
      return;
    }

    try {
      await loadUserProfile();
    } catch (error) {
      console.error('Auth refresh error:', error);
      await signOut();
    }
  };

  const value = {
    user,
    loading,
    authenticated,
    signIn,
    signUp,
    signOut,
    refreshAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
