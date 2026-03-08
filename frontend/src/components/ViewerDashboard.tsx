import React from 'react';
import {
  Radio,
  AlertCircle,
  Shield,
  MapPin,
  Download,
  FileText,
  Activity,
  Clock,
  Eye
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// ─── Mock data ───────────────────────────────────────────────────────────────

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

interface Report {
  id: string;
  name: string;
  date: string;
  type: string;
}

const MOCK_ALERTS: Alert[] = [
  { id: 'ALR-001', title: 'Unauthorized access attempt — Zone B', severity: 'critical', timestamp: '2026-03-08T09:12:00Z', location: 'East Perimeter' },
  { id: 'ALR-002', title: 'Keyword detected: "breach" on Stream #4', severity: 'high', timestamp: '2026-03-08T08:45:00Z', location: 'Main Gate' },
  { id: 'ALR-003', title: 'Suspicious behaviour near perimeter fence', severity: 'high', timestamp: '2026-03-08T07:30:00Z', location: 'North Fence' },
  { id: 'ALR-004', title: 'Elevated noise level — Sector 7', severity: 'medium', timestamp: '2026-03-08T06:55:00Z', location: 'Sector 7' },
  { id: 'ALR-005', title: 'Repeated keyword "help" on Stream #2', severity: 'low', timestamp: '2026-03-07T22:10:00Z', location: 'Lobby' },
];

const MOCK_SERVICES: ServiceHealth[] = [
  { name: 'API Gateway', status: 'operational', uptime: 99.98 },
  { name: 'AI Engine', status: 'operational', uptime: 99.91 },
  { name: 'Database', status: 'operational', uptime: 99.99 },
  { name: 'Stream Server', status: 'degraded', uptime: 97.42 },
];

const MOCK_REPORTS: Report[] = [
  { id: 'RPT-01', name: 'Daily Summary — 2026-03-07', date: '2026-03-07', type: 'Daily Summary' },
  { id: 'RPT-02', name: 'Incident Report — East Entrance', date: '2026-03-06', type: 'Incident Report' },
  { id: 'RPT-03', name: 'Weekly Trend Analysis — Week 10', date: '2026-03-05', type: 'Trend Report' },
];

// ─── Waveform bar component ─────────────────────────────────────────────────

const WaveformVisualizer: React.FC = () => {
  const bars = 40;
  return (
    <div className="flex items-end justify-center gap-[3px] h-20">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className="w-1.5 rounded-full bg-gradient-to-t from-blue-500 to-cyan-400 opacity-70"
          style={{
            height: `${20 + Math.random() * 60}%`,
            animation: `waveform ${0.4 + Math.random() * 0.6}s ease-in-out ${Math.random() * 0.5}s infinite alternate`,
          }}
        />
      ))}
      <style>{`
        @keyframes waveform {
          0% { height: 20%; opacity: 0.5; }
          100% { height: ${20 + Math.random() * 60}%; opacity: 0.8; }
        }
      `}</style>
    </div>
  );
};

// ─── Component ───────────────────────────────────────────────────────────────

const ViewerDashboard: React.FC = () => {
  const { user } = useAuth();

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

  const getServiceStatusDot = (status: string) => {
    switch (status) {
      case 'operational': return 'bg-green-500';
      case 'degraded': return 'bg-yellow-500';
      case 'down': return 'bg-red-500';
      default: return 'bg-slate-500';
    }
  };

  const getServiceStatusText = (status: string) => {
    switch (status) {
      case 'operational': return 'text-green-400';
      case 'degraded': return 'text-yellow-400';
      case 'down': return 'text-red-400';
      default: return 'text-slate-400';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Viewer Dashboard
            </h1>
            <p className="text-slate-400 text-lg">
              Welcome, {user?.fullName || user?.username} — Read-only Overview
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 border border-slate-600/30 rounded-xl">
              <Eye className="w-4 h-4 text-slate-400" />
              <span className="text-slate-400 text-sm font-medium">View Only Access</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center">
              <Radio className="w-6 h-6 text-white" />
            </div>
            <span className="text-cyan-400 text-sm font-medium">Live</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">5</h3>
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
          <h3 className="text-3xl font-bold text-white mb-1">{MOCK_ALERTS.length}</h3>
          <p className="text-slate-400 font-medium">Recent Alerts</p>
          <p className="text-xs text-slate-500 mt-1">Last 24 hours</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-green-400 text-sm font-medium">Healthy</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">Operational</h3>
          <p className="text-slate-400 font-medium">System Status</p>
          <p className="text-xs text-slate-500 mt-1">{MOCK_SERVICES.filter(s => s.status === 'operational').length}/{MOCK_SERVICES.length} services up</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <span className="text-blue-400 text-sm font-medium">Coverage</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">8</h3>
          <p className="text-slate-400 font-medium">Monitored Locations</p>
          <p className="text-xs text-slate-500 mt-1">Across all zones</p>
        </div>
      </div>

      {/* ── Main Content: two-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left Column (2/3 width) ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Live Audio Monitor */}
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-cyan-400" />
                Live Audio Monitor
              </h2>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 border border-red-500/30 rounded-lg">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <span className="text-red-400 text-xs font-bold">LIVE</span>
              </div>
            </div>

            {/* Waveform */}
            <div className="bg-slate-900/60 rounded-xl p-6 border border-slate-700/30 mb-4">
              <WaveformVisualizer />
            </div>

            {/* Stream info */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-3">
                <p className="text-xs text-slate-400 mb-1">Stream Name</p>
                <p className="text-sm font-medium text-white">Main Gate — STR-01</p>
              </div>
              <div className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-3">
                <p className="text-xs text-slate-400 mb-1">Location</p>
                <p className="text-sm font-medium text-white">East Perimeter</p>
              </div>
              <div className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-3">
                <p className="text-xs text-slate-400 mb-1">Duration</p>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <p className="text-sm font-medium text-white">03:42:18</p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Alerts (read-only) */}
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
              <AlertCircle className="w-5 h-5 text-red-400" />
              Recent Alerts
            </h2>

            <div className="space-y-3">
              {MOCK_ALERTS.map(alert => (
                <div
                  key={alert.id}
                  className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-4 hover:bg-slate-700/40 transition-all duration-200"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border shrink-0 ${getSeverityBadge(alert.severity)}`}>
                        {alert.severity.toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{alert.title}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-slate-500">{new Date(alert.timestamp).toLocaleString()}</span>
                          <span className="text-xs text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {alert.location}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right Column (1/3 width) ── */}
        <div className="space-y-6">

          {/* System Status Panel */}
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
              <Activity className="w-5 h-5 text-green-400" />
              System Status
            </h2>

            <div className="space-y-4">
              {MOCK_SERVICES.map(service => (
                <div
                  key={service.name}
                  className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-4 hover:bg-slate-700/40 transition-all duration-200"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${getServiceStatusDot(service.status)}`} />
                      <span className="text-sm font-medium text-white">{service.name}</span>
                    </div>
                    <span className={`text-xs font-medium capitalize ${getServiceStatusText(service.status)}`}>
                      {service.status}
                    </span>
                  </div>
                  {/* Uptime bar */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${service.status === 'operational' ? 'bg-green-500' : service.status === 'degraded' ? 'bg-yellow-500' : 'bg-red-500'}`}
                        style={{ width: `${service.uptime}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-400 w-14 text-right">{service.uptime}%</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Overall status */}
            <div className="mt-4 pt-4 border-t border-slate-700/50 text-center">
              <p className="text-sm text-slate-400">
                Overall Uptime: <span className="text-green-400 font-semibold">
                  {(MOCK_SERVICES.reduce((sum, s) => sum + s.uptime, 0) / MOCK_SERVICES.length).toFixed(2)}%
                </span>
              </p>
            </div>
          </div>

          {/* Reports Panel (download only) */}
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
              <FileText className="w-5 h-5 text-purple-400" />
              Available Reports
            </h2>

            <div className="space-y-3">
              {MOCK_REPORTS.map(report => (
                <div
                  key={report.id}
                  className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-4 hover:bg-slate-700/40 transition-all duration-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{report.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-slate-500">{new Date(report.date).toLocaleDateString()}</span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-700/50 text-slate-300 border border-slate-600/30">
                          {report.type}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => window.alert(`Download started: ${report.name}`)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 hover:bg-green-500/20 text-green-400 hover:text-green-300 rounded-lg transition-all duration-200 border border-green-500/30 text-xs font-medium shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewerDashboard;
