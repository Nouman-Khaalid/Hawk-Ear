import { useState, useEffect } from 'react';
import {
  Shield, Search, Filter, Users, UserCheck, UserPlus,
  MoreVertical, UserX, Mail, Eye, AlertCircle,
  ChevronLeft, ChevronRight, RefreshCw, Download, Upload,
  User, Crown, Activity, TrendingUp, Calendar, Clock,
  CheckCircle, XCircle, Zap, Target, X
} from 'lucide-react';

interface User {
  userId: string;
  username: string;
  email: string;
  fullName?: string;
  avatarUrl?: string;
  role: 'Admin' | 'Analyst' | 'Viewer';
  status: 'Active' | 'Inactive' | 'Suspended';
  lastLogin?: string;
  createdAt: string;
}

interface UserStats {
  totalUsers: number;
  activeUsers: number;
  adminUsers: number;
  pendingInvites: number;
}

interface SystemMetrics {
  cpuUsage: number;
  memoryUsage: number;
  networkStatus: string;
  activeStreams: number;
  alertsToday: number;
  systemHealth: string;
}

export default function EnhancedAdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats>({
    totalUsers: 0,
    activeUsers: 0,
    adminUsers: 0,
    pendingInvites: 0
  });
  const [metrics, setMetrics] = useState<SystemMetrics>({
    cpuUsage: 45,
    memoryUsage: 68,
    networkStatus: 'Stable',
    activeStreams: 12,
    alertsToday: 8,
    systemHealth: 'Optimal'
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [actionDropdown, setActionDropdown] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
    fetchSystemMetrics();

    // Real-time polling for system metrics
    const interval = setInterval(() => {
      fetchSystemMetrics();
    }, 5000);

    return () => clearInterval(interval);
  }, [searchTerm, roleFilter, statusFilter, currentPage]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({
        search: searchTerm,
        role: roleFilter,
        status: statusFilter,
        page: currentPage.toString(),
        limit: '10'
      });

      // Fetch users from the real API endpoint
      const response = await fetch(`http://127.0.0.1:3002/api/admin/users?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Fetched users data:', data); // Debug log

        // Map the data to match our interface
        const mappedUsers = (data.users || []).map((user: any) => ({
          userId: user.userId,
          username: user.username,
          email: user.email,
          fullName: user.fullName || user.username,
          avatarUrl: user.avatarUrl,
          role: user.role || user.userType || 'Viewer',
          status: user.status || 'Active',
          lastLogin: user.lastLogin,
          createdAt: user.createdAt
        }));

        setUsers(mappedUsers);

        // Update stats with real data
        if (data.statistics) {
          setStats({
            totalUsers: data.statistics.totalUsers || mappedUsers.length,
            activeUsers: data.statistics.activeUsers || mappedUsers.filter((u: any) => u.status === 'Active').length,
            adminUsers: data.statistics.adminUsers || mappedUsers.filter((u: any) => u.role?.toLowerCase() === 'admin').length,
            pendingInvites: data.statistics.pendingInvites || 0
          });
        } else {
          // Calculate stats from users if not provided
          setStats({
            totalUsers: mappedUsers.length,
            activeUsers: mappedUsers.filter((u: any) => u.status === 'Active').length,
            adminUsers: mappedUsers.filter((u: any) => u.role?.toLowerCase() === 'admin').length,
            pendingInvites: 0
          });
        }

        // Update pagination
        setTotalPages(data.pagination?.totalPages || Math.ceil(mappedUsers.length / 10));

      } else {
        console.error('Failed to fetch users:', response.statusText);
        // Fallback to empty state on error
        setUsers([]);
        setStats({ totalUsers: 0, activeUsers: 0, adminUsers: 0, pendingInvites: 0 });
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      // Fallback to empty state on error
      setUsers([]);
      setStats({ totalUsers: 0, activeUsers: 0, adminUsers: 0, pendingInvites: 0 });
    } finally {
      setLoading(false);
    }
  };

  // Fetch real system metrics
  const fetchSystemMetrics = async () => {
    try {
      const token = localStorage.getItem('token');
      // Use the newly updated dashboard endpoint
      const response = await fetch('http://localhost:3002/api/dashboard/db/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        // console.log('System metrics:', result);

        if (result.success && result.data) {
          const d = result.data;

          // Update System Metrics
          setMetrics(prev => ({
            ...prev,
            cpuUsage: d.system?.cpuUsage || 0,
            memoryUsage: d.system?.memoryUsage || 0,
            activeStreams: d.audioStreams || 0,
            alertsToday: d.securityAlerts || 0,
            systemHealth: (d.system?.cpuUsage > 90 || d.system?.memoryUsage > 90) ? 'Critical' : 'Optimal',
            networkStatus: 'Stable' // Hard to check from client, assuming stable if fetch worked
          }));

          // Update User Stats (Real-time)
          if (d.users) {
            setStats({
              totalUsers: d.users.total,
              activeUsers: d.users.active,
              adminUsers: d.users.admin,
              pendingInvites: d.users.pending
            });
          }
        }
      }
    } catch (error) {
      console.error('Error fetching system metrics:', error);
    }
  };

  const formatLastLogin = (lastLogin?: string) => {
    if (!lastLogin) return 'Never';
    const date = new Date(lastLogin);
    const now = new Date();
    const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hours ago`;
    return date.toLocaleDateString();
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'Admin': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'Analyst': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'Viewer': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'inactive':
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      case 'suspended':
      case 'locked':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Admin Command Center
            </h1>
            <p className="text-slate-400 text-lg">Complete system oversight and user management</p>
          </div>
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-2 px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/30">
              <RefreshCw className="w-5 h-5" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Enhanced Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div className="flex items-center gap-1 text-green-400 text-sm font-medium">
              <TrendingUp className="w-4 h-4" />
              +12% this month
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{stats.totalUsers}</h3>
            <p className="text-slate-400 font-medium">Total Users</p>
            <p className="text-xs text-slate-500 mt-1">Registered users</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-white" />
            </div>
            <div className="flex items-center gap-1 text-green-400 text-sm font-medium">
              <CheckCircle className="w-4 h-4" />
              75% active
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{stats.activeUsers}</h3>
            <p className="text-slate-400 font-medium">Active Users</p>
            <p className="text-xs text-slate-500 mt-1">Currently active</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Crown className="w-6 h-6 text-white" />
            </div>
            <div className="text-slate-400 text-sm font-medium">System admins</div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{stats.adminUsers}</h3>
            <p className="text-slate-400 font-medium">Admin Users</p>
            <p className="text-xs text-slate-500 mt-1">System administrators</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
              <Mail className="w-6 h-6 text-white" />
            </div>
            <div className="text-orange-400 text-sm font-medium">Awaiting response</div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{stats.pendingInvites}</h3>
            <p className="text-slate-400 font-medium">Pending Invites</p>
            <p className="text-xs text-slate-500 mt-1">Awaiting response</p>
          </div>
        </div>
      </div>

      {/* System Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-white">System Performance</h3>
            <Activity className="w-6 h-6 text-blue-400" />
          </div>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-slate-300">CPU Usage</span>
                <span className="text-white font-semibold">{metrics.cpuUsage.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-slate-700/50 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${metrics.cpuUsage}%` }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-slate-300">Memory Usage</span>
                <span className="text-white font-semibold">{metrics.memoryUsage.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-slate-700/50 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${metrics.memoryUsage}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-white">System Health</h3>
            <Target className="w-6 h-6 text-green-400" />
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Network Status</span>
              <span className="flex items-center gap-2 text-green-400">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                {metrics.networkStatus}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">System Health</span>
              <span className="flex items-center gap-2 text-green-400">
                <CheckCircle className="w-4 h-4" />
                {metrics.systemHealth}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Active Streams</span>
              <span className="text-white font-semibold">{metrics.activeStreams}</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-white">Today's Activity</h3>
            <Zap className="w-6 h-6 text-yellow-400" />
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Alerts Generated</span>
              <span className="text-yellow-400 font-semibold">{metrics.alertsToday}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Last Admin Login</span>
              <span className="text-white font-semibold">2 hours ago</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">System Uptime</span>
              <span className="text-green-400 font-semibold">99.9%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Personnel Overview Section */}
      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Personnel Overview</h2>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search users by name, email, or username..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-80"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Analyst">Analyst</option>
              <option value="Viewer">Viewer</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <span className="ml-3 text-slate-400">Loading users...</span>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-600/30">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-slate-700/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">User</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Last Login</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Created</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-slate-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-600/30">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center">
                          <Users className="w-12 h-12 text-slate-500 mb-4" />
                          <h3 className="text-lg font-medium text-slate-300 mb-2">No users found</h3>
                          <p className="text-slate-500">Try adjusting your search filters</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.userId} className="hover:bg-slate-700/20 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center mr-4">
                              <span className="text-white font-semibold text-sm">
                                {(user.fullName || user.username)[0].toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <div className="text-white font-semibold">{user.fullName || user.username}</div>
                              <div className="text-slate-400 text-sm">{user.email}</div>
                              <div className="text-slate-500 text-xs">@{user.username}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getRoleColor(user.role)}`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(user.status)}`}>
                            <div className={`w-1.5 h-1.5 rounded-full mr-2 ${getStatusColor(user.status).includes('green') ? 'bg-green-400' : getStatusColor(user.status).includes('red') ? 'bg-red-400' : 'bg-gray-400'}`}></div>
                            {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-slate-300">{formatLastLogin(user.lastLogin)}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-slate-300">{new Date(user.createdAt).toLocaleDateString()}</div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end">
                            <button
                              onClick={() => setSelectedUser(user)}
                              className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all duration-200"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <div className="text-slate-400">
              Showing {users.length} users (Page {currentPage} of {totalPages})
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-xl transition-all duration-200"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-xl transition-all duration-200"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-br from-slate-800/95 to-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-700/50 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white">User Details</h3>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="p-2 text-slate-400 hover:text-slate-300 hover:bg-slate-700/50 rounded-xl transition-all duration-200"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6">
                {/* User Profile Header */}
                <div className="flex items-center space-x-4 pb-6 border-b border-slate-700/50">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
                    <span className="text-white font-bold text-xl">
                      {(selectedUser.fullName || selectedUser.username)[0].toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-white">{selectedUser.fullName || selectedUser.username}</h4>
                    <p className="text-slate-400">@{selectedUser.username}</p>
                    <p className="text-slate-500">{selectedUser.email}</p>
                  </div>
                </div>

                {/* User Information Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">User ID</label>
                      <p className="text-white bg-slate-700/30 px-3 py-2 rounded-lg font-mono text-sm">{selectedUser.userId}</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">Role</label>
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getRoleColor(selectedUser.role)}`}>
                        {selectedUser.role}
                      </span>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">Status</label>
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedUser.status)}`}>
                        <div className={`w-2 h-2 rounded-full mr-2 ${getStatusColor(selectedUser.status).includes('green') ? 'bg-green-400' : getStatusColor(selectedUser.status).includes('red') ? 'bg-red-400' : 'bg-gray-400'}`}></div>
                        {selectedUser.status.charAt(0).toUpperCase() + selectedUser.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">Created At</label>
                      <p className="text-white">{new Date(selectedUser.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">Last Login</label>
                      <p className="text-white">{formatLastLogin(selectedUser.lastLogin)}</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">Account Age</label>
                      <p className="text-white">{Math.floor((Date.now() - new Date(selectedUser.createdAt).getTime()) / (1000 * 60 * 60 * 24))} days</p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-6 border-t border-slate-700/50">
                  <button
                    onClick={() => setSelectedUser(null)}
                    className="flex-1 px-4 py-3 bg-slate-600/50 hover:bg-slate-500/50 text-slate-300 rounded-xl transition-all duration-200"
                  >
                    Close
                  </button>
                  <button
                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200"
                    onClick={() => {
                      setSelectedUser(null);
                      // Navigate to full user management page
                      console.log('Navigate to User Management page for:', selectedUser.userId);
                    }}
                  >
                    Manage User
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-md border border-slate-600/50 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-white">Invite New User</h3>
              <button
                onClick={() => setShowInviteModal(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Email Address</label>
                <input
                  type="email"
                  placeholder="user@example.com"
                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Role</label>
                <select className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="Viewer">Viewer</option>
                  <option value="Analyst">Analyst</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="flex-1 px-4 py-3 bg-slate-600/50 hover:bg-slate-500/50 text-slate-300 rounded-xl transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200"
                >
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}