import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Download,
  Edit,
  Trash2,
  UserCheck,
  Clock,
  Activity,
  CheckCircle,
  XCircle,
  AlertCircle,
  AlertTriangle,
  Eye,
  Mail
} from 'lucide-react';

type Role = 'Admin' | 'Supervisor' | 'Analyst' | 'Viewer';
type Status = 'Active' | 'Inactive' | 'Pending' | 'Suspended';

interface User {
  userId: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  location: string;
  role: Role;
  status: Status;
  lastLogin: string;
  loginCount: number;
  startDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

interface UserFormState {
  fullName: string;
  email: string;
  username: string;
  phone: string;
  department: string;
  location: string;
  startDate: string;
  notes: string;
  role: Role;
  status: Status;
}

const INITIAL_FORM: UserFormState = {
  fullName: '',
  email: '',
  username: '',
  phone: '',
  department: '',
  location: '',
  startDate: '',
  notes: '',
  role: 'Viewer',
  status: 'Pending'
};

const MOCK_USERS: User[] = [
  {
    userId: 'usr-001',
    username: 'sarah.khan',
    fullName: 'Sarah Khan',
    email: 'sarah.khan@hawkear.com',
    phone: '+1 (555) 101-2020',
    department: 'IT Security',
    location: 'New York, NY',
    role: 'Admin',
    status: 'Active',
    lastLogin: '2026-04-18T08:42:00Z',
    loginCount: 842,
    startDate: '2023-02-14',
    notes: 'Primary admin, on-call rotation A.',
    createdAt: '2023-02-14T10:00:00Z',
    updatedAt: '2026-04-18T08:42:00Z'
  },
  {
    userId: 'usr-002',
    username: 'marcus.lee',
    fullName: 'Marcus Lee',
    email: 'marcus.lee@hawkear.com',
    phone: '+1 (555) 202-3030',
    department: 'Security Operations',
    location: 'Austin, TX',
    role: 'Supervisor',
    status: 'Active',
    lastLogin: '2026-04-17T18:10:00Z',
    loginCount: 411,
    startDate: '2024-05-20',
    notes: 'SOC lead, evening shift.',
    createdAt: '2024-05-20T09:00:00Z',
    updatedAt: '2026-04-17T18:10:00Z'
  },
  {
    userId: 'usr-003',
    username: 'priya.rao',
    fullName: 'Priya Rao',
    email: 'priya.rao@hawkear.com',
    phone: '+1 (555) 303-4040',
    department: 'Security Operations',
    location: 'Remote',
    role: 'Analyst',
    status: 'Active',
    lastLogin: '2026-04-18T11:22:00Z',
    loginCount: 276,
    startDate: '2024-11-04',
    notes: '',
    createdAt: '2024-11-04T09:00:00Z',
    updatedAt: '2026-04-18T11:22:00Z'
  },
  {
    userId: 'usr-004',
    username: 'david.chen',
    fullName: 'David Chen',
    email: 'david.chen@hawkear.com',
    phone: '+1 (555) 404-5050',
    department: 'Compliance',
    location: 'San Francisco, CA',
    role: 'Viewer',
    status: 'Inactive',
    lastLogin: '2026-01-20T14:05:00Z',
    loginCount: 48,
    startDate: '2025-09-01',
    notes: 'Contract role, review access quarterly.',
    createdAt: '2025-09-01T09:00:00Z',
    updatedAt: '2026-01-20T14:05:00Z'
  },
  {
    userId: 'usr-005',
    username: 'ayesha.malik',
    fullName: 'Ayesha Malik',
    email: 'ayesha.malik@hawkear.com',
    phone: '',
    department: 'IT Security',
    location: 'Remote',
    role: 'Analyst',
    status: 'Pending',
    lastLogin: '',
    loginCount: 0,
    startDate: '2026-04-22',
    notes: 'Starting next week.',
    createdAt: '2026-04-15T09:00:00Z',
    updatedAt: '2026-04-15T09:00:00Z'
  }
];

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [form, setForm] = useState<UserFormState>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof UserFormState, string>>>({});

  const flash = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 3000);
  };

  const getRoleColor = (role: string): string => {
    switch (role) {
      case 'Admin':
        return 'bg-gradient-to-r from-red-500 to-pink-500 text-white';
      case 'Supervisor':
        return 'bg-gradient-to-r from-orange-500 to-amber-500 text-white';
      case 'Analyst':
        return 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white';
      case 'Viewer':
        return 'bg-gradient-to-r from-gray-500 to-slate-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'Active':
        return 'bg-gradient-to-r from-green-500 to-emerald-500 text-white';
      case 'Inactive':
        return 'bg-gradient-to-r from-gray-500 to-slate-500 text-white';
      case 'Pending':
        return 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white';
      case 'Suspended':
        return 'bg-gradient-to-r from-red-500 to-pink-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Active':
        return <CheckCircle className="w-4 h-4" />;
      case 'Inactive':
        return <XCircle className="w-4 h-4" />;
      case 'Pending':
        return <AlertCircle className="w-4 h-4" />;
      case 'Suspended':
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const userStats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((u) => u.status === 'Active').length,
      pending: users.filter((u) => u.status === 'Pending').length,
      admins: users.filter((u) => u.role === 'Admin').length
    }),
    [users]
  );

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((user) => {
      const matchesSearch =
        q === '' ||
        user.fullName.toLowerCase().includes(q) ||
        user.username.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        user.department.toLowerCase().includes(q);

      const matchesRole = selectedRole === 'all' || user.role === selectedRole;
      const matchesStatus = selectedStatus === 'all' || user.status === selectedStatus;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, selectedRole, selectedStatus]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setFormErrors({});
  };

  const handleFormChange = <K extends keyof UserFormState>(field: K, value: UserFormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validate = (mode: 'create' | 'edit'): boolean => {
    const errors: Partial<Record<keyof UserFormState, string>> = {};

    if (!form.fullName.trim()) errors.fullName = 'Full name is required';
    if (!form.email.trim()) errors.email = 'Email is required';
    else if (!isEmail(form.email)) errors.email = 'Enter a valid email (user@domain.com)';

    if (!form.username.trim()) errors.username = 'Username is required';

    const emailCollision = users.some(
      (u) =>
        u.email.toLowerCase() === form.email.toLowerCase() &&
        (mode === 'create' || u.userId !== selectedUser?.userId)
    );
    if (!errors.email && emailCollision) errors.email = 'This email already exists';

    const usernameCollision = users.some(
      (u) =>
        u.username.toLowerCase() === form.username.toLowerCase() &&
        (mode === 'create' || u.userId !== selectedUser?.userId)
    );
    if (!errors.username && usernameCollision) errors.username = 'This username already exists';

    if (mode === 'create' && !form.startDate) errors.startDate = 'Start date is required';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateUser = () => {
    if (!validate('create')) return;
    const now = new Date().toISOString();
    const newUser: User = {
      userId: `usr-${Date.now().toString(36)}`,
      username: form.username.trim(),
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      department: form.department.trim(),
      location: form.location.trim(),
      role: form.role,
      status: 'Pending',
      lastLogin: '',
      loginCount: 0,
      startDate: form.startDate,
      notes: form.notes.trim(),
      createdAt: now,
      updatedAt: now
    };
    setUsers((prev) => [newUser, ...prev]);
    setShowInviteModal(false);
    resetForm();
    flash('success', `Invitation sent to ${newUser.email}`);
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setForm({
      fullName: user.fullName,
      email: user.email,
      username: user.username,
      phone: user.phone,
      department: user.department,
      location: user.location,
      startDate: user.startDate,
      notes: user.notes,
      role: user.role,
      status: user.status
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  const handleSaveEdit = () => {
    if (!selectedUser || !validate('edit')) return;
    const now = new Date().toISOString();
    setUsers((prev) =>
      prev.map((u) =>
        u.userId === selectedUser.userId
          ? {
              ...u,
              fullName: form.fullName.trim(),
              email: form.email.trim(),
              username: form.username.trim(),
              phone: form.phone.trim(),
              department: form.department.trim(),
              location: form.location.trim(),
              startDate: form.startDate,
              notes: form.notes.trim(),
              role: form.role,
              status: form.status,
              updatedAt: now
            }
          : u
      )
    );
    setShowEditModal(false);
    setSelectedUser(null);
    resetForm();
    flash('success', 'User updated successfully');
  };

  const openDeleteModal = (user: User) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (!selectedUser) return;
    setUsers((prev) => prev.filter((u) => u.userId !== selectedUser.userId));
    const name = selectedUser.username;
    setShowDeleteModal(false);
    setSelectedUser(null);
    flash('success', `User ${name} deleted`);
  };

  const handleViewDetails = (user: User) => {
    setSelectedUser(user);
    setShowViewModal(true);
  };

  const handleResendInvitation = (user: User) => {
    const now = new Date().toISOString();
    setUsers((prev) =>
      prev.map((u) => (u.userId === user.userId ? { ...u, updatedAt: now } : u))
    );
    flash('success', `Invitation resent to ${user.email}`);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedRole('all');
    setSelectedStatus('all');
  };

  const handleExport = () => {
    if (filteredUsers.length === 0) {
      flash('error', 'No users to export');
      return;
    }
    const headers = [
      'userId',
      'username',
      'fullName',
      'email',
      'phone',
      'department',
      'location',
      'role',
      'status',
      'lastLogin',
      'loginCount',
      'startDate',
      'createdAt'
    ];
    const escape = (v: unknown) => {
      const s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = filteredUsers.map((u) =>
      [
        u.userId,
        u.username,
        u.fullName,
        u.email,
        u.phone,
        u.department,
        u.location,
        u.role,
        u.status,
        u.lastLogin,
        u.loginCount,
        u.startDate,
        u.createdAt
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `users_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(link);
    flash('success', `Exported ${filteredUsers.length} user(s)`);
  };

  const initials = (name: string) =>
    name
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const formatDate = (iso: string) => {
    if (!iso) return 'Never';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
  };

  const lastAdminLogin = useMemo(() => {
    const admins = users.filter((u) => u.role === 'Admin' && u.lastLogin);
    if (admins.length === 0) return 'No activity';
    const most = admins.reduce((a, b) => (a.lastLogin > b.lastLogin ? a : b));
    return formatDate(most.lastLogin);
  }, [users]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-[60] px-5 py-3 rounded-xl shadow-2xl border text-sm font-medium ${
            toast.kind === 'success'
              ? 'bg-green-500/20 border-green-500/40 text-green-200'
              : 'bg-red-500/20 border-red-500/40 text-red-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              User Management
            </h1>
            <p className="text-slate-400 text-lg">
              Manage administrators, analysts, and invitations in the Hawk-Ear control panel
            </p>
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <button
              onClick={() => {
                resetForm();
                setShowInviteModal(true);
              }}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-blue-500/25"
            >
              <UserPlus className="w-5 h-5" />
              Add New User
            </button>
            <button
              onClick={handleResetFilters}
              className="flex items-center gap-2 px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/30"
            >
              <RefreshCw className="w-5 h-5" />
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div className="text-blue-400 text-sm font-medium">{userStats.admins} admin(s)</div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{userStats.total}</h3>
          <p className="text-slate-400 font-medium">Total Users</p>
          <p className="text-xs text-slate-500 mt-1">Across all departments</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-white" />
            </div>
            <div className="text-green-400 text-sm font-medium">
              {userStats.total > 0 ? Math.round((userStats.active / userStats.total) * 100) : 0}% active
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{userStats.active}</h3>
          <p className="text-slate-400 font-medium">Active Users</p>
          <p className="text-xs text-slate-500 mt-1">Currently enabled</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div className="text-yellow-400 text-sm font-medium">
              {userStats.pending > 0 ? 'Action needed' : 'All clear'}
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{userStats.pending}</h3>
          <p className="text-slate-400 font-medium">Pending Invites</p>
          <p className="text-xs text-slate-500 mt-1">Awaiting response</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-white mb-1 break-words">{lastAdminLogin}</h3>
          <p className="text-slate-400 font-medium">Last Admin Login</p>
          <p className="text-xs text-slate-500 mt-1">Most recent admin activity</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
        {/* Filters & Search */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search users by name, email, username, or department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-4 flex-wrap">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
            >
              <option value="all">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Supervisor">Supervisor</option>
              <option value="Analyst">Analyst</option>
              <option value="Viewer">Viewer</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
            >
              <option value="all">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
            </select>

            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/50"
            >
              <Download className="w-5 h-5" />
              Export
            </button>
          </div>
        </div>

        {/* User Table */}
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-800/50 border-b border-slate-700/50">
                  <th className="text-left py-4 px-6 text-slate-300 font-semibold">User Details</th>
                  <th className="text-left py-4 px-6 text-slate-300 font-semibold">Department</th>
                  <th className="text-left py-4 px-6 text-slate-300 font-semibold">Role & Status</th>
                  <th className="text-left py-4 px-6 text-slate-300 font-semibold">Activity</th>
                  <th className="text-left py-4 px-6 text-slate-300 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user, index) => (
                  <tr
                    key={user.userId}
                    className={`border-b border-slate-700/30 hover:bg-slate-700/30 transition-all duration-200 ${
                      index % 2 === 0 ? 'bg-slate-800/20' : 'bg-slate-900/20'
                    }`}
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-semibold shadow-lg">
                          {initials(user.fullName || user.username)}
                        </div>
                        <div>
                          <div className="font-medium text-white text-lg">{user.fullName || user.username}</div>
                          <div className="text-sm text-slate-400">{user.email}</div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-1 flex-wrap">
                            <span>📍 {user.location || '—'}</span>
                            <span>•</span>
                            <span>📞 {user.phone || '—'}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div>
                        <div className="font-medium text-white">{user.department || '—'}</div>
                        <div className="text-sm text-slate-400">ID: {user.userId}</div>
                        <div className="text-xs text-slate-500 mt-1">
                          Since {new Date(user.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="space-y-2">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}
                        >
                          {user.role}
                        </span>
                        <div>
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(user.status)}`}
                          >
                            {getStatusIcon(user.status)}
                            <span className="ml-2">{user.status}</span>
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div>
                        <div className="font-medium text-white text-sm">Last Login</div>
                        <div className="text-sm text-slate-300">{formatDate(user.lastLogin)}</div>
                        <div className="text-xs text-slate-500 mt-1">{user.loginCount} total logins</div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => openEditModal(user)}
                          className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 hover:text-blue-300 rounded-lg transition-all duration-200"
                          title="Edit User"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleViewDetails(user)}
                          className="p-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 hover:text-green-300 rounded-lg transition-all duration-200"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {user.status === 'Pending' && (
                          <button
                            onClick={() => handleResendInvitation(user)}
                            className="p-2 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 hover:text-yellow-300 rounded-lg transition-all duration-200"
                            title="Resend Invitation"
                          >
                            <Mail className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => openDeleteModal(user)}
                          className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 rounded-lg transition-all duration-200"
                          title="Delete User"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredUsers.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <p className="text-slate-300 text-lg font-medium">No users found</p>
              <p className="text-slate-400">
                {users.length === 0
                  ? 'No users yet. Click "Add New User" to get started.'
                  : 'Try adjusting your search or filter criteria.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add New User Modal */}
      {showInviteModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={() => {
            setShowInviteModal(false);
            resetForm();
          }}
        >
          <div
            className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                  Add New User
                </h2>
                <p className="text-slate-400 text-sm mt-1">Create a new user and send an invitation</p>
              </div>
              <button
                onClick={() => {
                  setShowInviteModal(false);
                  resetForm();
                }}
                className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors text-slate-400 hover:text-white"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Full Name *</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => handleFormChange('fullName', e.target.value)}
                    className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      formErrors.fullName
                        ? 'border-red-500 focus:ring-red-500/50'
                        : 'border-slate-600/50 focus:ring-blue-500'
                    }`}
                    placeholder="Jane Doe"
                  />
                  {formErrors.fullName && <p className="text-red-400 text-xs mt-1">{formErrors.fullName}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Email Address *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => handleFormChange('email', e.target.value)}
                    className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      formErrors.email
                        ? 'border-red-500 focus:ring-red-500/50'
                        : 'border-slate-600/50 focus:ring-blue-500'
                    }`}
                    placeholder="user@hawkear.com"
                  />
                  {formErrors.email && <p className="text-red-400 text-xs mt-1">{formErrors.email}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Username *</label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => handleFormChange('username', e.target.value)}
                    className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      formErrors.username
                        ? 'border-red-500 focus:ring-red-500/50'
                        : 'border-slate-600/50 focus:ring-blue-500'
                    }`}
                    placeholder="jane.doe"
                  />
                  {formErrors.username && <p className="text-red-400 text-xs mt-1">{formErrors.username}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Role *</label>
                  <select
                    value={form.role}
                    onChange={(e) => handleFormChange('role', e.target.value as Role)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Viewer">Viewer (Least privilege)</option>
                    <option value="Analyst">Analyst</option>
                    <option value="Supervisor">Supervisor</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleFormChange('phone', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Department</label>
                  <select
                    value={form.department}
                    onChange={(e) => handleFormChange('department', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Department</option>
                    <option value="IT Security">IT Security</option>
                    <option value="Security Operations">Security Operations</option>
                    <option value="Operations">Operations</option>
                    <option value="Management">Management</option>
                    <option value="Compliance">Compliance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => handleFormChange('location', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="City, State or Remote"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Start Date *</label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => handleFormChange('startDate', e.target.value)}
                    className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white focus:outline-none focus:ring-2 transition-all ${
                      formErrors.startDate
                        ? 'border-red-500 focus:ring-red-500/50'
                        : 'border-slate-600/50 focus:ring-blue-500'
                    }`}
                  />
                  {formErrors.startDate && <p className="text-red-400 text-xs mt-1">{formErrors.startDate}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-2">Notes</label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => handleFormChange('notes', e.target.value)}
                    rows={3}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    placeholder="Optional notes about the user..."
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-6 border-t border-slate-700/50 bg-slate-800/50">
              <div className="text-sm text-slate-400">
                <span className="text-red-400">*</span> Required fields
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setShowInviteModal(false);
                    resetForm();
                  }}
                  className="px-6 py-3 text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateUser}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all duration-200 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-lg shadow-blue-500/25"
                >
                  <UserPlus className="w-5 h-5" />
                  Send Invitation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {showViewModal && selectedUser && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={() => {
            setShowViewModal(false);
            setSelectedUser(null);
          }}
        >
          <div
            className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl w-full max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                  User Details
                </h2>
                <p className="text-slate-400 text-sm mt-1">View detailed information about this user</p>
              </div>
              <button
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedUser(null);
                }}
                className="p-2 hover:bg-slate-700/50 rounded-xl transition-colors text-slate-400 hover:text-white"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-center space-x-4 mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-semibold text-xl shadow-lg">
                  {initials(selectedUser.fullName || selectedUser.username)}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">{selectedUser.fullName || selectedUser.username}</h3>
                  <p className="text-slate-400">{selectedUser.email}</p>
                  <p className="text-sm text-slate-500">
                    Joined {new Date(selectedUser.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Role</label>
                    <div
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getRoleColor(selectedUser.role)}`}
                    >
                      {selectedUser.role}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Status</label>
                    <div
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedUser.status)}`}
                    >
                      {selectedUser.status}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Username</label>
                    <p className="text-white">{selectedUser.username}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Phone</label>
                    <p className="text-white">{selectedUser.phone || '—'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Location</label>
                    <p className="text-white">{selectedUser.location || '—'}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">User ID</label>
                    <p className="text-white font-mono text-sm">{selectedUser.userId}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Department</label>
                    <p className="text-white">{selectedUser.department || '—'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Start Date</label>
                    <p className="text-white">{selectedUser.startDate || '—'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Last Login</label>
                    <p className="text-white">{formatDate(selectedUser.lastLogin)}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Total Logins</label>
                    <p className="text-white">{selectedUser.loginCount}</p>
                  </div>
                </div>
              </div>

              {selectedUser.notes && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Notes</label>
                  <p className="text-white bg-slate-700/30 rounded-lg p-3">{selectedUser.notes}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-slate-700/50">
              <button
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedUser(null);
                }}
                className="px-6 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl font-medium transition-all duration-200 border border-slate-600/30"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const u = selectedUser;
                  setShowViewModal(false);
                  if (u) openEditModal(u);
                }}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-blue-500/25"
              >
                Edit User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={() => {
            setShowEditModal(false);
            setSelectedUser(null);
            resetForm();
          }}
        >
          <div
            className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                  Edit User
                </h2>
                <p className="text-slate-400 text-sm mt-1">Update user information and permissions</p>
              </div>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedUser(null);
                  resetForm();
                }}
                className="p-2 hover:bg-slate-700/50 rounded-xl transition-colors text-slate-400 hover:text-white"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Full Name *</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => handleFormChange('fullName', e.target.value)}
                    className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white focus:outline-none focus:ring-2 ${
                      formErrors.fullName
                        ? 'border-red-500 focus:ring-red-500/50'
                        : 'border-slate-600/50 focus:ring-blue-500'
                    }`}
                  />
                  {formErrors.fullName && <p className="text-red-400 text-xs mt-1">{formErrors.fullName}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Username *</label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => handleFormChange('username', e.target.value)}
                    className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white focus:outline-none focus:ring-2 ${
                      formErrors.username
                        ? 'border-red-500 focus:ring-red-500/50'
                        : 'border-slate-600/50 focus:ring-blue-500'
                    }`}
                  />
                  {formErrors.username && <p className="text-red-400 text-xs mt-1">{formErrors.username}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-2">Email *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => handleFormChange('email', e.target.value)}
                    className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white focus:outline-none focus:ring-2 ${
                      formErrors.email
                        ? 'border-red-500 focus:ring-red-500/50'
                        : 'border-slate-600/50 focus:ring-blue-500'
                    }`}
                  />
                  {formErrors.email && <p className="text-red-400 text-xs mt-1">{formErrors.email}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Role</label>
                  <select
                    value={form.role}
                    onChange={(e) => handleFormChange('role', e.target.value as Role)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Viewer">Viewer</option>
                    <option value="Analyst">Analyst</option>
                    <option value="Supervisor">Supervisor</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => handleFormChange('status', e.target.value as Status)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Pending">Pending</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleFormChange('phone', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Department</label>
                  <select
                    value={form.department}
                    onChange={(e) => handleFormChange('department', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Department</option>
                    <option value="IT Security">IT Security</option>
                    <option value="Security Operations">Security Operations</option>
                    <option value="Operations">Operations</option>
                    <option value="Management">Management</option>
                    <option value="Compliance">Compliance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => handleFormChange('location', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-2">Notes</label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => handleFormChange('notes', e.target.value)}
                    rows={3}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-slate-700/50">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedUser(null);
                  resetForm();
                }}
                className="px-6 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl font-medium transition-all duration-200 border border-slate-600/30"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-blue-500/25"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedUser && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={() => {
            setShowDeleteModal(false);
            setSelectedUser(null);
          }}
        >
          <div
            className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 bg-red-500/20 rounded-full mx-auto mb-4">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white text-center mb-2">Delete User</h3>
              <p className="text-slate-400 text-center mb-6">
                Are you sure you want to delete{' '}
                <span className="text-white font-semibold">{selectedUser.username}</span>? This action cannot be undone.
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setSelectedUser(null);
                  }}
                  className="flex-1 px-4 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl font-medium transition-all duration-200 border border-slate-600/30"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-red-500/25"
                >
                  Delete User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
