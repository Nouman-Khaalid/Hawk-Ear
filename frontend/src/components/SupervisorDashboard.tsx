import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Users,
  Clock,
  CheckCircle,
  ChevronDown,
  Shield,
  UserCheck,
  Search,
  Eye,
  Download,
  X,
  PlayCircle,
  RefreshCw
} from 'lucide-react';
import { useRole } from '../hooks/useRole';
import { useAuth } from '../context/AuthContext';

interface Alert {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'acknowledged' | 'in_progress' | 'resolved';
  assignedTo: string | null;
  createdAt: string;
  source: string;
  description?: string;
  location?: string;
  history: { ts: string; event: string; actor: string }[];
}

interface TeamMember {
  id: string;
  name: string;
  role: string;
  alertsHandled: number;
  avgResponseMin: number;
  status: 'online' | 'offline' | 'busy';
}

const INITIAL_ALERTS: Alert[] = [
  {
    id: 'ALR-001',
    title: 'Unauthorized access attempt — Zone B',
    severity: 'critical',
    status: 'open',
    assignedTo: null,
    createdAt: '2026-03-08T09:12:00Z',
    source: 'Audio Sensor',
    location: 'Zone B · Door 3',
    description: 'Repeated badge failures followed by forced door sensor trigger at 09:11.',
    history: [{ ts: '2026-03-08T09:12:00Z', event: 'Alert created', actor: 'System' }]
  },
  {
    id: 'ALR-002',
    title: 'Keyword detected: "breach" on Stream #4',
    severity: 'high',
    status: 'acknowledged',
    assignedTo: 'Officer Reyes',
    createdAt: '2026-03-08T08:45:00Z',
    source: 'Keyword Engine',
    location: 'Stream #4 · Building East',
    description: 'Keyword "breach" detected with 91% confidence by keyword engine.',
    history: [
      { ts: '2026-03-08T08:45:00Z', event: 'Alert created', actor: 'System' },
      { ts: '2026-03-08T08:47:00Z', event: 'Assigned to Officer Reyes', actor: 'Supervisor' }
    ]
  },
  {
    id: 'ALR-003',
    title: 'Suspicious behaviour near perimeter fence',
    severity: 'high',
    status: 'in_progress',
    assignedTo: 'Officer Khan',
    createdAt: '2026-03-08T07:30:00Z',
    source: 'Audio Sensor',
    location: 'Perimeter · North',
    description: 'Unusual movement pattern detected at the fence line for >2 minutes.',
    history: [
      { ts: '2026-03-08T07:30:00Z', event: 'Alert created', actor: 'System' },
      { ts: '2026-03-08T07:33:00Z', event: 'Assigned to Officer Khan', actor: 'Supervisor' },
      { ts: '2026-03-08T07:41:00Z', event: 'Marked in progress', actor: 'Officer Khan' }
    ]
  },
  {
    id: 'ALR-004',
    title: 'Elevated noise level — Sector 7',
    severity: 'medium',
    status: 'open',
    assignedTo: null,
    createdAt: '2026-03-08T06:55:00Z',
    source: 'Audio Sensor',
    location: 'Sector 7',
    description: 'Sustained noise above 85dB threshold for 40s.',
    history: [{ ts: '2026-03-08T06:55:00Z', event: 'Alert created', actor: 'System' }]
  },
  {
    id: 'ALR-005',
    title: 'Repeated keyword "help" on Stream #2',
    severity: 'medium',
    status: 'resolved',
    assignedTo: 'Officer Patel',
    createdAt: '2026-03-07T22:10:00Z',
    source: 'Keyword Engine',
    location: 'Stream #2 · Lobby',
    description: 'False positive — verified as customer service interaction.',
    history: [
      { ts: '2026-03-07T22:10:00Z', event: 'Alert created', actor: 'System' },
      { ts: '2026-03-07T22:14:00Z', event: 'Assigned to Officer Patel', actor: 'Supervisor' },
      { ts: '2026-03-07T22:25:00Z', event: 'Resolved (false positive)', actor: 'Officer Patel' }
    ]
  }
];

const INITIAL_TEAM: TeamMember[] = [
  { id: 'U-01', name: 'Officer Reyes', role: 'Field Officer', alertsHandled: 14, avgResponseMin: 4.2, status: 'online' },
  { id: 'U-02', name: 'Officer Khan', role: 'Field Officer', alertsHandled: 11, avgResponseMin: 5.8, status: 'busy' },
  { id: 'U-03', name: 'Officer Patel', role: 'Senior Analyst', alertsHandled: 19, avgResponseMin: 3.1, status: 'online' },
  { id: 'U-04', name: 'Officer Lim', role: 'Field Officer', alertsHandled: 7, avgResponseMin: 6.5, status: 'offline' }
];

const STATUS_CYCLE: TeamMember['status'][] = ['online', 'busy', 'offline'];

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[parts.length - 1].charAt(0) + parts[0].charAt(0)).toUpperCase();
};

const formatDateSafe = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString();
};

const escapeCSV = (v: unknown): string => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const downloadBlob = (content: string, mime: string, filename: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  URL.revokeObjectURL(url);
  document.body.removeChild(a);
};

const SupervisorDashboard: React.FC = () => {
  const { user } = useAuth();
  const { can } = useRole();

  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS);
  const [team, setTeam] = useState<TeamMember[]>(INITIAL_TEAM);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [assignDropdownOpen, setAssignDropdownOpen] = useState<string | null>(null);
  const [viewingAlert, setViewingAlert] = useState<Alert | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null);

  const assignRef = useRef<HTMLDivElement | null>(null);
  const actorName = user?.fullName || user?.username || 'Supervisor';

  const officers = useMemo(() => team.map((t) => t.name), [team]);

  const flash = (kind: 'success' | 'error' | 'info', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 2600);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!assignDropdownOpen) return;
    const onClick = (e: MouseEvent) => {
      if (assignRef.current && !assignRef.current.contains(e.target as Node)) {
        setAssignDropdownOpen(null);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [assignDropdownOpen]);

  // Close modal on Escape
  useEffect(() => {
    if (!viewingAlert) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewingAlert(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [viewingAlert]);

  // Stats
  const openAlerts = alerts.filter((a) => a.status === 'open').length;
  const unresolvedIncidents = alerts.filter((a) => a.status !== 'resolved').length;
  const activeMembers = team.filter((m) => m.status !== 'offline').length;
  const avgResponse =
    team.length > 0
      ? (team.reduce((sum, m) => sum + m.avgResponseMin, 0) / team.length).toFixed(1)
      : '0.0';
  const totalHandled = team.reduce((sum, m) => sum + m.alertsHandled, 0);

  // Filtered alerts
  const filteredAlerts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return alerts.filter((a) => {
      const matchesSearch =
        q === '' ||
        a.title.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q) ||
        (a.location || '').toLowerCase().includes(q) ||
        (a.assignedTo || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchesSeverity = severityFilter === 'all' || a.severity === severityFilter;
      return matchesSearch && matchesStatus && matchesSeverity;
    });
  }, [alerts, searchTerm, statusFilter, severityFilter]);

  // Handlers
  const updateAlert = (id: string, updater: (a: Alert) => Alert) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? updater(a) : a)));
    if (viewingAlert?.id === id) {
      setViewingAlert((prev) => (prev ? updater(prev) : prev));
    }
  };

  const appendHistory = (alert: Alert, event: string, actor: string): Alert => ({
    ...alert,
    history: [...alert.history, { ts: new Date().toISOString(), event, actor }]
  });

  const handleAssign = (alertId: string, officer: string) => {
    updateAlert(alertId, (a) => {
      const isReassign = a.assignedTo && a.assignedTo !== officer;
      const nextStatus = a.status === 'open' ? 'acknowledged' : a.status;
      return appendHistory(
        { ...a, assignedTo: officer, status: nextStatus },
        isReassign ? `Reassigned from ${a.assignedTo} to ${officer}` : `Assigned to ${officer}`,
        actorName
      );
    });
    setAssignDropdownOpen(null);
    flash('success', `Assigned to ${officer}`);
  };

  const handleStartProgress = (alertId: string) => {
    updateAlert(alertId, (a) =>
      appendHistory({ ...a, status: 'in_progress' }, 'Marked in progress', actorName)
    );
    flash('info', 'Alert moved to in progress');
  };

  const handleValidateResolution = (alertId: string) => {
    updateAlert(alertId, (a) =>
      appendHistory({ ...a, status: 'resolved' }, 'Resolution validated', actorName)
    );
    flash('success', 'Resolution validated');
  };

  const handleReopen = (alertId: string) => {
    updateAlert(alertId, (a) =>
      appendHistory({ ...a, status: 'acknowledged' }, 'Reopened', actorName)
    );
    flash('info', 'Alert reopened');
  };

  const cycleMemberStatus = (memberId: string) => {
    setTeam((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        const idx = STATUS_CYCLE.indexOf(m.status);
        const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
        return { ...m, status: next };
      })
    );
    const m = team.find((x) => x.id === memberId);
    if (m) {
      const idx = STATUS_CYCLE.indexOf(m.status);
      const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
      flash('info', `${m.name} → ${next}`);
    }
  };

  const setMemberStatus = (memberId: string, status: TeamMember['status']) => {
    setTeam((prev) => prev.map((m) => (m.id === memberId ? { ...m, status } : m)));
    const m = team.find((x) => x.id === memberId);
    if (m) flash('info', `${m.name} → ${status}`);
  };

  const exportAlertsCsv = () => {
    if (filteredAlerts.length === 0) {
      flash('error', 'No alerts to export');
      return;
    }
    const headers = ['id', 'title', 'severity', 'status', 'assignedTo', 'source', 'location', 'createdAt'];
    const rows = filteredAlerts.map((a) =>
      [
        a.id,
        a.title,
        a.severity,
        a.status,
        a.assignedTo ?? '',
        a.source,
        a.location ?? '',
        a.createdAt
      ]
        .map(escapeCSV)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const ts = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    downloadBlob(csv, 'text/csv;charset=utf-8;', `alerts_${ts}.csv`);
    flash('success', `Exported ${filteredAlerts.length} alerts`);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setSeverityFilter('all');
    flash('info', 'Filters cleared');
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'high':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'medium':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'low':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-red-500/20 text-red-400';
      case 'acknowledged':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'in_progress':
        return 'bg-blue-500/20 text-blue-400';
      case 'resolved':
        return 'bg-green-500/20 text-green-400';
      default:
        return 'bg-slate-500/20 text-slate-400';
    }
  };

  const getMemberStatusDot = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-green-500';
      case 'busy':
        return 'bg-yellow-500';
      case 'offline':
        return 'bg-slate-500';
      default:
        return 'bg-slate-500';
    }
  };

  const hasActiveFilters = searchTerm !== '' || statusFilter !== 'all' || severityFilter !== 'all';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {toast && (
        <div
          className={`fixed top-6 right-6 z-[80] px-5 py-3 rounded-xl shadow-2xl border text-sm font-medium ${
            toast.kind === 'success'
              ? 'bg-green-500/20 border-green-500/40 text-green-200'
              : toast.kind === 'error'
              ? 'bg-red-500/20 border-red-500/40 text-red-200'
              : 'bg-blue-500/20 border-blue-500/40 text-blue-200'
          }`}
          role="status"
        >
          {toast.text}
        </div>
      )}

      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Supervisor Dashboard
            </h1>
            <p className="text-slate-400 text-lg">
              Welcome back, {actorName} — Alert Assignment &amp; Team Oversight
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={exportAlertsCsv}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-xl text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV ({filteredAlerts.length})
            </button>
            <div className="flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/30 rounded-xl">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-green-400 text-sm font-medium">Systems Online</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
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
          <p className="text-xs text-slate-500 mt-1">of {team.length} total</p>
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

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alert List (2/3) */}
        <div className="lg:col-span-2 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
              Active Alerts
              <span className="text-sm font-normal text-slate-400">
                ({filteredAlerts.length}/{alerts.length})
              </span>
            </h2>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search title, source, ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-64 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="acknowledged">Acknowledged</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Severity</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="px-3 py-2 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl text-sm border border-slate-600/30 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {filteredAlerts.length === 0 ? (
              <div className="text-center py-12">
                <AlertTriangle className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-300 mb-2">No alerts found</h3>
                <p className="text-slate-500">Adjust your filters or check back later</p>
              </div>
            ) : (
              filteredAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-5 hover:bg-slate-700/50 transition-all duration-200"
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <span className="text-sm text-slate-500 font-mono">{alert.id}</span>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getSeverityBadge(
                            alert.severity
                          )}`}
                        >
                          {alert.severity.toUpperCase()}
                        </span>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(
                            alert.status
                          )}`}
                        >
                          {alert.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-white mb-1 truncate">{alert.title}</h3>
                      <div className="flex items-center gap-4 text-sm text-slate-400 flex-wrap">
                        <span>Source: {alert.source}</span>
                        <span>{formatDateSafe(alert.createdAt)}</span>
                        {alert.assignedTo && <span className="text-blue-400">Assigned: {alert.assignedTo}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        onClick={() => setViewingAlert(alert)}
                        className="flex items-center gap-2 px-3 py-2 bg-slate-600/30 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl transition-all border border-slate-500/30 text-sm font-medium"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>

                      {can('canAssignAlert') && alert.status !== 'resolved' && (
                        <div className="relative" ref={assignDropdownOpen === alert.id ? assignRef : undefined}>
                          <button
                            onClick={() =>
                              setAssignDropdownOpen(assignDropdownOpen === alert.id ? null : alert.id)
                            }
                            className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-blue-300 rounded-xl transition-all border border-blue-500/30 text-sm font-medium"
                          >
                            <UserCheck className="w-4 h-4" />
                            {alert.assignedTo ? 'Reassign' : 'Assign'}
                            <ChevronDown className="w-3 h-3" />
                          </button>
                          {assignDropdownOpen === alert.id && (
                            <div className="absolute right-0 top-full mt-2 w-52 bg-slate-800 border border-slate-600/50 rounded-xl shadow-xl z-20 overflow-hidden">
                              {officers.map((officer) => {
                                const member = team.find((t) => t.name === officer);
                                const isCurrent = alert.assignedTo === officer;
                                return (
                                  <button
                                    key={officer}
                                    onClick={() => handleAssign(alert.id, officer)}
                                    disabled={isCurrent}
                                    className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between transition-colors ${
                                      isCurrent
                                        ? 'text-slate-500 bg-slate-700/30 cursor-not-allowed'
                                        : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2">
                                      {member && (
                                        <span className={`w-2 h-2 rounded-full ${getMemberStatusDot(member.status)}`} />
                                      )}
                                      {officer}
                                    </span>
                                    {isCurrent && <span className="text-xs text-slate-500">Current</span>}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {can('canAssignAlert') && alert.status === 'acknowledged' && (
                        <button
                          onClick={() => handleStartProgress(alert.id)}
                          className="flex items-center gap-2 px-3 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 hover:text-indigo-200 rounded-xl transition-all border border-indigo-500/30 text-sm font-medium"
                          title="Mark in progress"
                        >
                          <PlayCircle className="w-4 h-4" />
                          Start
                        </button>
                      )}

                      {can('canValidateIncident') &&
                        (alert.status === 'in_progress' || alert.status === 'acknowledged') && (
                          <button
                            onClick={() => handleValidateResolution(alert.id)}
                            className="flex items-center gap-2 px-3 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 hover:text-green-300 rounded-xl transition-all border border-green-500/30 text-sm font-medium"
                          >
                            <CheckCircle className="w-4 h-4" />
                            Validate
                          </button>
                        )}

                      {alert.status === 'resolved' && (
                        <>
                          <span className="flex items-center gap-2 px-3 py-2 text-green-400 text-sm">
                            <CheckCircle className="w-4 h-4" />
                            Resolved
                          </span>
                          {can('canValidateIncident') && (
                            <button
                              onClick={() => handleReopen(alert.id)}
                              className="flex items-center gap-2 px-3 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-300 hover:text-yellow-200 rounded-xl transition-all border border-yellow-500/30 text-sm font-medium"
                              title="Reopen alert"
                            >
                              <RefreshCw className="w-4 h-4" />
                              Reopen
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Team Performance (1/3) */}
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
            <Shield className="w-5 h-5 text-blue-400" />
            Team Performance
          </h2>

          <div className="space-y-4">
            {team.map((member) => (
              <div
                key={member.id}
                className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-4 hover:bg-slate-700/50 transition-all"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-slate-700 to-slate-800 rounded-xl flex items-center justify-center border border-slate-600">
                    <span className="text-white font-semibold text-sm">{getInitials(member.name)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{member.name}</p>
                    <p className="text-xs text-slate-400">{member.role}</p>
                  </div>
                  <button
                    onClick={() => cycleMemberStatus(member.id)}
                    title={`Cycle status (${member.status})`}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-slate-600/40 transition-colors"
                  >
                    <div className={`w-2 h-2 rounded-full ${getMemberStatusDot(member.status)}`} />
                    <span className="text-xs text-slate-400 capitalize">{member.status}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className="bg-slate-800/50 rounded-lg p-2.5 text-center">
                    <p className="text-lg font-bold text-white">{member.alertsHandled}</p>
                    <p className="text-xs text-slate-400">Alerts</p>
                  </div>
                  <div className="bg-slate-800/50 rounded-lg p-2.5 text-center">
                    <p className="text-lg font-bold text-white">{member.avgResponseMin.toFixed(1)}m</p>
                    <p className="text-xs text-slate-400">Avg Response</p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {(['online', 'busy', 'offline'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setMemberStatus(member.id, s)}
                      className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-md text-xs font-medium border transition-colors ${
                        member.status === s
                          ? 'bg-slate-700 text-white border-slate-500'
                          : 'bg-transparent text-slate-400 border-slate-700 hover:bg-slate-700/40 hover:text-white'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${getMemberStatusDot(s)}`} />
                      <span className="capitalize">{s}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-700/50">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-white">{totalHandled}</p>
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

      {/* Alert Details Modal */}
      {viewingAlert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setViewingAlert(null)}
        >
          <div
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between p-6 border-b border-slate-700 gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className="text-sm text-slate-500 font-mono">{viewingAlert.id}</span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getSeverityBadge(
                      viewingAlert.severity
                    )}`}
                  >
                    {viewingAlert.severity.toUpperCase()}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(
                      viewingAlert.status
                    )}`}
                  >
                    {viewingAlert.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white">{viewingAlert.title}</h2>
              </div>
              <button
                onClick={() => setViewingAlert(null)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500 uppercase mb-1">Source</p>
                  <p className="text-slate-200">{viewingAlert.source}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase mb-1">Location</p>
                  <p className="text-slate-200">{viewingAlert.location || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase mb-1">Assigned To</p>
                  <p className="text-slate-200">{viewingAlert.assignedTo || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase mb-1">Created</p>
                  <p className="text-slate-200">{formatDateSafe(viewingAlert.createdAt)}</p>
                </div>
              </div>

              {viewingAlert.description && (
                <div>
                  <p className="text-xs text-slate-500 uppercase mb-1">Description</p>
                  <p className="text-slate-200 text-sm leading-relaxed">{viewingAlert.description}</p>
                </div>
              )}

              <div>
                <p className="text-xs text-slate-500 uppercase mb-2">History</p>
                <div className="space-y-2">
                  {viewingAlert.history.map((h, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 text-sm bg-slate-700/30 border border-slate-600/30 rounded-lg p-3"
                    >
                      <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-200">{h.event}</p>
                        <p className="text-xs text-slate-500">
                          {formatDateSafe(h.ts)} · {h.actor}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 p-6 border-t border-slate-700 flex-wrap">
              {can('canAssignAlert') &&
                viewingAlert.status !== 'resolved' &&
                officers.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v) {
                        handleAssign(viewingAlert.id, v);
                        e.currentTarget.value = '';
                      }
                    }}
                    className="px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="" disabled>
                      {viewingAlert.assignedTo ? 'Reassign to...' : 'Assign to...'}
                    </option>
                    {officers.map((o) => (
                      <option key={o} value={o} disabled={o === viewingAlert.assignedTo}>
                        {o}
                        {o === viewingAlert.assignedTo ? ' (current)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              {can('canAssignAlert') && viewingAlert.status === 'acknowledged' && (
                <button
                  onClick={() => handleStartProgress(viewingAlert.id)}
                  className="flex items-center gap-2 px-3 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-500/30 text-sm font-medium transition-colors"
                >
                  <PlayCircle className="w-4 h-4" />
                  Mark In Progress
                </button>
              )}
              {can('canValidateIncident') &&
                (viewingAlert.status === 'in_progress' || viewingAlert.status === 'acknowledged') && (
                  <button
                    onClick={() => handleValidateResolution(viewingAlert.id)}
                    className="flex items-center gap-2 px-3 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-300 rounded-xl border border-green-500/30 text-sm font-medium transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Validate Resolution
                  </button>
                )}
              {viewingAlert.status === 'resolved' && can('canValidateIncident') && (
                <button
                  onClick={() => handleReopen(viewingAlert.id)}
                  className="flex items-center gap-2 px-3 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-300 rounded-xl border border-yellow-500/30 text-sm font-medium transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reopen
                </button>
              )}
              <button
                onClick={() => setViewingAlert(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupervisorDashboard;
