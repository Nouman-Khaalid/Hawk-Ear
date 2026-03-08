import React, { useState, useMemo, useEffect } from 'react';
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
  AlertTriangle
} from 'lucide-react';

interface User {
  userId: string;
  username: string;
  email: string;
  fullName?: string;
  avatarUrl?: string;
  phone?: string;
  status: 'Active' | 'Inactive' | 'Suspended' | 'Locked';
  lastLogin?: string;
  roleId: string;
  userType: 'SystemAnalyst' | 'Viewer' | 'Admin' | 'SecurityOfficer' | 'SecurityAnalyst' | 'SecuritySupervisor';
  role: 'Admin' | 'Analyst' | 'Viewer';
  createdAt: string;
  updatedAt: string;
  roleEntity?: {
    roleId: string;
    roleName: string;
    description?: string;
  };
}

interface UserManagementProps {}

const UserManagement: React.FC<UserManagementProps> = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [isSendingInvitation, setIsSendingInvitation] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  // Add New User Form State
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    email: '',
    username: '',
    phone: '',
    department: '',
    startDate: '',
    notes: '',
    role: 'Viewer' // Default to least privilege role
  });
  
  const [formErrors, setFormErrors] = useState({
    fullName: '',
    email: '',
    username: '',
    role: '',
    startDate: ''
  });

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.error('No authentication token found');
        setIsLoading(false);
        return;
      }

      const response = await fetch('http://localhost:3002/api/direct/users-direct', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.users) {
          setUsers(data.users);
        } else {
          console.error('Failed to fetch users:', data.message);
          setUsers([]);
        }
      } else {
        console.error('Failed to fetch users:', response.statusText);
        setUsers([]);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Helper functions for styling
  const getRoleColor = (role: string): string => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'bg-gradient-to-r from-red-500 to-pink-500 text-white';
      case 'analyst': case 'security_analyst':
        return 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white';
      case 'security_supervisor': case 'supervisor':
        return 'bg-gradient-to-r from-orange-500 to-amber-500 text-white';
      case 'viewer':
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
      case 'Suspended':
        return 'bg-gradient-to-r from-red-500 to-pink-500 text-white';
      case 'Locked':
        return 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  // Statistics
  const userStats = {
    total: users.length,
    active: users.filter(u => u.status === 'Active').length,
    admins: users.filter(u => u.role?.toLowerCase() === 'admin').length,
    inactive: users.filter(u => u.status === 'Inactive').length
  };

  const handleViewUser = (user: User) => {
    setSelectedUser(user);
    setShowViewModal(true);
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setNewUserForm({
      fullName: user.fullName || '',
      email: user.email,
      username: user.username,
      phone: user.phone || '',
      department: user.userType || '',
      startDate: '',
      notes: '',
      role: user.role
    });
    setShowEditModal(true);
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch = !searchTerm || 
        (user.fullName || user.username).toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.userType && user.userType.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesRole = selectedRole === 'all' || user.role === selectedRole;
      const matchesStatus = selectedStatus === 'all' || user.status === selectedStatus;
      
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, selectedRole, selectedStatus]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Active':
        return <CheckCircle className="w-4 h-4" />;
      case 'Inactive':
        return <XCircle className="w-4 h-4" />;
      case 'Pending':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const handleRefresh = async () => {
    await fetchUsers();
  };

  const handleViewDetails = (user: User) => {
    setSelectedUser(user);
    setShowViewModal(true);
  };

  const handleResendInvitation = async (user: User) => {
    try {
      setIsLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      alert(`Invitation resent to ${user.email}`);
    } catch (error) {
      alert('Failed to resend invitation. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = (user: User) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const confirmDeleteUser = async () => {
    if (!selectedUser) return;
    
    try {
      setIsLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      alert(`User ${selectedUser.username} has been deleted`);
      setShowDeleteModal(false);
      setSelectedUser(null);
    } catch (error) {
      alert('Failed to delete user. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveEditUser = async () => {
    if (!selectedUser || !validateForm()) {
      return;
    }

    try {
      setIsLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      alert(`User ${selectedUser.username} has been updated`);
      setShowEditModal(false);
      setSelectedUser(null);
      resetForm();
    } catch (error) {
      alert('Failed to update user. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Form validation functions
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateStartDate = (date: string): boolean => {
    if (!date) return false;
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selectedDate >= today;
  };

  const isUsernameUnique = (username: string): boolean => {
    return !users.some(user => user.username.toLowerCase() === username.toLowerCase());
  };

  const isEmailUnique = (email: string): boolean => {
    return !users.some(user => user.email.toLowerCase() === email.toLowerCase());
  };

  const validateForm = (): boolean => {
    const errors = {
      fullName: '',
      email: '',
      username: '',
      role: '',
      startDate: ''
    };

    // Required field validation
    if (!newUserForm.fullName.trim()) {
      errors.fullName = 'Full name is required';
    }

    if (!newUserForm.email.trim()) {
      errors.email = 'Email address is required';
    } else if (!validateEmail(newUserForm.email)) {
      errors.email = 'Please enter a valid email address (user@domain.com)';
    } else if (!isEmailUnique(newUserForm.email)) {
      errors.email = 'This email address already exists in the system';
    }

    if (!newUserForm.username.trim()) {
      errors.username = 'Username is required';
    } else if (!isUsernameUnique(newUserForm.username)) {
      errors.username = 'This username already exists in the system';
    }

    if (!newUserForm.role) {
      errors.role = 'Role assignment is required';
    }

    if (!newUserForm.startDate) {
      errors.startDate = 'Start date is required';
    } else if (!validateStartDate(newUserForm.startDate)) {
      errors.startDate = 'Start date cannot be in the past';
    }

    setFormErrors(errors);
    return !Object.values(errors).some(error => error !== '');
  };

  const isFormValid = (): boolean => {
    return newUserForm.fullName.trim() !== '' &&
           newUserForm.email.trim() !== '' &&
           newUserForm.username.trim() !== '' &&
           newUserForm.role !== '' &&
           newUserForm.startDate !== '' &&
           validateEmail(newUserForm.email) &&
           validateStartDate(newUserForm.startDate) &&
           isEmailUnique(newUserForm.email) &&
           isUsernameUnique(newUserForm.username);
  };

  const resetForm = () => {
    setNewUserForm({
      fullName: '',
      email: '',
      username: '',
      phone: '',
      department: '',
      startDate: '',
      notes: '',
      role: 'Viewer'
    });
    setFormErrors({
      fullName: '',
      email: '',
      username: '',
      role: '',
      startDate: ''
    });
  };

  const handleFormChange = (field: string, value: string) => {
    setNewUserForm(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (formErrors[field as keyof typeof formErrors]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleSendInvitation = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSendingInvitation(true);
    
    try {
      // Simulate API call to create user and send invitation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // In a real implementation, this would make an API call
      console.log('Sending invitation to:', newUserForm);
      
      // Close modal and reset form
      setShowInviteModal(false);
      resetForm();
      
      // Show success message (in real app, you'd use a toast notification)
      alert(`Invitation sent successfully to ${newUserForm.email}!\nUser profile created with "Pending" status.`);
      
    } catch (error) {
      console.error('Failed to send invitation:', error);
      alert('Failed to send invitation. Please try again.');
    } finally {
      setIsSendingInvitation(false);
    }
  };

  const handleCloseModal = () => {
    setShowInviteModal(false);
    resetForm();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              User Management
            </h1>
            <p className="text-slate-400 text-lg">Manage administrators, analysts, and invitations in the Hawk-Ear control panel</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowInviteModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-blue-500/25"
            >
              <UserPlus className="w-5 h-5" />
              Add New User
            </button>
            <button 
              onClick={handleRefresh}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/30 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
              {isLoading ? 'Loading...' : 'Refresh'}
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
            <div className="text-blue-400 text-sm font-medium">
              +17% this month
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{users.length}</h3>
            <p className="text-slate-400 font-medium">Total Users</p>
            <p className="text-xs text-slate-500 mt-1">Across all departments</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-white" />
            </div>
            <div className="text-green-400 text-sm font-medium">
              {users.length > 0 ? Math.round((users.filter(u => u.status === 'Active').length / users.length) * 100) : 0}% active
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{users.filter(u => u.status === 'Active').length}</h3>
            <p className="text-slate-400 font-medium">Active Users</p>
            <p className="text-xs text-slate-500 mt-1">Online in last 24h</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div className="text-yellow-400 text-sm font-medium">
              {users.filter(u => u.status === 'Pending').length > 0 ? 'Action needed' : 'All clear'}
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{users.filter(u => u.status === 'Pending').length}</h3>
            <p className="text-slate-400 font-medium">Pending Invites</p>
            <p className="text-xs text-slate-500 mt-1">Awaiting response</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">Oct 12, 2025</h3>
            <p className="text-slate-400 font-medium">Last Admin Login</p>
            <p className="text-xs text-slate-500 mt-1">2 hours ago</p>
          </div>
        </div>
      </div>

      {/* Enhanced Main Content */}
      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
        
        {/* Enhanced Filters and Search */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div className="flex gap-4">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[120px]"
            >
              <option value="all">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Analyst">Analyst</option>
              <option value="Viewer">Viewer</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[120px]"
            >
              <option value="all">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Pending">Pending</option>
            </select>

            <button className="flex items-center gap-2 px-4 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/50">
              <Download className="w-5 h-5" />
              Export
            </button>
          </div>
        </div>

        {/* Enhanced User Table */}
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
                    key={user.id}
                    className={`border-b border-slate-700/30 hover:bg-slate-700/30 transition-all duration-200 ${
                      index % 2 === 0 ? 'bg-slate-800/20' : 'bg-slate-900/20'
                    }`}
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-semibold shadow-lg">
                          {user.username.split(' ').map(n => n[0]).join('')}
                        </div>
                        <div>
                          <div className="font-medium text-white text-lg">{user.username}</div>
                          <div className="text-sm text-slate-400">{user.email}</div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                            <span>📍 {user.location}</span>
                            <span>•</span>
                            <span>📞 {user.phone}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div>
                        <div className="font-medium text-white">{user.department}</div>
                        <div className="text-sm text-slate-400">ID: {user.id}</div>
                        <div className="text-xs text-slate-500 mt-1">
                          Member for {user.accountAge}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="space-y-2">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}>
                          {user.role}
                        </span>
                        <div>
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(user.status)}`}>
                            {getStatusIcon(user.status)}
                            <span className="ml-2">{user.status}</span>
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div>
                        <div className="font-medium text-white text-sm">Last Login</div>
                        <div className="text-sm text-slate-300">{user.lastLogin}</div>
                        <div className="text-xs text-slate-500 mt-1">
                          {user.loginCount} total logins
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => handleEditUser(user)}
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
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                        {user.status === 'Pending' && (
                          <button 
                            onClick={() => handleResendInvitation(user)}
                            className="p-2 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 hover:text-yellow-300 rounded-lg transition-all duration-200" 
                            title="Resend Invitation"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                        )}
                        <button 
                          onClick={() => handleDeleteUser(user)}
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
              <p className="text-slate-400">Try adjusting your search or filter criteria</p>
            </div>
          )}
        </div>
      </div>

      {/* Add New User Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                  Add New User
                </h2>
                <p className="text-slate-400 text-sm mt-1">Send an invitation to create a new user account</p>
              </div>
              <button
                onClick={handleCloseModal}
                className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors text-slate-400 hover:text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <form className="space-y-6">
                {/* Required Fields Section */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 bg-red-400 rounded-full"></span>
                    Required Information
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={newUserForm.fullName}
                        onChange={(e) => handleFormChange('fullName', e.target.value)}
                        className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${
                          formErrors.fullName
                            ? 'border-red-500 focus:ring-red-500/50'
                            : 'border-slate-600/50 focus:ring-blue-500 focus:border-transparent'
                        }`}
                        placeholder="Enter full name"
                      />
                      {formErrors.fullName && (
                        <p className="text-red-400 text-xs mt-1">{formErrors.fullName}</p>
                      )}
                    </div>

                    {/* Email Address */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={newUserForm.email}
                        onChange={(e) => handleFormChange('email', e.target.value)}
                        className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${
                          formErrors.email
                            ? 'border-red-500 focus:ring-red-500/50'
                            : 'border-slate-600/50 focus:ring-blue-500 focus:border-transparent'
                        }`}
                        placeholder="user@domain.com"
                      />
                      {formErrors.email && (
                        <p className="text-red-400 text-xs mt-1">{formErrors.email}</p>
                      )}
                    </div>

                    {/* Username */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Username *
                      </label>
                      <input
                        type="text"
                        value={newUserForm.username}
                        onChange={(e) => handleFormChange('username', e.target.value)}
                        className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${
                          formErrors.username
                            ? 'border-red-500 focus:ring-red-500/50'
                            : 'border-slate-600/50 focus:ring-blue-500 focus:border-transparent'
                        }`}
                        placeholder="Enter username"
                      />
                      {formErrors.username && (
                        <p className="text-red-400 text-xs mt-1">{formErrors.username}</p>
                      )}
                    </div>

                    {/* Role Assignment */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Assign Role *
                      </label>
                      <select
                        value={newUserForm.role}
                        onChange={(e) => handleFormChange('role', e.target.value)}
                        className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white focus:outline-none focus:ring-2 transition-all ${
                          formErrors.role
                            ? 'border-red-500 focus:ring-red-500/50'
                            : 'border-slate-600/50 focus:ring-blue-500 focus:border-transparent'
                        }`}
                      >
                        <option value="Viewer">Viewer (Default - Least Privilege)</option>
                        <option value="Analyst">Analyst</option>
                        <option value="Admin">Admin</option>
                      </select>
                      {formErrors.role && (
                        <p className="text-red-400 text-xs mt-1">{formErrors.role}</p>
                      )}
                    </div>

                    {/* Start Date */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Start Date *
                      </label>
                      <input
                        type="date"
                        value={newUserForm.startDate}
                        onChange={(e) => handleFormChange('startDate', e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className={`w-full md:w-1/2 px-4 py-3 bg-slate-700/50 border rounded-xl text-white focus:outline-none focus:ring-2 transition-all ${
                          formErrors.startDate
                            ? 'border-red-500 focus:ring-red-500/50'
                            : 'border-slate-600/50 focus:ring-blue-500 focus:border-transparent'
                        }`}
                      />
                      {formErrors.startDate && (
                        <p className="text-red-400 text-xs mt-1">{formErrors.startDate}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Optional Fields Section */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                    Additional Information
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Phone */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={newUserForm.phone}
                        onChange={(e) => handleFormChange('phone', e.target.value)}
                        className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        placeholder="+1 (555) 123-4567"
                      />
                    </div>

                    {/* Department */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Department
                      </label>
                      <select
                        value={newUserForm.department}
                        onChange={(e) => handleFormChange('department', e.target.value)}
                        className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      >
                        <option value="">Select Department</option>
                        <option value="IT Security">IT Security</option>
                        <option value="Security Operations">Security Operations</option>
                        <option value="Operations">Operations</option>
                        <option value="Management">Management</option>
                        <option value="Compliance">Compliance</option>
                      </select>
                    </div>

                    {/* Notes */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Notes
                      </label>
                      <textarea
                        value={newUserForm.notes}
                        onChange={(e) => handleFormChange('notes', e.target.value)}
                        rows={3}
                        className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                        placeholder="Optional notes about the user..."
                      />
                    </div>
                  </div>
                </div>
              </form>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between p-6 border-t border-slate-700/50 bg-slate-800/50">
              <div className="text-sm text-slate-400">
                <span className="text-red-400">*</span> Required fields
              </div>
              
              <div className="flex items-center gap-3">
                <button
                  onClick={handleCloseModal}
                  className="px-6 py-3 text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200 font-medium"
                >
                  Cancel
                </button>
                
                <button
                  onClick={handleSendInvitation}
                  disabled={!isFormValid() || isSendingInvitation}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
                    isFormValid() && !isSendingInvitation
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-lg shadow-blue-500/25'
                      : 'bg-slate-700/50 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isSendingInvitation ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-5 h-5" />
                      Send Invitation
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {showViewModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl w-full max-w-2xl">
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                  User Details
                </h2>
                <p className="text-slate-400 text-sm mt-1">View detailed information about this user</p>
              </div>
              <button
                onClick={() => {setShowViewModal(false); setSelectedUser(null);}}
                className="p-2 hover:bg-slate-700/50 rounded-xl transition-colors text-slate-400 hover:text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="flex items-center space-x-4 mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-semibold text-xl shadow-lg">
                  {selectedUser.username.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">{selectedUser.username}</h3>
                  <p className="text-slate-400">{selectedUser.email}</p>
                  <p className="text-sm text-slate-500">Joined {selectedUser.joinDate}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Role</label>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getRoleColor(selectedUser.role)}`}>
                      {selectedUser.role}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Status</label>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedUser.status)}`}>
                      {selectedUser.status}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Last Login</label>
                    <p className="text-white">{selectedUser.lastLogin}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">User ID</label>
                    <p className="text-white">{selectedUser.id}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Join Date</label>
                    <p className="text-white">{selectedUser.joinDate}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Account Age</label>
                    <p className="text-white">{users.find(u => u.user_id === selectedUser.user_id)?.created_at ? new Date(users.find(u => u.user_id === selectedUser.user_id)?.created_at || '').toLocaleDateString() : 'N/A'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-slate-700/50">
              <button
                onClick={() => {setShowViewModal(false); setSelectedUser(null);}}
                className="px-6 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl font-medium transition-all duration-200 border border-slate-600/30"
              >
                Close
              </button>
              <button
                onClick={() => {setShowViewModal(false); handleEditUser(selectedUser);}}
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
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                  Edit User
                </h2>
                <p className="text-slate-400 text-sm mt-1">Update user information and permissions</p>
              </div>
              <button
                onClick={() => {setShowEditModal(false); setSelectedUser(null); resetForm();}}
                className="p-2 hover:bg-slate-700/50 rounded-xl transition-colors text-slate-400 hover:text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Full Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={newUserForm.fullName}
                    onChange={(e) => handleFormChange('fullName', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="John Doe"
                  />
                  {formErrors.fullName && <p className="text-red-400 text-sm mt-1">{formErrors.fullName}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Role <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) => handleFormChange('role', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  >
                    <option value="Viewer">Viewer</option>
                    <option value="Analyst">Analyst</option>
                    <option value="Admin">Admin</option>
                  </select>
                  {formErrors.role && <p className="text-red-400 text-sm mt-1">{formErrors.role}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Email Address <span className="text-red-400">*</span>
                </label>
                <input
                  type="email"
                  value={newUserForm.email}
                  onChange={(e) => handleFormChange('email', e.target.value)}
                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="john@company.com"
                />
                {formErrors.email && <p className="text-red-400 text-sm mt-1">{formErrors.email}</p>}
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-slate-700/50">
              <button
                onClick={() => {setShowEditModal(false); setSelectedUser(null); resetForm();}}
                className="px-6 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl font-medium transition-all duration-200 border border-slate-600/30"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEditUser}
                disabled={isLoading}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-blue-500/25 disabled:opacity-50"
              >
                {isLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 bg-red-500/20 rounded-full mx-auto mb-4">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white text-center mb-2">Delete User</h3>
              <p className="text-slate-400 text-center mb-6">
                Are you sure you want to delete <span className="text-white font-semibold">{selectedUser.username}</span>? 
                This action cannot be undone.
              </p>
              
              <div className="flex gap-3">
                <button
                  onClick={() => {setShowDeleteModal(false); setSelectedUser(null);}}
                  className="flex-1 px-4 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl font-medium transition-all duration-200 border border-slate-600/30"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteUser}
                  disabled={isLoading}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-red-500/25 disabled:opacity-50"
                >
                  {isLoading ? 'Deleting...' : 'Delete User'}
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