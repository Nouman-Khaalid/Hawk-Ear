import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Radio,
  AlertCircle,
  Shield,
  MapPin,
  Download,
  FileText,
  Activity,
  Clock,
  Eye,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Alert {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  timestamp: string;
  location: string;
}

interface ServiceHealth {
  name: string;
  status: 'operational' | 'degraded' | 'down';
  uptime: number;
}

interface Stream {
  id: string;
  name: string;
  location: string;
}

interface Report {
  id: string;
  name: string;
  date: string;
  type: string;
  content: string;
}

const INITIAL_ALERTS: Alert[] = [
  { id: 'ALR-001', title: 'Unauthorized access attempt — Zone B', severity: 'critical', timestamp: '2026-03-08T09:12:00Z', location: 'East Perimeter' },
  { id: 'ALR-002', title: 'Keyword detected: "breach" on Stream #4', severity: 'high', timestamp: '2026-03-08T08:45:00Z', location: 'Main Gate' },
  { id: 'ALR-003', title: 'Suspicious behaviour near perimeter fence', severity: 'high', timestamp: '2026-03-08T07:30:00Z', location: 'North Fence' },
  { id: 'ALR-004', title: 'Elevated noise level — Sector 7', severity: 'medium', timestamp: '2026-03-08T06:55:00Z', location: 'Sector 7' },
  { id: 'ALR-005', title: 'Repeated keyword "help" on Stream #2', severity: 'low', timestamp: '2026-03-07T22:10:00Z', location: 'Lobby' }
];

const INITIAL_SERVICES: ServiceHealth[] = [
  { name: 'API Gateway', status: 'operational', uptime: 99.98 },
  { name: 'AI Engine', status: 'operational', uptime: 99.91 },
  { name: 'Database', status: 'operational', uptime: 99.99 },
  { name: 'Stream Server', status: 'degraded', uptime: 97.42 }
];

const INITIAL_STREAMS: Stream[] = [
  { id: 'STR-01', name: 'Main Gate — STR-01', location: 'East Perimeter' },
  { id: 'STR-02', name: 'Lobby Camera — STR-02', location: 'Lobby' },
  { id: 'STR-03', name: 'Sector 7 Audio — STR-03', location: 'Sector 7' },
  { id: 'STR-04', name: 'North Fence — STR-04', location: 'North Perimeter' },
  { id: 'STR-05', name: 'Loading Bay — STR-05', location: 'West Dock' }
];

const INITIAL_REPORTS: Report[] = [
  {
    id: 'RPT-01',
    name: 'Daily Summary — 2026-03-07',
    date: '2026-03-07',
    type: 'Daily Summary',
    content:
      'Daily Summary — 2026-03-07\n\n- 142 transcripts processed across 5 active streams.\n- 8 alerts triggered, all resolved within SLA.\n- Overall uptime: 99.82%\n- No critical incidents.'
  },
  {
    id: 'RPT-02',
    name: 'Incident Report — East Entrance',
    date: '2026-03-06',
    type: 'Incident Report',
    content:
      'Incident Report — East Entrance\n\nAt 22:14 on 2026-03-06 a critical alert was triggered at the east entrance. Response time: 4 minutes. Outcome: false alarm (maintenance activity).'
  },
  {
    id: 'RPT-03',
    name: 'Weekly Trend Analysis — Week 10',
    date: '2026-03-05',
    type: 'Trend Report',
    content:
      'Weekly Trend Analysis — Week 10\n\nTop keywords: breach (23), help (18), emergency (11).\nAlert volume up 7% WoW.\nNo stream outages exceeding 60s.'
  }
];

const BAR_COUNT = 44;

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

const formatDateSafe = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString();
};

const formatShortDate = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString();
};

const formatDuration = (totalSeconds: number): string => {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00:00';
  const s = Math.floor(totalSeconds);
  const hh = Math.floor(s / 3600).toString().padStart(2, '0');
  const mm = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
  const ss = (s % 60).toString().padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
};

const safeFilename = (name: string): string =>
  name.replace(/[^a-z0-9._-]+/gi, '_').slice(0, 80) || 'report';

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

interface WaveformProps {
  active: boolean;
}

const WaveformVisualizer: React.FC<WaveformProps> = ({ active }) => {
  const [bars, setBars] = useState<number[]>(() =>
    Array.from({ length: BAR_COUNT }, () => 20 + Math.random() * 60)
  );

  useEffect(() => {
    if (!active) {
      setBars(Array.from({ length: BAR_COUNT }, () => 12 + Math.random() * 8));
      return;
    }
    const id = window.setInterval(() => {
      setBars((prev) =>
        prev.map((h) => {
          const delta = (Math.random() - 0.5) * 40;
          return clamp(h + delta, 15, 90);
        })
      );
    }, 90);
    return () => window.clearInterval(id);
  }, [active]);

  return (
    <div className="flex items-center justify-center gap-[3px] h-20">
      {bars.map((h, i) => (
        <div
          key={i}
          className="w-1.5 rounded-full bg-gradient-to-t from-blue-500 to-cyan-400"
          style={{
            height: `${h}%`,
            opacity: active ? 0.85 : 0.35,
            transition: 'height 80ms linear, opacity 200ms linear'
          }}
        />
      ))}
    </div>
  );
};

const ViewerDashboard: React.FC = () => {
  const { user } = useAuth();

  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS);
  const [services, setServices] = useState<ServiceHealth[]>(INITIAL_SERVICES);
  const [streams] = useState<Stream[]>(INITIAL_STREAMS);
  const [reports] = useState<Report[]>(INITIAL_REPORTS);

  const [currentStreamIdx, setCurrentStreamIdx] = useState(0);
  const [streamDurationSec, setStreamDurationSec] = useState(3 * 3600 + 42 * 60 + 18);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [monitorLive, setMonitorLive] = useState(true);

  const [toast, setToast] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null);

  const tickRef = useRef<number | null>(null);

  const flash = (kind: 'success' | 'error' | 'info', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 2600);
  };

  // Stream duration tick
  useEffect(() => {
    if (!monitorLive) return;
    tickRef.current = window.setInterval(() => {
      setStreamDurationSec((s) => s + 1);
    }, 1000);
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
      tickRef.current = null;
    };
  }, [monitorLive]);

  const currentStream = streams[currentStreamIdx] || streams[0];

  const activeStreamsCount = streams.length;
  const monitoredLocations = useMemo(
    () => new Set(streams.map((s) => s.location)).size,
    [streams]
  );
  const operationalCount = services.filter((s) => s.status === 'operational').length;
  const overallUptime =
    services.length > 0
      ? services.reduce((sum, s) => sum + s.uptime, 0) / services.length
      : 0;
  const anyDown = services.some((s) => s.status === 'down');
  const anyDegraded = services.some((s) => s.status === 'degraded');
  const overallStatus: 'Operational' | 'Degraded' | 'Down' = anyDown
    ? 'Down'
    : anyDegraded
    ? 'Degraded'
    : 'Operational';

  const handleRefresh = () => {
    setIsRefreshing(true);

    setServices((prev) =>
      prev.map((s) => {
        const delta = (Math.random() - 0.3) * 0.6;
        const next = clamp(s.uptime + delta, 85, 100);
        let status: ServiceHealth['status'] = s.status;
        if (next < 90) status = 'down';
        else if (next < 99) status = 'degraded';
        else status = 'operational';
        return { ...s, uptime: parseFloat(next.toFixed(2)), status };
      })
    );

    setAlerts((prev) => {
      if (prev.length === 0) return prev;
      const shifted = prev.map((a) => ({ ...a }));
      return shifted;
    });

    setCurrentStreamIdx((idx) => (idx + 1) % streams.length);
    setStreamDurationSec((s) => s); // keep ticking

    setLastRefreshed(new Date());
    flash('success', 'Stats refreshed');

    window.setTimeout(() => setIsRefreshing(false), 600);
  };

  const handleDownloadReport = (report: Report) => {
    const header = `# ${report.name}\n# Type: ${report.type} | Date: ${report.date}\n\n`;
    downloadBlob(header + report.content, 'text/plain;charset=utf-8;', `${safeFilename(report.name)}.txt`);
    flash('success', `Downloaded: ${report.name}`);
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

  const getServiceStatusDot = (status: string) => {
    switch (status) {
      case 'operational':
        return 'bg-green-500';
      case 'degraded':
        return 'bg-yellow-500';
      case 'down':
        return 'bg-red-500';
      default:
        return 'bg-slate-500';
    }
  };

  const getServiceStatusText = (status: string) => {
    switch (status) {
      case 'operational':
        return 'text-green-400';
      case 'degraded':
        return 'text-yellow-400';
      case 'down':
        return 'text-red-400';
      default:
        return 'text-slate-400';
    }
  };

  const getOverallStatusColor = () => {
    if (overallStatus === 'Down') return 'text-red-400';
    if (overallStatus === 'Degraded') return 'text-yellow-400';
    return 'text-green-400';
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
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Viewer Dashboard
            </h1>
            <p className="text-slate-400 text-lg">
              Welcome, {user?.fullName || user?.username || 'Viewer'} — Read-only Overview
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Last refreshed: {lastRefreshed.toLocaleTimeString()}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-xl text-sm font-medium transition-colors disabled:opacity-60 disabled:cursor-wait"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <div className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 border border-slate-600/30 rounded-xl">
              <Eye className="w-4 h-4 text-slate-400" />
              <span className="text-slate-400 text-sm font-medium">View Only Access</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center">
              <Radio className="w-6 h-6 text-white" />
            </div>
            <span className="text-cyan-400 text-sm font-medium">Live</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{activeStreamsCount}</h3>
          <p className="text-slate-400 font-medium">Active Streams</p>
          <p className="text-xs text-slate-500 mt-1">Currently monitored</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
            <span className="text-red-400 text-sm font-medium">24h</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{alerts.length}</h3>
          <p className="text-slate-400 font-medium">Recent Alerts</p>
          <p className="text-xs text-slate-500 mt-1">Last 24 hours</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                overallStatus === 'Operational'
                  ? 'bg-gradient-to-br from-green-500 to-green-600'
                  : overallStatus === 'Degraded'
                  ? 'bg-gradient-to-br from-yellow-500 to-yellow-600'
                  : 'bg-gradient-to-br from-red-500 to-red-600'
              }`}
            >
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className={`text-sm font-medium ${getOverallStatusColor()}`}>
              {overallStatus === 'Operational' ? 'Healthy' : overallStatus}
            </span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{overallStatus}</h3>
          <p className="text-slate-400 font-medium">System Status</p>
          <p className="text-xs text-slate-500 mt-1">
            {operationalCount}/{services.length} services up
          </p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <span className="text-blue-400 text-sm font-medium">Coverage</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{monitoredLocations}</h3>
          <p className="text-slate-400 font-medium">Monitored Locations</p>
          <p className="text-xs text-slate-500 mt-1">Across all zones</p>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Live Audio Monitor */}
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
            <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-cyan-400" />
                Live Audio Monitor
              </h2>
              <button
                onClick={() => setMonitorLive((v) => !v)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                  monitorLive
                    ? 'bg-red-500/10 hover:bg-red-500/20 border-red-500/30 text-red-400'
                    : 'bg-slate-700/50 hover:bg-slate-600/50 border-slate-600/40 text-slate-300'
                }`}
                title={monitorLive ? 'Pause' : 'Resume'}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    monitorLive ? 'bg-red-500 animate-pulse' : 'bg-slate-500'
                  }`}
                />
                {monitorLive ? 'LIVE' : 'PAUSED'}
              </button>
            </div>

            <div className="bg-slate-900/60 rounded-xl p-6 border border-slate-700/30 mb-4">
              <WaveformVisualizer active={monitorLive} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-3">
                <p className="text-xs text-slate-400 mb-1">Stream Name</p>
                <p className="text-sm font-medium text-white truncate">{currentStream.name}</p>
              </div>
              <div className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-3">
                <p className="text-xs text-slate-400 mb-1">Location</p>
                <p className="text-sm font-medium text-white flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {currentStream.location}
                </p>
              </div>
              <div className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-3">
                <p className="text-xs text-slate-400 mb-1">Duration</p>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <p className="text-sm font-medium text-white font-mono">
                    {formatDuration(streamDurationSec)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Alerts — read-only */}
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
              <AlertCircle className="w-5 h-5 text-red-400" />
              Recent Alerts
              <span className="text-sm font-normal text-slate-400">({alerts.length})</span>
            </h2>

            <div className="space-y-3">
              {alerts.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">No recent alerts.</div>
              ) : (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-4 hover:bg-slate-700/40 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border shrink-0 ${getSeverityBadge(
                            alert.severity
                          )}`}
                        >
                          {alert.severity.toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{alert.title}</p>
                          <div className="flex items-center gap-3 mt-1 flex-wrap">
                            <span className="text-xs text-slate-500">
                              {formatDateSafe(alert.timestamp)}
                            </span>
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {alert.location}
                            </span>
                            <span className="text-[10px] text-slate-600 font-mono">{alert.id}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right (1/3) */}
        <div className="space-y-6">
          {/* System Status */}
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
              <Activity className="w-5 h-5 text-green-400" />
              System Status
            </h2>

            <div className="space-y-4">
              {services.map((service) => (
                <div
                  key={service.name}
                  className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-4 hover:bg-slate-700/40 transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${getServiceStatusDot(service.status)}`} />
                      <span className="text-sm font-medium text-white">{service.name}</span>
                    </div>
                    <span
                      className={`text-xs font-medium capitalize ${getServiceStatusText(service.status)}`}
                    >
                      {service.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          service.status === 'operational'
                            ? 'bg-green-500'
                            : service.status === 'degraded'
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${clamp(service.uptime, 0, 100)}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-400 w-14 text-right font-mono">
                      {service.uptime.toFixed(2)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-700/50 text-center">
              <p className="text-sm text-slate-400">
                Overall Uptime:{' '}
                <span className={`font-semibold ${getOverallStatusColor()}`}>
                  {overallUptime.toFixed(2)}%
                </span>
              </p>
            </div>
          </div>

          {/* Reports — download only */}
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
              <FileText className="w-5 h-5 text-purple-400" />
              Available Reports
              <span className="text-sm font-normal text-slate-400">({reports.length})</span>
            </h2>

            <div className="space-y-3">
              {reports.length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-sm">No reports available.</div>
              ) : (
                reports.map((report) => (
                  <div
                    key={report.id}
                    className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-4 hover:bg-slate-700/40 transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">{report.name}</p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="text-xs text-slate-500">{formatShortDate(report.date)}</span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-700/50 text-slate-300 border border-slate-600/30">
                            {report.type}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDownloadReport(report)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 hover:bg-green-500/20 text-green-400 hover:text-green-300 rounded-lg border border-green-500/30 text-xs font-medium shrink-0 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewerDashboard;
