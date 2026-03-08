import React, { useState } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Users,
  Clock,
  CheckCircle,
  ChevronDown,
  Shield,
  UserCheck,
  Activity,
  Search
} from 'lucide-react';
import { useRole } from '../hooks/useRole';
import { useAuth } from '../context/AuthContext';

// ─── Mock data (will connect to backend later) ──────────────────────────────

interface Alert {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'acknowledged' | 'in_progress' | 'resolved';
  assignedTo: string | null;
  createdAt: string;
  source: string;
}

interface TeamMember {
  id: string;
  name: string;
  role: string;
  alertsHandled: number;
  avgResponseMin: number;
  status: 'online' | 'offline' | 'busy';
}

const MOCK_ALERTS: Alert[] = [
  { id: 'ALR-001', title: 'Unauthorized access attempt — Zone B', severity: 'critical', status: 'open', assignedTo: null, createdAt: '2026-03-08T09:12:00Z', source: 'Audio Sensor' },
  { id: 'ALR-002', title: 'Keyword detected: "breach" on Stream #4', severity: 'high', status: 'acknowledged', assignedTo: 'Officer Reyes', createdAt: '2026-03-08T08:45:00Z', source: 'Keyword Engine' },
  { id: 'ALR-003', title: 'Suspicious behaviour near perimeter fence', severity: 'high', status: 'in_progress', assignedTo: 'Officer Khan', createdAt: '2026-03-08T07:30:00Z', source: 'Audio Sensor' },
  { id: 'ALR-004', title: 'Elevated noise level — Sector 7', severity: 'medium', status: 'open', assignedTo: null, createdAt: '2026-03-08T06:55:00Z', source: 'Audio Sensor' },
  { id: 'ALR-005', title: 'Repeated keyword "help" on Stream #2', severity: 'medium', status: 'resolved', assignedTo: 'Officer Patel', createdAt: '2026-03-07T22:10:00Z', source: 'Keyword Engine' },
];

const MOCK_TEAM: TeamMember[] = [
  { id: 'U-01', name: 'Officer Reyes', role: 'Field Officer', alertsHandled: 14, avgResponseMin: 4.2, status: 'online' },
  { id: 'U-02', name: 'Officer Khan', role: 'Field Officer', alertsHandled: 11, avgResponseMin: 5.8, status: 'busy' },
  { id: 'U-03', name: 'Officer Patel', role: 'Senior Analyst', alertsHandled: 19, avgResponseMin: 3.1, status: 'online' },
  { id: 'U-04', name: 'Officer Lim', role: 'Field Officer', alertsHandled: 7, avgResponseMin: 6.5, status: 'offline' },
];

const OFFICERS = ['Officer Reyes', 'Officer Khan', 'Officer Patel', 'Officer Lim'];

// ─── Component ───────────────────────────────────────────────────────────────

const SupervisorDashboard: React.FC = () => {
  const { user } = useAuth();
  const { can } = useRole();

  const [alerts, setAlerts] = useState<Alert[]>(MOCK_ALERTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [assignDropdownOpen, setAssignDropdownOpen] = useState<string | null>(null);

  // ── Derived stats ──
  const openAlerts = alerts.filter(a => a.status === 'open').length;
  const unresolvedIncidents = alerts.filter(a => a.status !== 'resolved').length;
  const activeMembers = MOCK_TEAM.filter(m => m.status !== 'offline').length;
  const avgResponse = (MOCK_TEAM.reduce((sum, m) => sum + m.avgResponseMin, 0) / MOCK_TEAM.length).toFixed(1);

  // ── Filters ──
  const filteredAlerts = alerts.filter(a => {
    const matchesSearch = a.title.toLowerCase().includes(searchTerm.toLowerCase()) || a.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // ── Handlers ──
  const handleAssign = (alertId: string, officer: string) => {
    setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, assignedTo: officer, status: 'acknowledged' as const } : a));
    setAssignDropdownOpen(null);
  };

  const handleValidateResolution = (alertId: string) => {
    setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, status: 'resolved' as const } : a));
  };

  // ── Helpers ──
  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'high': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'medium': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'low': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open': return 'bg-red-500/20 text-red-400';
      case 'acknowledged': return 'bg-yellow-500/20 text-yellow-400';
      case 'in_progress': return 'bg-blue-500/20 text-blue-400';
      case 'resolved': return 'bg-green-500/20 text-green-400';
      default: return 'bg-slate-500/20 text-slate-400';
    }
  };

  const getMemberStatusDot = (status: string) => {
    switch (status) {
      case 'online': return 'bg-green-500';
      case 'busy': return 'bg-yellow-500';
      case 'offline': return 'bg-slate-500';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Supervisor Dashboard
            </h1>
            <p className="text-slate-400 text-lg">
              Welcome back, {user?.fullName || user?.username} — Alert Assignment & Team Oversight
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/30 rounded-xl">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-green-400 text-sm font-medium">Systems Online</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
            <span className="text-red-400 text-sm font-medium">Needs action</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{openAlerts}</h3>
          <p className="text-slate-400 font-medium">Open Alerts</p>
          <p className="text-xs text-slate-500 mt-1">Awaiting assignment</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <span className="text-orange-400 text-sm font-medium">In pipeline</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{unresolvedIncidents}</h3>
          <p className="text-slate-400 font-medium">Unresolved Incidents</p>
          <p className="text-xs text-slate-500 mt-1">Open + in-progress</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <span className="text-blue-400 text-sm font-medium">On duty</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{activeMembers}</h3>
          <p className="text-slate-400 font-medium">Team Members Active</p>
          <p className="text-xs text-slate-500 mt-1">of {MOCK_TEAM.length} total</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <span className="text-green-400 text-sm font-medium">Team avg</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{avgResponse}m</h3>
          <p className="text-slate-400 font-medium">Avg Response Time</p>
          <p className="text-xs text-slate-500 mt-1">Last 24 hours</p>
        </div>
      </div>

      {/* ── Main Content: two-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Alert List (2/3 width) ── */}
        <div className="lg:col-span-2 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
              Active Alerts
            </h2>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search alerts..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-56 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="acknowledged">Acknowledged</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>

          {/* Alert rows */}
          <div className="space-y-4">
            {filteredAlerts.length === 0 ? (
              <div className="text-center py-12">
                <AlertTriangle className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-300 mb-2">No alerts found</h3>
                <p className="text-slate-500">Adjust your filters or check back later</p>
              </div>
            ) : (
              filteredAlerts.map(alert => (
                <div
                  key={alert.id}
                  className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-5 hover:bg-slate-700/50 transition-all duration-200"
                >
                  <div className="flex items-start justify-between gap-4">
                    {/* Left: info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-sm text-slate-500 font-mono">{alert.id}</span>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getSeverityBadge(alert.severity)}`}>
                          {alert.severity.toUpperCase()}
                        </span>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(alert.status)}`}>
                          {alert.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-white mb-1 truncate">{alert.title}</h3>
                      <div className="flex items-center gap-4 text-sm text-slate-400">
                        <span>Source: {alert.source}</span>
                        <span>{new Date(alert.createdAt).toLocaleString()}</span>
                        {alert.assignedTo && (
                          <span className="text-blue-400">Assigned: {alert.assignedTo}</span>
                        )}
                      </div>
                    </div>

                    {/* Right: actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Assign dropdown */}
                      {can('canAssignAlert') && alert.status === 'open' && (
                        <div className="relative">
                          <button
                            onClick={() => setAssignDropdownOpen(assignDropdownOpen === alert.id ? null : alert.id)}
                            className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-blue-300 rounded-xl transition-all duration-200 border border-blue-500/30 text-sm font-medium"
                          >
                            <UserCheck className="w-4 h-4" />
                            Assign
                            <ChevronDown className="w-3 h-3" />
                          </button>
                          {assignDropdownOpen === alert.id && (
                            <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-600/50 rounded-xl shadow-xl z-10 overflow-hidden">
                              {OFFICERS.map(officer => (
                                <button
                                  key={officer}
                                  onClick={() => handleAssign(alert.id, officer)}
                                  className="w-full text-left px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors"
                                >
                                  {officer}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Validate resolution */}
                      {can('canValidateIncident') && alert.status === 'in_progress' && (
                        <button
                          onClick={() => handleValidateResolution(alert.id)}
                          className="flex items-center gap-2 px-3 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 hover:text-green-300 rounded-xl transition-all duration-200 border border-green-500/30 text-sm font-medium"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Validate
                        </button>
                      )}

                      {/* Resolved indicator */}
                      {alert.status === 'resolved' && (
                        <span className="flex items-center gap-2 px-3 py-2 text-green-400 text-sm">
                          <CheckCircle className="w-4 h-4" />
                          Resolved
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── Team Performance (1/3 width) ── */}
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
            <Shield className="w-5 h-5 text-blue-400" />
            Team Performance
          </h2>

          <div className="space-y-4">
            {MOCK_TEAM.map(member => (
              <div
                key={member.id}
                className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-4 hover:bg-slate-700/50 transition-all duration-200"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-slate-700 to-slate-800 rounded-xl flex items-center justify-center border border-slate-600">
                    <span className="text-white font-semibold text-sm">{member.name.split(' ')[1][0]}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{member.name}</p>
                    <p className="text-xs text-slate-400">{member.role}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${getMemberStatusDot(member.status)}`} />
                    <span className="text-xs text-slate-400 capitalize">{member.status}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-800/50 rounded-lg p-2.5 text-center">
                    <p className="text-lg font-bold text-white">{member.alertsHandled}</p>
                    <p className="text-xs text-slate-400">Alerts</p>
                  </div>
                  <div className="bg-slate-800/50 rounded-lg p-2.5 text-center">
                    <p className="text-lg font-bold text-white">{member.avgResponseMin}m</p>
                    <p className="text-xs text-slate-400">Avg Response</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Team summary */}
          <div className="mt-6 pt-4 border-t border-slate-700/50">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-white">
                  {MOCK_TEAM.reduce((sum, m) => sum + m.alertsHandled, 0)}
                </p>
                <p className="text-xs text-slate-400 mt-1">Total Handled</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{avgResponse}m</p>
                <p className="text-xs text-slate-400 mt-1">Team Avg</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupervisorDashboard;
