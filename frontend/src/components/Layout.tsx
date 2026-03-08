import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Shield,
  LogOut,
  Bell,
  Settings,
  Users,
  BarChart3,
  Monitor,
  AlertTriangle,
  Camera,
  Hash,
  Menu,
  X,
  Activity,
  Eye,
  TrendingUp,
  Zap,
  ChevronLeft,
  ChevronRight,
  FileText,
  User,
  Calendar,
  Mail,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRole } from '../hooks/useRole';
import { type NavItemId, rolePermissions } from '../utils/rolePermissions';

interface LayoutProps {
  children: React.ReactNode;
  onNavigate?: (page: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, onNavigate }) => {
  const { user, signOut } = useAuth();
  const { canAccessNav, role } = useRole();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [userProfileData, setUserProfileData] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Full navigation item list — filtered by role below
  const allNavigationItems = [
    {
      id: 'dashboard' as NavItemId,
      label: 'Dashboard',
      icon: BarChart3,
      path: '/dashboard',
      badge: null
    },
    {
      id: 'supervisor-dashboard' as NavItemId,
      label: 'Supervisor Dashboard',
      icon: Shield,
      path: '/supervisor-dashboard',
      badge: null
    },
    {
      id: 'analyst-dashboard' as NavItemId,
      label: 'Analyst Dashboard',
      icon: TrendingUp,
      path: '/analyst-dashboard',
      badge: null
    },
    {
      id: 'viewer-dashboard' as NavItemId,
      label: 'Viewer Dashboard',
      icon: Eye,
      path: '/viewer-dashboard',
      badge: null
    },
    {
      id: 'live-dashboard' as NavItemId,
      label: 'Live Operations',
      icon: Monitor,
      path: '/live-dashboard',
      badge: 'LIVE'
    },
    {
      id: 'transcription' as NavItemId,
      label: 'Speech Transcription',
      icon: FileText,
      path: '/transcription',
      badge: null
    },
    {
      id: 'diarization' as NavItemId,
      label: 'Speaker Diarization',
      icon: Users,
      path: '/diarization',
      badge: null
    },
    {
      id: 'user-management' as NavItemId,
      label: 'User Management',
      icon: Users,
      path: '/user-management',
      badge: null
    },
    {
      id: 'alerts' as NavItemId,
      label: 'Alert Manager',
      icon: AlertTriangle,
      path: '/alerts',
      badge: '4'
    },
    {
      id: 'streams' as NavItemId,
      label: 'Stream Manager',
      icon: Camera,
      path: '/streams',
      badge: null
    },
    {
      id: 'keywords' as NavItemId,
      label: 'Keywords',
      icon: Hash,
      path: '/keywords',
      badge: null
    },
    {
      id: 'settings' as NavItemId,
      label: 'Settings',
      icon: Settings,
      path: '/settings',
      badge: null
    },
    {
      id: 'logs' as NavItemId,
      label: 'System Logs',
      icon: Activity,
      path: '/logs',
      badge: null
    }
  ];

  // Filter nav items based on the current user's role permissions
  const navigationItems = allNavigationItems.filter(item => canAccessNav(item.id));

  const isActivePage = (path: string) => {
    if (path === '/dashboard' && (location.pathname === '/' || location.pathname === '/dashboard')) {
      return true;
    }
    return location.pathname === path;
  };

  const handleNavigationClick = (id: string) => {
    onNavigate?.(id as any);
    setMobileMenuOpen(false);
  };

  const fetchUserProfile = async () => {
    if (!user?.userId) return;

    setLoadingProfile(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3002/api/users/${user.userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUserProfileData(data.data);
        } else {
          console.error('Failed to fetch user profile:', data.message);
          // Fallback to available user data
          setUserProfileData(user);
        }
      } else {
        console.error('Failed to fetch user profile:', response.statusText);
        // Fallback to available user data
        setUserProfileData(user);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      // Fallback to available user data
      setUserProfileData(user);
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleUserProfileClick = () => {
    setShowUserProfile(true);
    fetchUserProfile();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Mobile Header */}
      <div className="lg:hidden bg-slate-900/95 backdrop-blur-xl border-b border-slate-700/50 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-500 rounded-xl flex items-center justify-center shadow-xl shadow-blue-500/30">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">HAWK-EAR</h1>
              <p className="text-xs text-slate-400">{rolePermissions[role].label} Console</p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="absolute top-full left-0 right-0 bg-slate-900/98 backdrop-blur-xl border-b border-slate-700/50 shadow-xl">
            <div className="max-h-[80vh] overflow-y-auto">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = isActivePage(item.path);

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigationClick(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all duration-200 ${isActive
                        ? 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border-r-2 border-blue-500 text-white'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                      }`}
                  >
                    <Icon className={`w-5 h-5 ${isActive ? 'text-blue-400' : ''}`} />
                    <span className="font-medium">{item.label}</span>
                    {item.badge && (
                      <span className={`ml-auto px-2 py-0.5 rounded-full text-xs font-bold ${item.badge === 'LIVE'
                          ? 'bg-red-500 text-white animate-pulse'
                          : 'bg-blue-500 text-white'
                        }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`hidden lg:flex flex-col bg-slate-900/95 backdrop-blur-xl border-r border-slate-700/50 transition-all duration-300 ${sidebarCollapsed ? 'w-20' : 'w-80'
          } min-h-screen sticky top-0 z-40`}>
          {/* Sidebar Header */}
          <div className="p-6 border-b border-slate-700/50">
            <div className="flex items-center justify-between">
              <div className={`flex items-center gap-3 ${sidebarCollapsed ? 'justify-center' : ''}`}>
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-500 rounded-xl flex items-center justify-center shadow-xl shadow-blue-500/30">
                  <Shield className="w-7 h-7 text-white" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-slate-900 animate-pulse"></div>
                </div>
                {!sidebarCollapsed && (
                  <div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                      HAWK-EAR
                    </h1>
                    <p className="text-xs text-slate-400 font-medium">{rolePermissions[role].label} Console</p>
                  </div>
                )}
              </div>
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
              >
                {sidebarCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = isActivePage(item.path);

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigationClick(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative ${isActive
                      ? 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border border-blue-500/30 text-white shadow-lg shadow-blue-500/20'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/50 hover:border hover:border-slate-600/30'
                    } ${sidebarCollapsed ? 'justify-center px-3' : ''}`}
                  title={sidebarCollapsed ? item.label : ''}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-blue-400' : 'group-hover:text-blue-400'} transition-colors`} />

                  {!sidebarCollapsed && (
                    <>
                      <span className="font-medium flex-1 text-left">{item.label}</span>
                      {item.badge && (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${item.badge === 'LIVE'
                            ? 'bg-red-500 text-white animate-pulse'
                            : 'bg-blue-500 text-white'
                          }`}>
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}

                  {sidebarCollapsed && item.badge && (
                    <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${item.badge === 'LIVE'
                        ? 'bg-red-500 animate-pulse'
                        : 'bg-blue-500'
                      }`}></div>
                  )}

                  {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-gradient-to-b from-blue-500 to-cyan-500 rounded-r-full"></div>
                  )}
                </button>
              );
            })}
          </nav>

          {/* User Profile */}
          <div className="p-4 border-t border-slate-700/50">
            {!sidebarCollapsed ? (
              <div className="space-y-4">
                {/* Quick Actions */}
                <div className="flex items-center gap-2">
                  <button className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-xl transition-all duration-200">
                    <Bell className="w-4 h-4" />
                    <span className="text-sm">Alerts</span>
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  </button>
                  <button className="flex items-center justify-center p-2 text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-xl transition-all duration-200">
                    <Activity className="w-4 h-4" />
                  </button>
                </div>

                {/* User Info */}
                <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl">
                  <button
                    onClick={handleUserProfileClick}
                    className="w-10 h-10 bg-gradient-to-br from-slate-700 to-slate-800 rounded-xl flex items-center justify-center border border-slate-600 hover:border-blue-500/50 transition-all duration-200 hover:bg-gradient-to-br hover:from-blue-600 hover:to-blue-700"
                    title="View Profile"
                  >
                    <span className="text-white font-semibold text-sm">
                      {(user?.fullName || user?.username || 'A')[0].toUpperCase()}
                    </span>
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {user?.fullName || user?.username || 'Admin'}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                  </div>
                  <button
                    onClick={signOut}
                    className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200"
                    title="Sign out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <button className="w-full flex items-center justify-center p-3 text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-xl transition-all duration-200 relative">
                  <Bell className="w-5 h-5" />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></div>
                </button>
                <button
                  onClick={handleUserProfileClick}
                  className="w-full flex items-center justify-center p-3 bg-slate-800/50 rounded-xl hover:bg-gradient-to-br hover:from-blue-600 hover:to-blue-700 transition-all duration-200"
                  title="View Profile"
                >
                  <span className="text-white font-semibold">
                    {(user?.fullName || user?.username || 'A')[0].toUpperCase()}
                  </span>
                </button>
                <button
                  onClick={signOut}
                  className="w-full flex items-center justify-center p-3 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200"
                  title="Sign out"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-h-screen">
          {children}
        </main>
      </div>

      {/* User Profile Modal */}
      {showUserProfile && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">User Profile</h2>
              <button
                onClick={() => setShowUserProfile(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingProfile ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                <span className="ml-3 text-slate-400">Loading profile...</span>
              </div>
            ) : userProfileData ? (
              <div className="space-y-6">
                {/* Profile Header */}
                <div className="flex items-center gap-6 p-6 bg-slate-800/50 rounded-xl">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center border-2 border-blue-500/30">
                    {userProfileData.avatarUrl ? (
                      <img
                        src={userProfileData.avatarUrl}
                        alt={userProfileData.fullName || userProfileData.username}
                        className="w-full h-full rounded-2xl object-cover"
                      />
                    ) : (
                      <span className="text-white font-bold text-2xl">
                        {(userProfileData.fullName || userProfileData.username || 'A')[0].toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-white mb-1">
                      {userProfileData.fullName || userProfileData.username}
                    </h3>
                    <p className="text-blue-400 font-medium mb-2">{userProfileData.email}</p>
                    <div className="flex items-center gap-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${userProfileData.role?.toLowerCase() === 'admin'
                          ? 'bg-red-500/20 text-red-400 border-red-500/30'
                          : ['analyst', 'security_analyst'].includes(userProfileData.role?.toLowerCase())
                            ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                            : 'bg-green-500/20 text-green-400 border-green-500/30'
                        }`}>
                        <Shield className="w-4 h-4 mr-1" />
                        {userProfileData.role}
                      </span>
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${userProfileData.status === 'Active'
                          ? 'bg-green-500/20 text-green-400 border-green-500/30'
                          : userProfileData.status === 'Inactive'
                            ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                            : 'bg-red-500/20 text-red-400 border-red-500/30'
                        }`}>
                        <Activity className="w-4 h-4 mr-1" />
                        {userProfileData.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Profile Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Basic Information */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                      <User className="w-5 h-5 text-blue-400" />
                      Basic Information
                    </h4>
                    <div className="space-y-3">
                      <div className="p-4 bg-slate-800/30 rounded-lg">
                        <label className="text-slate-400 text-sm">User ID</label>
                        <p className="text-white font-medium">{userProfileData.userId}</p>
                      </div>
                      <div className="p-4 bg-slate-800/30 rounded-lg">
                        <label className="text-slate-400 text-sm">Username</label>
                        <p className="text-white font-medium">{userProfileData.username}</p>
                      </div>
                      <div className="p-4 bg-slate-800/30 rounded-lg">
                        <label className="text-slate-400 text-sm">Full Name</label>
                        <p className="text-white font-medium">{userProfileData.fullName || 'Not provided'}</p>
                      </div>
                      <div className="p-4 bg-slate-800/30 rounded-lg">
                        <label className="text-slate-400 text-sm flex items-center gap-1">
                          <Mail className="w-4 h-4" />
                          Email Address
                        </label>
                        <p className="text-white font-medium">{userProfileData.email}</p>
                      </div>
                    </div>
                  </div>

                  {/* Account Details */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                      <Settings className="w-5 h-5 text-blue-400" />
                      Account Details
                    </h4>
                    <div className="space-y-3">
                      <div className="p-4 bg-slate-800/30 rounded-lg">
                        <label className="text-slate-400 text-sm">Role & Permissions</label>
                        <p className="text-white font-medium">{userProfileData.role}</p>
                        <p className="text-slate-400 text-xs mt-1">
                          {userProfileData.role?.toLowerCase() === 'admin' ? 'Full system access' :
                            ['analyst', 'security_analyst'].includes(userProfileData.role?.toLowerCase()) ? 'Analysis and monitoring access' :
                            ['security_supervisor', 'supervisor'].includes(userProfileData.role?.toLowerCase()) ? 'Team oversight and alert management' :
                              'View-only access'}
                        </p>
                      </div>
                      <div className="p-4 bg-slate-800/30 rounded-lg">
                        <label className="text-slate-400 text-sm">Account Status</label>
                        <p className="text-white font-medium">{userProfileData.status}</p>
                        <p className="text-slate-400 text-xs mt-1">
                          {userProfileData.status === 'Active' ? 'Account is active and functional' :
                            userProfileData.status === 'Inactive' ? 'Account temporarily disabled' :
                              'Account access restricted'}
                        </p>
                      </div>
                      <div className="p-4 bg-slate-800/30 rounded-lg">
                        <label className="text-slate-400 text-sm flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          Last Login
                        </label>
                        <p className="text-white font-medium">
                          {userProfileData.lastLogin
                            ? new Date(userProfileData.lastLogin).toLocaleString()
                            : 'Never'}
                        </p>
                      </div>
                      <div className="p-4 bg-slate-800/30 rounded-lg">
                        <label className="text-slate-400 text-sm flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Member Since
                        </label>
                        <p className="text-white font-medium">
                          {userProfileData.createdAt
                            ? new Date(userProfileData.createdAt).toLocaleDateString()
                            : 'Unknown'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Information */}
                {userProfileData.department || userProfileData.phone || userProfileData.location ? (
                  <div className="p-6 bg-slate-800/30 rounded-xl">
                    <h4 className="text-lg font-semibold text-white mb-4">Additional Information</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {userProfileData.department && (
                        <div>
                          <label className="text-slate-400 text-sm">Department</label>
                          <p className="text-white font-medium">{userProfileData.department}</p>
                        </div>
                      )}
                      {userProfileData.phone && (
                        <div>
                          <label className="text-slate-400 text-sm">Phone</label>
                          <p className="text-white font-medium">{userProfileData.phone}</p>
                        </div>
                      )}
                      {userProfileData.location && (
                        <div>
                          <label className="text-slate-400 text-sm">Location</label>
                          <p className="text-white font-medium">{userProfileData.location}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* Action Buttons */}
                <div className="flex items-center gap-4 pt-4 border-t border-slate-700/50">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 hover:text-blue-300 rounded-xl transition-all duration-200 border border-blue-500/30">
                    <Settings className="w-5 h-5" />
                    Edit Profile
                  </button>
                  <button
                    onClick={signOut}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 rounded-xl transition-all duration-200 border border-red-500/30"
                  >
                    <LogOut className="w-5 h-5" />
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-slate-400">Failed to load user profile</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;