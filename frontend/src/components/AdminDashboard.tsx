import { useState, useEffect } from 'react';
import { 
  Shield, Search, Filter, Users, UserCheck, UserPlus, 
  MoreVertical, Edit, Trash2, UserX, Mail, Eye, AlertCircle,
  ChevronLeft, ChevronRight, RefreshCw, Download, Upload,
  User, Crown, Activity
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

interface AdminDashboardProps {
  onBack?: () => void;
}

export default function AdminDashboard({ onBack }: AdminDashboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats>({
    totalUsers: 0,
    activeUsers: 0,
    adminUsers: 0,
    pendingInvites: 0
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

      const response = await fetch(`http://localhost:3002/api/admin/users?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
        setStats(data.statistics || stats);
        setTotalPages(data.pagination?.totalPages || 1);
      } else {
        console.error('Failed to fetch users:', response.statusText);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleUpdate = async (userId: string, newRole: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3002/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ role: newRole })
      });

      if (response.ok) {
        await fetchUsers(); // Refresh the list
      } else {
        console.error('Failed to update user role');
      }
    } catch (error) {
      console.error('Error updating user role:', error);
    }
    setActionDropdown(null);
  };

  const handleStatusUpdate = async (userId: string, newStatus: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3002/api/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        await fetchUsers(); // Refresh the list
      } else {
        console.error('Failed to update user status');
      }
    } catch (error) {
      console.error('Error updating user status:', error);
    }
    setActionDropdown(null);
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3002/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        await fetchUsers(); // Refresh the list
      } else {
        console.error('Failed to delete user');
      }
    } catch (error) {
      console.error('Error deleting user:', error);
    }
    setActionDropdown(null);
  };

  const getRoleColor = (role: string) => {
    switch (role?.toLowerCase()) {
      case 'admin': return 'text-purple-200 bg-gradient-to-r from-purple-500/20 to-violet-500/20 border border-purple-500/30 shadow-lg shadow-purple-500/10';
      case 'analyst': case 'security_analyst': return 'text-blue-200 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border border-blue-500/30 shadow-lg shadow-blue-500/10';
      case 'viewer': return 'text-emerald-200 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 shadow-lg shadow-emerald-500/10';
      case 'security_supervisor': case 'supervisor': return 'text-orange-200 bg-gradient-to-r from-orange-500/20 to-amber-500/20 border border-orange-500/30 shadow-lg shadow-orange-500/10';
      default: return 'text-slate-300 bg-slate-600/20 border border-slate-600/30';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'text-emerald-200 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 shadow-lg shadow-emerald-500/10';
      case 'Inactive': return 'text-slate-300 bg-gradient-to-r from-slate-600/20 to-slate-500/20 border border-slate-600/30';
      case 'Suspended': return 'text-red-200 bg-gradient-to-r from-red-500/20 to-rose-500/20 border border-red-500/30 shadow-lg shadow-red-500/10';
      default: return 'text-slate-300 bg-slate-600/20 border border-slate-600/30';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
      {/* Modern Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-1/4 left-1/6 w-96 h-96 bg-gradient-to-br from-blue-500/20 via-blue-600/15 to-cyan-500/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-gradient-to-tl from-cyan-500/15 via-blue-500/10 to-indigo-500/5 rounded-full blur-3xl" style={{ animation: 'float 6s ease-in-out infinite' }}></div>
          <div className="absolute top-2/3 left-2/3 w-72 h-72 bg-gradient-to-r from-violet-500/10 to-purple-500/8 rounded-full blur-2xl" style={{ animation: 'float 8s ease-in-out infinite reverse' }}></div>
        </div>
        
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-5">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="admin-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(59, 130, 246, 0.3)" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#admin-grid)" />
          </svg>
        </div>
        
        {/* Floating particles */}
        <div className="absolute top-20 left-1/4 w-2 h-2 bg-blue-400/40 rounded-full animate-ping"></div>
        <div className="absolute bottom-1/4 right-1/3 w-1.5 h-1.5 bg-cyan-400/30 rounded-full animate-ping" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-2/3 left-3/4 w-1 h-1 bg-violet-400/50 rounded-full animate-ping" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="relative z-10">
        {/* Modern Header */}
        <div className="bg-slate-900/95 backdrop-blur-xl border-b border-slate-700/50 sticky top-0 z-40">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-transparent to-cyan-600/5"></div>
          <div className="max-w-7xl mx-auto p-8 relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="relative group">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/30 group-hover:scale-105 transition-transform duration-300">
                    <Shield className="w-8 h-8 text-white" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-5 h-5 bg-green-500 rounded-full border-2 border-slate-900 animate-pulse"></div>
                </div>
                <div className="space-y-1">
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-white via-blue-100 to-cyan-100 bg-clip-text text-transparent">
                    Admin Command Center
                  </h1>
                  <p className="text-slate-400 font-medium text-lg">Complete system oversight and user management</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <button
                  onClick={() => fetchUsers()}
                  className="group relative p-3 bg-slate-800/50 hover:bg-slate-700/50 backdrop-blur-sm border border-slate-600/50 hover:border-slate-500/50 text-slate-300 hover:text-white rounded-xl transition-all duration-300 shadow-lg"
                  title="Refresh"
                >
                  <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
                </button>
                <button
                  onClick={() => setShowInviteModal(true)}
                  className="group relative px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-xl font-semibold transition-all duration-300 shadow-2xl shadow-blue-500/30 hover:shadow-blue-500/40 hover:scale-105"
                >
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-5 h-5 group-hover:scale-110 transition-transform duration-200" />
                    Invite User
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto p-8 space-y-8">
          {/* Modern Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="group relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition-opacity"></div>
              <div className="relative bg-slate-800/60 backdrop-blur-xl border border-slate-600/50 rounded-2xl p-8 hover:shadow-2xl hover:shadow-blue-500/20 hover:-translate-y-2 transition-all duration-500">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-blue-500/30">
                    <Users className="w-8 h-8 text-white" />
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">Total Users</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-4xl font-black text-white group-hover:text-blue-300 transition-colors">{stats.totalUsers}</p>
                  <p className="text-sm text-slate-400 font-medium">Registered users</p>
                </div>
              </div>
            </div>

            <div className="group relative">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl blur opacity-20 group-hover:opacity-30 transition-opacity"></div>
              <div className="relative bg-slate-800/60 backdrop-blur-xl border border-slate-600/50 rounded-2xl p-8 hover:shadow-2xl hover:shadow-emerald-500/20 hover:-translate-y-2 transition-all duration-500">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-emerald-500/30">
                    <UserCheck className="w-8 h-8 text-white" />
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">Active Users</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-4xl font-black text-white group-hover:text-emerald-300 transition-colors">{stats.activeUsers}</p>
                  <p className="text-sm text-slate-400 font-medium">Currently active</p>
                </div>
              </div>
            </div>

            <div className="group relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-violet-500 rounded-2xl blur opacity-20 group-hover:opacity-30 transition-opacity"></div>
              <div className="relative bg-slate-800/60 backdrop-blur-xl border border-slate-600/50 rounded-2xl p-8 hover:shadow-2xl hover:shadow-purple-500/20 hover:-translate-y-2 transition-all duration-500">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-purple-500/30">
                    <Crown className="w-8 h-8 text-white" />
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">Admin Users</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-4xl font-black text-white group-hover:text-purple-300 transition-colors">{stats.adminUsers}</p>
                  <p className="text-sm text-slate-400 font-medium">System administrators</p>
                </div>
              </div>
            </div>

            <div className="group relative">
              <div className="absolute inset-0 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl blur opacity-20 group-hover:opacity-30 transition-opacity"></div>
              <div className="relative bg-slate-800/60 backdrop-blur-xl border border-slate-600/50 rounded-2xl p-8 hover:shadow-2xl hover:shadow-amber-500/20 hover:-translate-y-2 transition-all duration-500">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-amber-500/30">
                    <Mail className="w-8 h-8 text-white" />
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">Pending Invites</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-4xl font-black text-white group-hover:text-amber-300 transition-colors">{stats.pendingInvites}</p>
                  <p className="text-sm text-slate-400 font-medium">Awaiting response</p>
                </div>
              </div>
            </div>
          </div>

          {/* Modern Filters and Search */}
          <div className="bg-slate-800/40 backdrop-blur-xl border border-slate-600/50 rounded-2xl p-8 shadow-2xl">
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="flex-1">
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-blue-400 transition-colors w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search users by name, email, or username..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 backdrop-blur-sm"
                  />
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="appearance-none pl-10 pr-8 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 backdrop-blur-sm min-w-[140px]"
                  >
                    <option value="all">All Roles</option>
                    <option value="Admin">Admin</option>
                    <option value="Analyst">Analyst</option>
                    <option value="Viewer">Viewer</option>
                  </select>
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                
                <div className="relative">
                  <Activity className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="appearance-none pl-10 pr-8 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 backdrop-blur-sm min-w-[140px]"
                  >
                    <option value="all">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Modern Users Table */}
          <div className="bg-slate-800/40 backdrop-blur-xl border border-slate-600/50 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-700/30 backdrop-blur-sm">
                  <tr>
                    <th className="px-8 py-6 text-left text-sm font-bold text-slate-200 uppercase tracking-wider">User</th>
                    <th className="px-8 py-6 text-left text-sm font-bold text-slate-200 uppercase tracking-wider">Role</th>
                    <th className="px-8 py-6 text-left text-sm font-bold text-slate-200 uppercase tracking-wider">Status</th>
                    <th className="px-8 py-6 text-left text-sm font-bold text-slate-200 uppercase tracking-wider">Last Login</th>
                    <th className="px-8 py-6 text-left text-sm font-bold text-slate-200 uppercase tracking-wider">Created</th>
                    <th className="px-8 py-6 text-left text-sm font-bold text-slate-200 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-600/30">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-8 py-16 text-center">
                        <div className="flex flex-col items-center justify-center space-y-4">
                          <div className="relative">
                            <div className="w-12 h-12 border-4 border-slate-600 border-t-blue-500 rounded-full animate-spin"></div>
                            <div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-r-cyan-500 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
                          </div>
                          <div className="text-center">
                            <p className="text-slate-300 font-medium">Loading users...</p>
                            <p className="text-slate-500 text-sm mt-1">Please wait while we fetch the user data</p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-8 py-16 text-center">
                        <div className="flex flex-col items-center justify-center space-y-4">
                          <div className="w-16 h-16 bg-slate-700/30 rounded-full flex items-center justify-center">
                            <Users className="w-8 h-8 text-slate-500" />
                          </div>
                          <div className="text-center">
                            <p className="text-slate-300 font-medium">No users found</p>
                            <p className="text-slate-500 text-sm mt-1">Try adjusting your search filters</p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.userId} className="group hover:bg-slate-700/20 transition-all duration-200">
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                            <div className="relative">
                              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform duration-200 shadow-lg shadow-blue-500/20">
                                <User className="w-6 h-6 text-white" />
                              </div>
                              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-slate-800"></div>
                            </div>
                            <div>
                              <p className="font-semibold text-white group-hover:text-blue-300 transition-colors">{user.fullName || user.username}</p>
                              <p className="text-sm text-slate-400 font-medium">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 ${getRoleColor(user.role)}`}>
                            {user.role?.toLowerCase() === 'admin' && <Crown className="w-3 h-3 mr-1" />}
                            {['analyst', 'security_analyst'].includes(user.role?.toLowerCase()) && <Eye className="w-3 h-3 mr-1" />}
                            {user.role?.toLowerCase() === 'viewer' && <User className="w-3 h-3 mr-1" />}
                            {user.role}
                          </span>
                        </td>
                        <td className="px-8 py-6">
                          <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 ${getStatusColor(user.status)}`}>
                            <div className={`w-2 h-2 rounded-full mr-2 ${
                              user.status === 'Active' ? 'bg-green-500 animate-pulse' :
                              user.status === 'Suspended' ? 'bg-red-500' : 'bg-gray-400'
                            }`}></div>
                            {user.status}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-sm text-slate-300 font-medium">
                          {user.lastLogin ? formatDate(user.lastLogin) : 'Never'}
                        </td>
                        <td className="px-8 py-6 text-sm text-slate-300 font-medium">
                          {formatDate(user.createdAt)}
                        </td>
                        <td className="px-8 py-6">
                          <div className="relative">
                            <button
                              onClick={() => setActionDropdown(actionDropdown === user.userId ? null : user.userId)}
                              className="group/btn p-3 hover:bg-slate-600/30 rounded-xl transition-all duration-200 border border-slate-600/20 hover:border-slate-500/40"
                              title="More actions"
                            >
                              <MoreVertical className="w-4 h-4 text-slate-400 group-hover/btn:text-white transition-colors" />
                            </button>
                            
                            {actionDropdown === user.userId && (
                              <div className="absolute right-0 mt-2 w-56 bg-slate-700/95 backdrop-blur-xl border border-slate-600/50 rounded-2xl shadow-2xl z-20 overflow-hidden">
                                <div className="p-2">
                                  <button
                                    onClick={() => handleRoleUpdate(user.userId, user.role?.toLowerCase() === 'admin' ? 'Viewer' : 'Admin')}
                                    className="flex items-center w-full text-left px-4 py-3 text-sm text-slate-300 hover:bg-slate-600/50 hover:text-white rounded-xl transition-all duration-200 group/item"
                                  >
                                    <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center mr-3 group-hover/item:bg-purple-500/30 transition-colors">
                                      <Crown className="w-4 h-4 text-purple-400" />
                                    </div>
                                    <div>
                                      <p className="font-medium">{user.role?.toLowerCase() === 'admin' ? 'Demote to Viewer' : 'Promote to Admin'}</p>
                                      <p className="text-xs text-slate-400">Change user permissions</p>
                                    </div>
                                  </button>
                                  <button
                                    onClick={() => handleStatusUpdate(user.userId, user.status === 'Active' ? 'Inactive' : 'Active')}
                                    className="flex items-center w-full text-left px-4 py-3 text-sm text-slate-300 hover:bg-slate-600/50 hover:text-white rounded-xl transition-all duration-200 group/item"
                                  >
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 group-hover/item:scale-105 transition-transform ${
                                      user.status === 'Active' ? 'bg-amber-500/20' : 'bg-emerald-500/20'
                                    }`}>
                                      {user.status === 'Active' ? <UserX className="w-4 h-4 text-amber-400" /> : <UserCheck className="w-4 h-4 text-emerald-400" />}
                                    </div>
                                    <div>
                                      <p className="font-medium">{user.status === 'Active' ? 'Deactivate' : 'Activate'}</p>
                                      <p className="text-xs text-slate-400">{user.status === 'Active' ? 'Suspend user access' : 'Restore user access'}</p>
                                    </div>
                                  </button>
                                  <div className="border-t border-slate-600/30 my-2"></div>
                                  <button
                                    onClick={() => handleDeleteUser(user.userId)}
                                    className="flex items-center w-full text-left px-4 py-3 text-sm text-red-300 hover:bg-red-500/10 hover:text-red-200 rounded-xl transition-all duration-200 group/item"
                                  >
                                    <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center mr-3 group-hover/item:bg-red-500/30 transition-colors">
                                      <Trash2 className="w-4 h-4 text-red-400" />
                                    </div>
                                    <div>
                                      <p className="font-medium">Delete User</p>
                                      <p className="text-xs text-slate-400">Permanently remove user</p>
                                    </div>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 bg-slate-800/50 border-t border-slate-700/50">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">
                    Page {currentPage} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="p-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Invite User Modal */}
      {showInviteModal && (
        <InviteUserModal 
          onClose={() => setShowInviteModal(false)} 
          onSuccess={() => {
            setShowInviteModal(false);
            fetchUsers();
          }}
        />
      )}
    </div>
  );
}

// Invite User Modal Component
interface InviteUserModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

function InviteUserModal({ onClose, onSuccess }: InviteUserModalProps) {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Viewer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@gmail.com')) {
      setError('Only Gmail addresses are allowed');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3002/api/admin/users/invite', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, fullName, role })
      });

      if (response.ok) {
        onSuccess();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to send invitation');
      }
    } catch (error) {
      setError('Failed to send invitation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 w-full max-w-md">
        <h3 className="text-xl font-semibold text-white mb-4">Invite New User</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Email Address *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@gmail.com"
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="John Doe"
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-colors"
            >
              <option value="Viewer">Viewer</option>
              <option value="Analyst">Analyst</option>
              <option value="Admin">Admin</option>
            </select>
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !email}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Sending...' : 'Send Invite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}