import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Calendar,
  Clock,
  Monitor,
  RefreshCw,
  Download,
  FileDown,
  Filter as FilterIcon,
  Info,
  AlertTriangle,
  XCircle,
  CheckCircle2
} from 'lucide-react';

type LogType = 'info' | 'warning' | 'error' | 'success';

type ComponentName =
  | 'Authentication'
  | 'Alert System'
  | 'Keyword Engine'
  | 'Stream Manager'
  | 'AI Engine'
  | 'User Management';

interface LogEntry {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  component: ComponentName;
  ipAddress: string;
  details: string;
  logType: LogType;
}

interface SystemLogsProps {
  onNavigate?: (
    page:
      | 'dashboard'
      | 'live-dashboard'
      | 'user-management'
      | 'alerts'
      | 'streams'
      | 'keywords'
      | 'settings'
      | 'logs'
  ) => void;
}

const COMPONENTS: ComponentName[] = [
  'Authentication',
  'Alert System',
  'Keyword Engine',
  'Stream Manager',
  'AI Engine',
  'User Management'
];

const SEED_LOGS: LogEntry[] = [
  { id: 'LOG-0001', timestamp: '2026-04-18T09:45:12Z', user: 'john.carter', action: 'User Login', component: 'Authentication', ipAddress: '192.168.1.45', details: 'Successful login via SSO', logType: 'success' },
  { id: 'LOG-0002', timestamp: '2026-04-18T09:42:55Z', user: 'sarah.lin', action: 'Alert Acknowledged', component: 'Alert System', ipAddress: '192.168.1.52', details: 'Alert ALR-451 marked as reviewed', logType: 'info' },
  { id: 'LOG-0003', timestamp: '2026-04-18T09:38:20Z', user: 'jarah.later', action: 'Settings Changed', component: 'Keyword Engine', ipAddress: '192.168.1.45', details: 'Keyword sensitivity raised from 70% to 85%', logType: 'warning' },
  { id: 'LOG-0004', timestamp: '2026-04-18T09:32:10Z', user: 'system', action: 'Service Restart', component: 'AI Engine', ipAddress: '127.0.0.1', details: 'Diarization worker restarted after OOM', logType: 'warning' },
  { id: 'LOG-0005', timestamp: '2026-04-18T09:28:02Z', user: 'sarah.lin', action: 'Invitation Sent', component: 'User Management', ipAddress: '192.168.1.52', details: 'Invited alex@hawkeysystem.com as Analyst', logType: 'info' },
  { id: 'LOG-0006', timestamp: '2026-04-18T09:22:44Z', user: 'system', action: 'Security Alert', component: 'Alert System', ipAddress: '10.0.0.1', details: 'Critical keyword "evacuation" detected on STR-02', logType: 'error' },
  { id: 'LOG-0007', timestamp: '2026-04-18T09:18:30Z', user: 'mike.johnson', action: 'Stream Configured', component: 'Stream Manager', ipAddress: '192.168.1.78', details: 'Updated bitrate on Building A lobby camera', logType: 'info' },
  { id: 'LOG-0008', timestamp: '2026-04-18T09:12:08Z', user: 'emma.davis', action: 'Keyword Added', component: 'Keyword Engine', ipAddress: '192.168.1.34', details: 'Added critical keyword: "breach"', logType: 'warning' },
  { id: 'LOG-0009', timestamp: '2026-04-18T09:05:44Z', user: 'marcus.ng', action: 'Failed Login', component: 'Authentication', ipAddress: '203.0.113.14', details: 'Invalid credentials (3rd attempt) — account locked', logType: 'error' },
  { id: 'LOG-0010', timestamp: '2026-04-18T08:58:19Z', user: 'system', action: 'Model Loaded', component: 'AI Engine', ipAddress: '127.0.0.1', details: 'Whisper-large-v3 weights hot-loaded (1.8s)', logType: 'success' },
  { id: 'LOG-0011', timestamp: '2026-04-18T08:50:01Z', user: 'admin', action: 'Role Updated', component: 'User Management', ipAddress: '192.168.1.10', details: 'Promoted alex.kim from Analyst to Supervisor', logType: 'success' },
  { id: 'LOG-0012', timestamp: '2026-04-18T08:44:37Z', user: 'system', action: 'Stream Disconnected', component: 'Stream Manager', ipAddress: '10.0.0.14', details: 'Stream STR-06 dropped — retry 3/5', logType: 'error' },
  { id: 'LOG-0013', timestamp: '2026-04-18T08:38:22Z', user: 'analyst.patel', action: 'Report Exported', component: 'AI Engine', ipAddress: '192.168.1.62', details: 'Exported "Daily Summary 2026-04-17" as PDF', logType: 'info' },
  { id: 'LOG-0014', timestamp: '2026-04-18T08:30:55Z', user: 'john.carter', action: 'Password Changed', component: 'Authentication', ipAddress: '192.168.1.45', details: 'User rotated password (policy-compliant)', logType: 'success' },
  { id: 'LOG-0015', timestamp: '2026-04-18T08:22:14Z', user: 'system', action: 'Backup Completed', component: 'AI Engine', ipAddress: '127.0.0.1', details: 'Daily model checkpoint archived (2.4 GB)', logType: 'success' },
  { id: 'LOG-0016', timestamp: '2026-04-18T08:15:50Z', user: 'sarah.lin', action: 'Alert Escalated', component: 'Alert System', ipAddress: '192.168.1.52', details: 'ALR-442 escalated to supervisor after 10m SLA', logType: 'warning' },
  { id: 'LOG-0017', timestamp: '2026-04-18T08:08:03Z', user: 'mike.johnson', action: 'Stream Added', component: 'Stream Manager', ipAddress: '192.168.1.78', details: 'New stream STR-07 (North Fence) registered', logType: 'success' },
  { id: 'LOG-0018', timestamp: '2026-04-18T08:00:19Z', user: 'system', action: 'Queue Overflow', component: 'AI Engine', ipAddress: '127.0.0.1', details: 'Diarization queue depth 18 exceeds threshold 15', logType: 'warning' },
  { id: 'LOG-0019', timestamp: '2026-04-18T07:52:47Z', user: 'emma.davis', action: 'Keyword Removed', component: 'Keyword Engine', ipAddress: '192.168.1.34', details: 'Removed obsolete keyword: "test123"', logType: 'info' },
  { id: 'LOG-0020', timestamp: '2026-04-18T07:45:11Z', user: 'admin', action: 'User Deleted', component: 'User Management', ipAddress: '192.168.1.10', details: 'Removed inactive account bob.smith@hawkear.io', logType: 'warning' },
  { id: 'LOG-0021', timestamp: '2026-04-18T07:38:33Z', user: 'unknown', action: 'Brute Force Detected', component: 'Authentication', ipAddress: '198.51.100.73', details: '12 failed logins in 60s — source IP blocked', logType: 'error' },
  { id: 'LOG-0022', timestamp: '2026-04-18T07:30:05Z', user: 'system', action: 'Health Check', component: 'Alert System', ipAddress: '127.0.0.1', details: 'All downstream services responding within SLA', logType: 'success' },
  { id: 'LOG-0023', timestamp: '2026-04-18T07:22:48Z', user: 'analyst.patel', action: 'Transcript Viewed', component: 'AI Engine', ipAddress: '192.168.1.62', details: 'Opened transcript TR-00428 (Speaker B, 1:42)', logType: 'info' }
];

const pad2 = (n: number) => n.toString().padStart(2, '0');

const formatTimestamp = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return (
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ` +
    `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
  );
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

const parseDateStart = (yyyyMmDd: string): Date | null => {
  if (!yyyyMmDd) return null;
  const d = new Date(`${yyyyMmDd}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
};

const parseDateEnd = (yyyyMmDd: string): Date | null => {
  if (!yyyyMmDd) return null;
  const d = new Date(`${yyyyMmDd}T23:59:59.999`);
  return isNaN(d.getTime()) ? null : d;
};

const sanitizeDateInput = (raw: string): string => {
  if (!raw) return '';
  const strict = /^(\d{4})-(\d{2})-(\d{2})$/;
  if (strict.test(raw)) return raw;
  const parts = raw.split('-');
  if (parts.length !== 3) return '';
  const [yRaw, m, d] = parts;
  if (!/^\d{2}$/.test(m) || !/^\d{2}$/.test(d)) return '';
  const yDigits = yRaw.replace(/\D/g, '');
  if (yDigits.length === 0) return '';
  const y = yDigits.length > 4 ? yDigits.slice(-4) : yDigits.padStart(4, '0');
  return `${y}-${m}-${d}`;
};

const shuffleArray = <T,>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const SystemLogs: React.FC<SystemLogsProps> = () => {
  const [logs, setLogs] = useState<LogEntry[]>(SEED_LOGS);
  const [searchTerm, setSearchTerm] = useState('');
  const [logTypeFilter, setLogTypeFilter] = useState<'all' | LogType>('all');
  const [componentFilter, setComponentFilter] = useState<'all' | ComponentName>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [toast, setToast] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );

  const flash = (kind: 'success' | 'error' | 'info', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    if (fromDate && toDate) {
      const from = parseDateStart(fromDate);
      const to = parseDateEnd(toDate);
      if (from && to && from.getTime() > to.getTime()) {
        flash('error', 'From date must be before To date');
      }
    }
  }, [fromDate, toDate]);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const from = parseDateStart(fromDate);
    const to = parseDateEnd(toDate);

    return logs.filter((log) => {
      if (logTypeFilter !== 'all' && log.logType !== logTypeFilter) return false;
      if (componentFilter !== 'all' && log.component !== componentFilter) return false;

      if (from || to) {
        const d = new Date(log.timestamp);
        if (isNaN(d.getTime())) return false;
        if (from && d < from) return false;
        if (to && d > to) return false;
      }

      if (q !== '') {
        const hay =
          `${log.user} ${log.action} ${log.component} ${log.details} ${log.ipAddress} ${log.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [logs, searchTerm, logTypeFilter, componentFilter, fromDate, toDate]);

  const counts = useMemo(() => {
    const c = { info: 0, warning: 0, error: 0, success: 0 };
    logs.forEach((l) => {
      c[l.logType] += 1;
    });
    return c;
  }, [logs]);

  const hasActiveFilters =
    searchTerm !== '' ||
    logTypeFilter !== 'all' ||
    componentFilter !== 'all' ||
    fromDate !== '' ||
    toDate !== '';

  const handleClearFilters = () => {
    setSearchTerm('');
    setLogTypeFilter('all');
    setComponentFilter('all');
    setFromDate('');
    setToDate('');
    flash('info', 'Filters cleared');
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    const now = new Date();
    const reshuffled = shuffleArray(SEED_LOGS).map((log, idx) => ({
      ...log,
      id: `LOG-${String(idx + 1).padStart(4, '0')}`,
      timestamp: new Date(now.getTime() - idx * 60 * 1000 - Math.random() * 30000).toISOString()
    }));
    window.setTimeout(() => {
      setLogs(reshuffled);
      setLastRefreshed(new Date());
      setIsRefreshing(false);
      flash('success', `Reloaded ${reshuffled.length} log entries`);
    }, 500);
  };

  const handleExportCsv = () => {
    if (filteredLogs.length === 0) {
      flash('error', 'No logs to export');
      return;
    }
    const headers = ['id', 'timestamp', 'user', 'action', 'component', 'ipAddress', 'logType', 'details'];
    const rows = filteredLogs.map((l) =>
      [l.id, l.timestamp, l.user, l.action, l.component, l.ipAddress, l.logType, l.details]
        .map(escapeCSV)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const ts = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    downloadBlob(csv, 'text/csv;charset=utf-8;', `system_logs_${ts}.csv`);
    flash('success', `Exported ${filteredLogs.length} logs as CSV`);
  };

  const handleExportPdf = () => {
    flash('info', 'PDF export coming soon');
  };

  const getLogTypeBadge = (type: LogType) => {
    switch (type) {
      case 'info':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'error':
        return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'success':
        return 'bg-green-500/20 text-green-300 border-green-500/30';
    }
  };

  const getLogTypeBar = (type: LogType) => {
    switch (type) {
      case 'info':
        return 'bg-blue-500';
      case 'warning':
        return 'bg-yellow-500';
      case 'error':
        return 'bg-red-500';
      case 'success':
        return 'bg-green-500';
    }
  };

  const getLogTypeIcon = (type: LogType) => {
    switch (type) {
      case 'info':
        return <Info className="w-3 h-3" />;
      case 'warning':
        return <AlertTriangle className="w-3 h-3" />;
      case 'error':
        return <XCircle className="w-3 h-3" />;
      case 'success':
        return <CheckCircle2 className="w-3 h-3" />;
    }
  };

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
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
              <Monitor className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent">
                System Logs
              </h1>
              <p className="text-slate-400">Track all system events, user actions, and security alerts.</p>
              <p className="text-xs text-slate-500 mt-1">
                Last refreshed: {lastRefreshed.toLocaleTimeString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 text-slate-200 border border-slate-600/40 rounded-xl text-sm font-medium transition-colors disabled:opacity-60 disabled:cursor-wait"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={handleExportCsv}
              className="flex items-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-300 border border-green-500/30 rounded-xl text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              onClick={handleExportPdf}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 rounded-xl text-sm font-medium transition-colors"
            >
              <FileDown className="w-4 h-4" />
              Export PDF
            </button>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {(['info', 'success', 'warning', 'error'] as LogType[]).map((t) => (
          <button
            key={t}
            onClick={() => setLogTypeFilter((cur) => (cur === t ? 'all' : t))}
            className={`text-left bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-xl p-4 border shadow-lg transition-all ${
              logTypeFilter === t ? 'border-blue-500/60 ring-1 ring-blue-500/40' : 'border-slate-700/50 hover:border-slate-600/60'
            }`}
            title={`Filter by ${t}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getLogTypeBadge(
                  t
                )}`}
              >
                {getLogTypeIcon(t)}
                {t.toUpperCase()}
              </span>
              <span className="text-xs text-slate-500">{logs.length} total</span>
            </div>
            <div className="text-2xl font-bold text-white">{counts[t]}</div>
            <div className="text-xs text-slate-400">
              {t === 'info'
                ? 'General events'
                : t === 'warning'
                ? 'Needs review'
                : t === 'error'
                ? 'Failures'
                : 'Completed OK'}
            </div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-5 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search user, action, component, details..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <select
            value={logTypeFilter}
            onChange={(e) => setLogTypeFilter(e.target.value as 'all' | LogType)}
            className="px-3 py-2.5 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Log Types</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
            <option value="success">Success</option>
          </select>

          <select
            value={componentFilter}
            onChange={(e) => setComponentFilter(e.target.value as 'all' | ComponentName)}
            className="px-3 py-2.5 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Components</option>
            {COMPONENTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div>
            <label
              htmlFor="log-from-date"
              className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1 ml-0.5"
            >
              From
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
              <input
                id="log-from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(sanitizeDateInput(e.target.value))}
                min="1900-01-01"
                max={toDate || '9999-12-31'}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                aria-label="From date"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="log-to-date"
              className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1 ml-0.5"
            >
              To
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
              <input
                id="log-to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(sanitizeDateInput(e.target.value))}
                min={fromDate || '1900-01-01'}
                max="9999-12-31"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                aria-label="To date"
              />
            </div>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <FilterIcon className="w-3 h-3" />
              Filters active · Showing {filteredLogs.length} of {logs.length}
            </p>
            <button
              onClick={handleClearFilters}
              className="text-xs px-3 py-1.5 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-lg border border-slate-600/40 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Section heading */}
      <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-2xl font-semibold text-white">Recent System Activity</h2>
          <p className="text-slate-400 text-sm mt-0.5">
            Showing {filteredLogs.length} of {logs.length} log entries
          </p>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-700/50">
              <tr className="bg-slate-800/30">
                <th className="text-left py-3 px-6 text-slate-300 font-medium text-xs uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="text-left py-3 px-6 text-slate-300 font-medium text-xs uppercase tracking-wider">
                  User
                </th>
                <th className="text-left py-3 px-6 text-slate-300 font-medium text-xs uppercase tracking-wider">
                  Action
                </th>
                <th className="text-left py-3 px-6 text-slate-300 font-medium text-xs uppercase tracking-wider">
                  Component
                </th>
                <th className="text-left py-3 px-6 text-slate-300 font-medium text-xs uppercase tracking-wider">
                  IP Address
                </th>
                <th className="text-left py-3 px-6 text-slate-300 font-medium text-xs uppercase tracking-wider">
                  Details
                </th>
                <th className="text-left py-3 px-6 text-slate-300 font-medium text-xs uppercase tracking-wider">
                  Type
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log, index) => (
                <tr
                  key={log.id}
                  className={`border-b border-slate-700/30 hover:bg-slate-800/40 transition-colors ${
                    index % 2 === 0 ? 'bg-slate-800/10' : ''
                  }`}
                >
                  <td className="py-3 px-6">
                    <div className="flex items-center gap-3">
                      <div className={`w-1 h-8 rounded-full flex-shrink-0 ${getLogTypeBar(log.logType)}`} />
                      <div>
                        <div className="text-slate-200 font-mono text-sm whitespace-nowrap">
                          {formatTimestamp(log.timestamp)}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">{log.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-6">
                    <span className="text-white font-medium text-sm">{log.user}</span>
                  </td>
                  <td className="py-3 px-6">
                    <span className="text-slate-200 text-sm">{log.action}</span>
                  </td>
                  <td className="py-3 px-6">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-700/50 text-slate-300 border border-slate-600/30 whitespace-nowrap">
                      {log.component}
                    </span>
                  </td>
                  <td className="py-3 px-6">
                    <span className="text-slate-400 font-mono text-sm">{log.ipAddress}</span>
                  </td>
                  <td className="py-3 px-6">
                    <span className="text-slate-300 text-sm">{log.details}</span>
                  </td>
                  <td className="py-3 px-6">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${getLogTypeBadge(
                        log.logType
                      )}`}
                    >
                      {getLogTypeIcon(log.logType)}
                      {log.logType.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredLogs.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-base font-medium">No log entries match your filters.</p>
            <p className="text-sm mt-2 text-slate-500">Try adjusting your search or date range.</p>
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="mt-4 px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 text-slate-200 rounded-lg text-sm border border-slate-600/40 transition-colors"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemLogs;
