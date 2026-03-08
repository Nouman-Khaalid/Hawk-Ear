import React, { useState } from 'react';
import {
  FileText,
  Eye,
  BarChart3,
  Radio,
  Search,
  Activity,
  Download,
  AlertTriangle,
  Clock,
  Filter
} from 'lucide-react';
import { useRole } from '../hooks/useRole';
import { useAuth } from '../context/AuthContext';

// ─── Mock data ───────────────────────────────────────────────────────────────

interface Transcript {
  id: string;
  timestamp: string;
  speaker: string;
  text: string;
  duration: string;
  language: string;
  streamId: string;
}

interface LogEntry {
  id: string;
  timestamp: string;
  type: 'info' | 'warning' | 'error';
  message: string;
}

interface Report {
  id: string;
  name: string;
  date: string;
  type: 'Daily Summary' | 'Incident Report' | 'Keyword Analysis' | 'Trend Report';
  status: 'ready' | 'generating' | 'failed';
}

const MOCK_TRANSCRIPTS: Transcript[] = [
  { id: 'TR-001', timestamp: '2026-03-08T09:45:12Z', speaker: 'Speaker A', text: 'Perimeter check complete, all zones clear. Moving to sector 4 for routine inspection...', duration: '0:42', language: 'English', streamId: 'STR-04' },
  { id: 'TR-002', timestamp: '2026-03-08T09:32:08Z', speaker: 'Speaker B', text: 'Detected unusual noise near the east entrance. Requesting backup for verification...', duration: '1:15', language: 'English', streamId: 'STR-02' },
  { id: 'TR-003', timestamp: '2026-03-08T09:18:44Z', speaker: 'Speaker A', text: 'Control room, this is unit 7. Package delivery at gate B confirmed and logged.', duration: '0:28', language: 'English', streamId: 'STR-01' },
  { id: 'TR-004', timestamp: '2026-03-08T08:55:30Z', speaker: 'Speaker C', text: 'Shift handover complete. All systems operational. Three pending items in queue.', duration: '0:55', language: 'English', streamId: 'STR-03' },
  { id: 'TR-005', timestamp: '2026-03-08T08:40:16Z', speaker: 'Speaker B', text: 'Vehicle registration check — plate number matches authorised list. Allowing entry.', duration: '0:33', language: 'English', streamId: 'STR-02' },
  { id: 'TR-006', timestamp: '2026-03-08T08:12:50Z', speaker: 'Speaker D', text: 'Maintenance team requesting access to restricted area C. Awaiting supervisor approval.', duration: '0:48', language: 'Urdu', streamId: 'STR-05' },
];

const MOCK_LOGS: LogEntry[] = [
  { id: 'LOG-01', timestamp: '2026-03-08T09:50:00Z', type: 'info', message: 'Stream STR-04 reconnected successfully' },
  { id: 'LOG-02', timestamp: '2026-03-08T09:48:22Z', type: 'warning', message: 'High CPU usage on transcription worker node-3 (87%)' },
  { id: 'LOG-03', timestamp: '2026-03-08T09:45:10Z', type: 'info', message: 'Keyword match: "breach" detected on STR-02' },
  { id: 'LOG-04', timestamp: '2026-03-08T09:42:05Z', type: 'error', message: 'Stream STR-06 connection lost — retrying (attempt 3/5)' },
  { id: 'LOG-05', timestamp: '2026-03-08T09:38:33Z', type: 'info', message: 'Daily backup completed — 2.4 GB archived' },
  { id: 'LOG-06', timestamp: '2026-03-08T09:35:18Z', type: 'warning', message: 'Diarization queue depth exceeded threshold (15 pending)' },
  { id: 'LOG-07', timestamp: '2026-03-08T09:30:00Z', type: 'info', message: 'New user session: analyst_patel@hawk-ear.io' },
  { id: 'LOG-08', timestamp: '2026-03-08T09:25:44Z', type: 'info', message: 'Report "Daily Summary 2026-03-07" generated successfully' },
  { id: 'LOG-09', timestamp: '2026-03-08T09:20:12Z', type: 'error', message: 'Failed to process audio chunk — codec unsupported (opus)' },
  { id: 'LOG-10', timestamp: '2026-03-08T09:15:00Z', type: 'info', message: 'System health check passed — all services green' },
];

const MOCK_REPORTS: Report[] = [
  { id: 'RPT-01', name: 'Daily Summary — 2026-03-07', date: '2026-03-07', type: 'Daily Summary', status: 'ready' },
  { id: 'RPT-02', name: 'Incident Report — East Entrance Breach', date: '2026-03-06', type: 'Incident Report', status: 'ready' },
  { id: 'RPT-03', name: 'Keyword Trend Analysis — Week 10', date: '2026-03-05', type: 'Keyword Analysis', status: 'ready' },
  { id: 'RPT-04', name: 'Monthly Trend Report — February 2026', date: '2026-03-01', type: 'Trend Report', status: 'generating' },
];

// ─── Component ───────────────────────────────────────────────────────────────

const AnalystDashboard: React.FC = () => {
  const { user } = useAuth();
  const { can } = useRole();

  // Transcript state
  const [transcriptSearch, setTranscriptSearch] = useState('');
  const [speakerFilter, setSpeakerFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');

  // Log state
  const [logTypeFilter, setLogTypeFilter] = useState('all');

  // Report state
  const [reports, setReports] = useState<Report[]>(MOCK_REPORTS);

  // ── Derived stats ──
  const transcriptsToday = MOCK_TRANSCRIPTS.length;
  const logsReviewed = MOCK_LOGS.length;
  const reportsGenerated = reports.filter(r => r.status === 'ready').length;
  const activeStreams = 5;

  // ── Filtered transcripts ──
  const speakers = [...new Set(MOCK_TRANSCRIPTS.map(t => t.speaker))];
  const languages = [...new Set(MOCK_TRANSCRIPTS.map(t => t.language))];

  const filteredTranscripts = MOCK_TRANSCRIPTS.filter(t => {
    const matchesSearch = transcriptSearch === '' ||
      t.text.toLowerCase().includes(transcriptSearch.toLowerCase()) ||
      t.speaker.toLowerCase().includes(transcriptSearch.toLowerCase()) ||
      t.id.toLowerCase().includes(transcriptSearch.toLowerCase());
    const matchesSpeaker = speakerFilter === 'all' || t.speaker === speakerFilter;
    const matchesLanguage = languageFilter === 'all' || t.language === languageFilter;
    return matchesSearch && matchesSpeaker && matchesLanguage;
  });

  // ── Filtered logs ──
  const filteredLogs = MOCK_LOGS.filter(l => logTypeFilter === 'all' || l.type === logTypeFilter);

  // ── Handlers ──
  const handleGenerateReport = () => {
    const newReport: Report = {
      id: `RPT-${String(reports.length + 1).padStart(2, '0')}`,
      name: `Daily Summary — ${new Date().toISOString().split('T')[0]}`,
      date: new Date().toISOString().split('T')[0],
      type: 'Daily Summary',
      status: 'generating',
    };
    setReports(prev => [newReport, ...prev]);

    // Simulate generation completing
    setTimeout(() => {
      setReports(prev => prev.map(r => r.id === newReport.id ? { ...r, status: 'ready' as const } : r));
    }, 3000);
  };

  const handleDownloadReport = (report: Report) => {
    console.log('Downloading report:', report.id);
    window.alert(`Download started: ${report.name}`);
  };

  // ── Helpers ──
  const getLogTypeBadge = (type: string) => {
    switch (type) {
      case 'info': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'warning': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'error': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getReportStatusBadge = (status: string) => {
    switch (status) {
      case 'ready': return 'bg-green-500/20 text-green-400';
      case 'generating': return 'bg-yellow-500/20 text-yellow-400';
      case 'failed': return 'bg-red-500/20 text-red-400';
      default: return 'bg-slate-500/20 text-slate-400';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Analyst Dashboard
            </h1>
            <p className="text-slate-400 text-lg">
              Welcome back, {user?.fullName || user?.username} — Transcripts, Logs & Reports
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
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <span className="text-blue-400 text-sm font-medium">Today</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{transcriptsToday}</h3>
          <p className="text-slate-400 font-medium">Transcripts Today</p>
          <p className="text-xs text-slate-500 mt-1">Processed segments</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <Eye className="w-6 h-6 text-white" />
            </div>
            <span className="text-green-400 text-sm font-medium">Reviewed</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{logsReviewed}</h3>
          <p className="text-slate-400 font-medium">Logs Reviewed</p>
          <p className="text-xs text-slate-500 mt-1">Last 24 hours</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <span className="text-purple-400 text-sm font-medium">Completed</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{reportsGenerated}</h3>
          <p className="text-slate-400 font-medium">Reports Generated</p>
          <p className="text-xs text-slate-500 mt-1">Ready for download</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center">
              <Radio className="w-6 h-6 text-white" />
            </div>
            <span className="text-cyan-400 text-sm font-medium">Live</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{activeStreams}</h3>
          <p className="text-slate-400 font-medium">Active Streams</p>
          <p className="text-xs text-slate-500 mt-1">Currently monitored</p>
        </div>
      </div>

      {/* ── Main Content: two-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

        {/* ── Transcript Search Panel (2/3 width) ── */}
        <div className="lg:col-span-2 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-400" />
              Transcript Search
            </h2>
          </div>

          {can('canSearchTranscripts') ? (
            <>
              {/* Search + Filters */}
              <div className="flex flex-col lg:flex-row gap-3 mb-6">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search by keyword, speaker, or ID..."
                    value={transcriptSearch}
                    onChange={e => setTranscriptSearch(e.target.value)}
                    className="pl-10 pr-4 py-2.5 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <select
                  value={speakerFilter}
                  onChange={e => setSpeakerFilter(e.target.value)}
                  className="px-3 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
                >
                  <option value="all">All Speakers</option>
                  {speakers.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select
                  value={languageFilter}
                  onChange={e => setLanguageFilter(e.target.value)}
                  className="px-3 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[130px]"
                >
                  <option value="all">All Languages</option>
                  {languages.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>

              {/* Results table */}
              <div className="overflow-x-auto">
                {filteredTranscripts.length === 0 ? (
                  <div className="text-center py-12">
                    <Search className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-slate-300 mb-2">No transcripts found</h3>
                    <p className="text-slate-500">Try adjusting your search or filters</p>
                  </div>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-700/50">
                        <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-3">Timestamp</th>
                        <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-3">Speaker</th>
                        <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-3">Text</th>
                        <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-3">Duration</th>
                        <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/30">
                      {filteredTranscripts.map(t => (
                        <tr key={t.id} className="hover:bg-slate-700/20 transition-colors">
                          <td className="py-3 px-3">
                            <div className="text-sm text-white font-medium">{new Date(t.timestamp).toLocaleTimeString()}</div>
                            <div className="text-xs text-slate-500">{t.streamId}</div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-700/50 text-slate-300 border border-slate-600/30">
                              {t.speaker}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <p className="text-sm text-slate-300 max-w-md truncate" title={t.text}>{t.text}</p>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1 text-sm text-slate-400">
                              <Clock className="w-3.5 h-3.5" />
                              {t.duration}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              onClick={() => window.alert(`Full transcript:\n\n[${t.speaker}] ${t.text}`)}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-blue-300 rounded-lg transition-all duration-200 border border-blue-500/30 text-xs font-medium"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <AlertTriangle className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">Access Restricted</h3>
              <p className="text-slate-500">You do not have permission to search transcripts</p>
            </div>
          )}
        </div>

        {/* ── System Logs Panel (1/3 width) ── */}
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-green-400" />
              System Logs
            </h2>
            <select
              value={logTypeFilter}
              onChange={e => setLogTypeFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[480px] flex-1 pr-1">
            {filteredLogs.map(log => (
              <div
                key={log.id}
                className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-3 hover:bg-slate-700/50 transition-all duration-200"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getLogTypeBadge(log.type)}`}>
                    {log.type.toUpperCase()}
                  </span>
                  <span className="text-xs text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{log.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Reports Panel (full width) ── */}
      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-purple-400" />
            Reports
          </h2>
          {can('canGenerateReport') && (
            <button
              onClick={handleGenerateReport}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-blue-300 rounded-xl transition-all duration-200 border border-blue-500/30 text-sm font-medium"
            >
              <BarChart3 className="w-4 h-4" />
              Generate Report
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-4">Report Name</th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-4">Date</th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-4">Type</th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-4">Status</th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {reports.map(report => (
                <tr key={report.id} className="hover:bg-slate-700/20 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-gradient-to-br from-purple-500/20 to-purple-600/20 rounded-lg flex items-center justify-center border border-purple-500/30">
                        <FileText className="w-4 h-4 text-purple-400" />
                      </div>
                      <span className="text-sm font-medium text-white">{report.name}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="text-sm text-slate-400">{new Date(report.date).toLocaleDateString()}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-700/50 text-slate-300 border border-slate-600/30">
                      {report.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getReportStatusBadge(report.status)}`}>
                      {report.status === 'generating' && (
                        <div className="w-3 h-3 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin mr-1.5" />
                      )}
                      {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    {report.status === 'ready' ? (
                      <button
                        onClick={() => handleDownloadReport(report)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 hover:bg-green-500/20 text-green-400 hover:text-green-300 rounded-lg transition-all duration-200 border border-green-500/30 text-xs font-medium"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                    ) : report.status === 'generating' ? (
                      <span className="text-xs text-yellow-400">Processing...</span>
                    ) : (
                      <span className="text-xs text-red-400">Failed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AnalystDashboard;
