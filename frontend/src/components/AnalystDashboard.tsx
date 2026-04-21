import React, { useState, useMemo, useEffect } from 'react';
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
  X,
  Trash2,
  FileDown,
  Filter as FilterIcon
} from 'lucide-react';
import { useRole } from '../hooks/useRole';
import { useAuth } from '../context/AuthContext';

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

type ReportType = 'Daily Summary' | 'Incident Report' | 'Keyword Analysis' | 'Trend Report';

interface Report {
  id: string;
  name: string;
  date: string;
  type: ReportType;
  status: 'ready' | 'generating' | 'failed';
  content?: string;
}

const REPORT_TYPES: ReportType[] = ['Daily Summary', 'Incident Report', 'Keyword Analysis', 'Trend Report'];

const INITIAL_TRANSCRIPTS: Transcript[] = [
  { id: 'TR-001', timestamp: '2026-03-08T09:45:12Z', speaker: 'Speaker A', text: 'Perimeter check complete, all zones clear. Moving to sector 4 for routine inspection...', duration: '0:42', language: 'English', streamId: 'STR-04' },
  { id: 'TR-002', timestamp: '2026-03-08T09:32:08Z', speaker: 'Speaker B', text: 'Detected unusual noise near the east entrance. Requesting backup for verification...', duration: '1:15', language: 'English', streamId: 'STR-02' },
  { id: 'TR-003', timestamp: '2026-03-08T09:18:44Z', speaker: 'Speaker A', text: 'Control room, this is unit 7. Package delivery at gate B confirmed and logged.', duration: '0:28', language: 'English', streamId: 'STR-01' },
  { id: 'TR-004', timestamp: '2026-03-08T08:55:30Z', speaker: 'Speaker C', text: 'Shift handover complete. All systems operational. Three pending items in queue.', duration: '0:55', language: 'English', streamId: 'STR-03' },
  { id: 'TR-005', timestamp: '2026-03-08T08:40:16Z', speaker: 'Speaker B', text: 'Vehicle registration check — plate number matches authorised list. Allowing entry.', duration: '0:33', language: 'English', streamId: 'STR-02' },
  { id: 'TR-006', timestamp: '2026-03-08T08:12:50Z', speaker: 'Speaker D', text: 'Maintenance team requesting access to restricted area C. Awaiting supervisor approval.', duration: '0:48', language: 'Urdu', streamId: 'STR-05' }
];

const INITIAL_LOGS: LogEntry[] = [
  { id: 'LOG-01', timestamp: '2026-03-08T09:50:00Z', type: 'info', message: 'Stream STR-04 reconnected successfully' },
  { id: 'LOG-02', timestamp: '2026-03-08T09:48:22Z', type: 'warning', message: 'High CPU usage on transcription worker node-3 (87%)' },
  { id: 'LOG-03', timestamp: '2026-03-08T09:45:10Z', type: 'info', message: 'Keyword match: "breach" detected on STR-02' },
  { id: 'LOG-04', timestamp: '2026-03-08T09:42:05Z', type: 'error', message: 'Stream STR-06 connection lost — retrying (attempt 3/5)' },
  { id: 'LOG-05', timestamp: '2026-03-08T09:38:33Z', type: 'info', message: 'Daily backup completed — 2.4 GB archived' },
  { id: 'LOG-06', timestamp: '2026-03-08T09:35:18Z', type: 'warning', message: 'Diarization queue depth exceeded threshold (15 pending)' },
  { id: 'LOG-07', timestamp: '2026-03-08T09:30:00Z', type: 'info', message: 'New user session: analyst_patel@hawk-ear.io' },
  { id: 'LOG-08', timestamp: '2026-03-08T09:25:44Z', type: 'info', message: 'Report "Daily Summary 2026-03-07" generated successfully' },
  { id: 'LOG-09', timestamp: '2026-03-08T09:20:12Z', type: 'error', message: 'Failed to process audio chunk — codec unsupported (opus)' },
  { id: 'LOG-10', timestamp: '2026-03-08T09:15:00Z', type: 'info', message: 'System health check passed — all services green' }
];

const INITIAL_REPORTS: Report[] = [
  {
    id: 'RPT-01',
    name: 'Daily Summary — 2026-03-07',
    date: '2026-03-07',
    type: 'Daily Summary',
    status: 'ready',
    content:
      'Daily Summary — 2026-03-07\n\n- 142 transcripts processed across 5 active streams.\n- 8 alerts triggered (2 critical, 3 high, 3 medium). All resolved within SLA.\n- No stream downtime in the past 24 hours.\n- Keyword engine flagged 11 high-confidence hits; 9 confirmed, 2 false positives.'
  },
  {
    id: 'RPT-02',
    name: 'Incident Report — East Entrance Breach',
    date: '2026-03-06',
    type: 'Incident Report',
    status: 'ready',
    content:
      'Incident Report — East Entrance Breach\n\nAt 22:14 on 2026-03-06, motion sensors combined with a keyword hit ("breach") triggered a critical alert at the east entrance. Officer Reyes responded in 4 minutes and confirmed a false alarm caused by maintenance activity.'
  },
  {
    id: 'RPT-03',
    name: 'Keyword Trend Analysis — Week 10',
    date: '2026-03-05',
    type: 'Keyword Analysis',
    status: 'ready',
    content:
      'Keyword Trend Analysis — Week 10\n\nTop keywords this week: breach (23), help (18), emergency (11), threat (7). 12% week-over-week increase in "help" detections concentrated on weekend shifts.'
  },
  {
    id: 'RPT-04',
    name: 'Monthly Trend Report — February 2026',
    date: '2026-03-01',
    type: 'Trend Report',
    status: 'generating'
  }
];

const escapeCSV = (v: unknown): string => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const formatDateSafe = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString();
};

const formatTimeSafe = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString();
};

const formatShortDate = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString();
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

const safeFilename = (name: string): string =>
  name.replace(/[^a-z0-9._-]+/gi, '_').slice(0, 80) || 'report';

const generateReportContent = (type: ReportType, count: number): string => {
  const date = new Date().toISOString().slice(0, 10);
  const time = new Date().toLocaleString();
  const headerLine = `${type} — ${date}\nGenerated at ${time}`;
  switch (type) {
    case 'Daily Summary':
      return `${headerLine}\n\n- ${count} new transcripts today\n- Stream uptime: 99.6%\n- Alerts processed: 12 (3 critical)\n- Average response time: 4.1m`;
    case 'Incident Report':
      return `${headerLine}\n\nSummary of incidents in the reporting window. No unresolved critical incidents. 1 false positive closed.`;
    case 'Keyword Analysis':
      return `${headerLine}\n\nTop keywords: breach (18), help (12), threat (6). Spike detected on "help" between 22:00–02:00.`;
    case 'Trend Report':
      return `${headerLine}\n\nWeek-over-week trend: +7% alert volume, -3% avg response time, +12% resolved incidents.`;
    default:
      return headerLine;
  }
};

const AnalystDashboard: React.FC = () => {
  const { user } = useAuth();
  const { can } = useRole();

  const [transcripts] = useState<Transcript[]>(INITIAL_TRANSCRIPTS);
  const [logs] = useState<LogEntry[]>(INITIAL_LOGS);
  const [reports, setReports] = useState<Report[]>(INITIAL_REPORTS);

  const [transcriptSearch, setTranscriptSearch] = useState('');
  const [speakerFilter, setSpeakerFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');

  const [logTypeFilter, setLogTypeFilter] = useState('all');
  const [logSearch, setLogSearch] = useState('');

  const [reportType, setReportType] = useState<ReportType>('Daily Summary');

  const [viewingTranscript, setViewingTranscript] = useState<Transcript | null>(null);
  const [viewingReport, setViewingReport] = useState<Report | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Report | null>(null);

  const [toast, setToast] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null);

  const flash = (kind: 'success' | 'error' | 'info', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    if (!viewingTranscript && !viewingReport && !deleteTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewingTranscript(null);
        setViewingReport(null);
        setDeleteTarget(null);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [viewingTranscript, viewingReport, deleteTarget]);

  // Derived
  const speakers = useMemo(
    () => Array.from(new Set(transcripts.map((t) => t.speaker))).sort(),
    [transcripts]
  );
  const languages = useMemo(
    () => Array.from(new Set(transcripts.map((t) => t.language))).sort(),
    [transcripts]
  );
  const activeStreams = useMemo(
    () => new Set(transcripts.map((t) => t.streamId)).size,
    [transcripts]
  );

  const filteredTranscripts = useMemo(() => {
    const q = transcriptSearch.trim().toLowerCase();
    return transcripts.filter((t) => {
      const matchesSearch =
        q === '' ||
        t.text.toLowerCase().includes(q) ||
        t.speaker.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.streamId.toLowerCase().includes(q);
      const matchesSpeaker = speakerFilter === 'all' || t.speaker === speakerFilter;
      const matchesLanguage = languageFilter === 'all' || t.language === languageFilter;
      return matchesSearch && matchesSpeaker && matchesLanguage;
    });
  }, [transcripts, transcriptSearch, speakerFilter, languageFilter]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((l) => {
      const matchesType = logTypeFilter === 'all' || l.type === logTypeFilter;
      const matchesSearch =
        q === '' || l.message.toLowerCase().includes(q) || l.id.toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [logs, logTypeFilter, logSearch]);

  const reportsGenerated = reports.filter((r) => r.status === 'ready').length;

  const hasTranscriptFilters =
    transcriptSearch !== '' || speakerFilter !== 'all' || languageFilter !== 'all';
  const hasLogFilters = logTypeFilter !== 'all' || logSearch !== '';
  const hasAnyFilters = hasTranscriptFilters || hasLogFilters;

  // Handlers
  const clearTranscriptFilters = () => {
    setTranscriptSearch('');
    setSpeakerFilter('all');
    setLanguageFilter('all');
  };

  const clearLogFilters = () => {
    setLogTypeFilter('all');
    setLogSearch('');
  };

  const clearAllFilters = () => {
    clearTranscriptFilters();
    clearLogFilters();
    flash('info', 'All filters cleared');
  };

  const handleGenerateReport = () => {
    const nextNum = reports.length + 1;
    const today = new Date().toISOString().slice(0, 10);
    const newReport: Report = {
      id: `RPT-${Date.now().toString(36).toUpperCase()}-${String(nextNum).padStart(2, '0')}`,
      name: `${reportType} — ${today}`,
      date: today,
      type: reportType,
      status: 'generating'
    };
    setReports((prev) => [newReport, ...prev]);
    flash('info', `Generating ${reportType}...`);

    window.setTimeout(() => {
      setReports((prev) =>
        prev.map((r) =>
          r.id === newReport.id
            ? {
                ...r,
                status: 'ready',
                content: generateReportContent(reportType, transcripts.length)
              }
            : r
        )
      );
      flash('success', `${reportType} ready`);
    }, 2000);
  };

  const handleDownloadReportTxt = (report: Report) => {
    if (report.status !== 'ready') {
      flash('error', 'Report is not ready yet');
      return;
    }
    const header = `# ${report.name}\n# Type: ${report.type} | Date: ${report.date}\n\n`;
    const content = report.content || 'No content available for this report.';
    downloadBlob(header + content, 'text/plain;charset=utf-8;', `${safeFilename(report.name)}.txt`);
    flash('success', 'Downloaded TXT');
  };

  const handleDownloadReportCsv = (report: Report) => {
    if (report.status !== 'ready') {
      flash('error', 'Report is not ready yet');
      return;
    }
    const rows = [
      ['field', 'value'],
      ['id', report.id],
      ['name', report.name],
      ['type', report.type],
      ['date', report.date],
      ['status', report.status],
      ['content', report.content || '']
    ];
    const csv = rows.map((r) => r.map(escapeCSV).join(',')).join('\n');
    downloadBlob(csv, 'text/csv;charset=utf-8;', `${safeFilename(report.name)}.csv`);
    flash('success', 'Downloaded CSV');
  };

  const confirmDeleteReport = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.name;
    setReports((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    if (viewingReport?.id === deleteTarget.id) setViewingReport(null);
    setDeleteTarget(null);
    flash('success', `Deleted "${name}"`);
  };

  const exportLogsCsv = () => {
    if (filteredLogs.length === 0) {
      flash('error', 'No logs to export');
      return;
    }
    const headers = ['id', 'timestamp', 'type', 'message'];
    const rows = filteredLogs.map((l) => [l.id, l.timestamp, l.type, l.message].map(escapeCSV).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const ts = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    downloadBlob(csv, 'text/csv;charset=utf-8;', `system_logs_${ts}.csv`);
    flash('success', `Exported ${filteredLogs.length} logs`);
  };

  const exportTranscriptsCsv = () => {
    if (filteredTranscripts.length === 0) {
      flash('error', 'No transcripts to export');
      return;
    }
    const headers = ['id', 'timestamp', 'speaker', 'language', 'duration', 'streamId', 'text'];
    const rows = filteredTranscripts.map((t) =>
      [t.id, t.timestamp, t.speaker, t.language, t.duration, t.streamId, t.text].map(escapeCSV).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const ts = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    downloadBlob(csv, 'text/csv;charset=utf-8;', `transcripts_${ts}.csv`);
    flash('success', `Exported ${filteredTranscripts.length} transcripts`);
  };

  const getLogTypeBadge = (type: string) => {
    switch (type) {
      case 'info':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'error':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getReportStatusBadge = (status: string) => {
    switch (status) {
      case 'ready':
        return 'bg-green-500/20 text-green-400';
      case 'generating':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'failed':
        return 'bg-red-500/20 text-red-400';
      default:
        return 'bg-slate-500/20 text-slate-400';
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
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Analyst Dashboard
            </h1>
            <p className="text-slate-400 text-lg">
              Welcome back, {user?.fullName || user?.username || 'Analyst'} — Transcripts, Logs &amp; Reports
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {hasAnyFilters && (
              <button
                onClick={clearAllFilters}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white border border-slate-600/40 rounded-xl text-sm font-medium transition-colors"
              >
                <FilterIcon className="w-4 h-4" />
                Clear All Filters
              </button>
            )}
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
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <span className="text-blue-400 text-sm font-medium">Today</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{transcripts.length}</h3>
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
          <h3 className="text-3xl font-bold text-white mb-1">{logs.length}</h3>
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

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Transcripts (2/3) */}
        <div className="lg:col-span-2 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-400" />
              Transcript Search
              <span className="text-sm font-normal text-slate-400">
                ({filteredTranscripts.length}/{transcripts.length})
              </span>
            </h2>
            {can('canSearchTranscripts') && (
              <button
                onClick={exportTranscriptsCsv}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 rounded-lg text-xs font-medium border border-blue-500/30 transition-colors"
              >
                <FileDown className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
          </div>

          {can('canSearchTranscripts') ? (
            <>
              <div className="flex flex-col lg:flex-row gap-3 mb-6">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search by keyword, speaker, ID, or stream..."
                    value={transcriptSearch}
                    onChange={(e) => setTranscriptSearch(e.target.value)}
                    className="pl-10 pr-4 py-2.5 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <select
                  value={speakerFilter}
                  onChange={(e) => setSpeakerFilter(e.target.value)}
                  className="px-3 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
                >
                  <option value="all">All Speakers</option>
                  {speakers.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={languageFilter}
                  onChange={(e) => setLanguageFilter(e.target.value)}
                  className="px-3 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[130px]"
                >
                  <option value="all">All Languages</option>
                  {languages.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                {hasTranscriptFilters && (
                  <button
                    onClick={clearTranscriptFilters}
                    className="px-3 py-2.5 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl text-sm border border-slate-600/40 transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>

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
                      {filteredTranscripts.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-700/20 transition-colors">
                          <td className="py-3 px-3">
                            <div className="text-sm text-white font-medium">{formatTimeSafe(t.timestamp)}</div>
                            <div className="text-xs text-slate-500">{t.streamId}</div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-700/50 text-slate-300 border border-slate-600/30">
                              {t.speaker}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <p className="text-sm text-slate-300 max-w-md truncate" title={t.text}>
                              {t.text}
                            </p>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1 text-sm text-slate-400">
                              <Clock className="w-3.5 h-3.5" />
                              {t.duration}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              onClick={() => setViewingTranscript(t)}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-blue-300 rounded-lg transition-all border border-blue-500/30 text-xs font-medium"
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

        {/* Logs (1/3) */}
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl flex flex-col">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-green-400" />
              System Logs
              <span className="text-sm font-normal text-slate-400">
                ({filteredLogs.length}/{logs.length})
              </span>
            </h2>
            <button
              onClick={exportLogsCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 hover:bg-green-500/20 text-green-300 rounded-lg text-xs font-medium border border-green-500/30 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          <div className="flex flex-col gap-2 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
              <input
                type="text"
                placeholder="Search logs..."
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="pl-9 pr-3 py-2 w-full bg-slate-700/50 border border-slate-600/50 rounded-lg text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={logTypeFilter}
                onChange={(e) => setLogTypeFilter(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Types</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
              </select>
              {hasLogFilters && (
                <button
                  onClick={clearLogFilters}
                  className="px-3 py-1.5 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-lg text-xs border border-slate-600/40 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[480px] flex-1 pr-1">
            {filteredLogs.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm">No logs match current filters</div>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-3 hover:bg-slate-700/50 transition-all"
                >
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getLogTypeBadge(
                        log.type
                      )}`}
                    >
                      {log.type.toUpperCase()}
                    </span>
                    <span className="text-xs text-slate-500">{formatTimeSafe(log.timestamp)}</span>
                    <span className="text-[10px] text-slate-600 font-mono ml-auto">{log.id}</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{log.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Reports */}
      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-purple-400" />
            Reports
            <span className="text-sm font-normal text-slate-400">({reports.length})</span>
          </h2>
          {can('canGenerateReport') && (
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as ReportType)}
                className="px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {REPORT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <button
                onClick={handleGenerateReport}
                className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-blue-300 rounded-xl border border-blue-500/30 text-sm font-medium transition-colors"
              >
                <BarChart3 className="w-4 h-4" />
                Generate Report
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          {reports.length === 0 ? (
            <div className="text-center py-12">
              <BarChart3 className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">No reports yet</h3>
              <p className="text-slate-500">Generate your first report to get started</p>
            </div>
          ) : (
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
                {reports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-700/20 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-purple-500/20 to-purple-600/20 rounded-lg flex items-center justify-center border border-purple-500/30">
                          <FileText className="w-4 h-4 text-purple-400" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-medium text-white block truncate max-w-xs">
                            {report.name}
                          </span>
                          <span className="text-xs text-slate-500 font-mono">{report.id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-sm text-slate-400">{formatShortDate(report.date)}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-700/50 text-slate-300 border border-slate-600/30">
                        {report.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getReportStatusBadge(
                          report.status
                        )}`}
                      >
                        {report.status === 'generating' && (
                          <div className="w-3 h-3 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin mr-1.5" />
                        )}
                        {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {report.status === 'ready' ? (
                          <>
                            <button
                              onClick={() => setViewingReport(report)}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-600/30 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-lg border border-slate-500/30 text-xs font-medium transition-colors"
                              title="View report"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                            <button
                              onClick={() => handleDownloadReportTxt(report)}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-green-500/10 hover:bg-green-500/20 text-green-300 rounded-lg border border-green-500/30 text-xs font-medium transition-colors"
                              title="Download TXT"
                            >
                              <Download className="w-3.5 h-3.5" />
                              TXT
                            </button>
                            <button
                              onClick={() => handleDownloadReportCsv(report)}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 rounded-lg border border-cyan-500/30 text-xs font-medium transition-colors"
                              title="Download CSV"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              CSV
                            </button>
                          </>
                        ) : report.status === 'generating' ? (
                          <span className="text-xs text-yellow-400">Processing...</span>
                        ) : (
                          <span className="text-xs text-red-400">Failed</span>
                        )}
                        <button
                          onClick={() => setDeleteTarget(report)}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-300 rounded-lg border border-red-500/30 text-xs font-medium transition-colors"
                          title="Delete report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Transcript viewer modal */}
      {viewingTranscript && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setViewingTranscript(null)}
        >
          <div
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between p-6 border-b border-slate-700 gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className="text-sm text-slate-500 font-mono">{viewingTranscript.id}</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-700/50 text-slate-300 border border-slate-600/30">
                    {viewingTranscript.speaker}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-500/20 text-blue-300">
                    {viewingTranscript.language}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white">Transcript Details</h2>
              </div>
              <button
                onClick={() => setViewingTranscript(null)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500 uppercase mb-1">Stream</p>
                  <p className="text-slate-200 font-mono">{viewingTranscript.streamId}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase mb-1">Duration</p>
                  <p className="text-slate-200">{viewingTranscript.duration}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-500 uppercase mb-1">Timestamp</p>
                  <p className="text-slate-200">{formatDateSafe(viewingTranscript.timestamp)}</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase mb-2">Transcript</p>
                <div className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-4">
                  <p className="text-slate-100 leading-relaxed">{viewingTranscript.text}</p>
                </div>
              </div>
            </div>
            <div className="flex justify-end p-6 border-t border-slate-700">
              <button
                onClick={() => setViewingTranscript(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report viewer modal */}
      {viewingReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setViewingReport(null)}
        >
          <div
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between p-6 border-b border-slate-700 gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className="text-sm text-slate-500 font-mono">{viewingReport.id}</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300">
                    {viewingReport.type}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getReportStatusBadge(
                      viewingReport.status
                    )}`}
                  >
                    {viewingReport.status.charAt(0).toUpperCase() + viewingReport.status.slice(1)}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white">{viewingReport.name}</h2>
                <p className="text-sm text-slate-400">{formatShortDate(viewingReport.date)}</p>
              </div>
              <button
                onClick={() => setViewingReport(null)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <pre className="bg-slate-700/30 border border-slate-600/30 rounded-lg p-4 text-slate-100 text-sm whitespace-pre-wrap leading-relaxed">
                {viewingReport.content || 'No content available for this report.'}
              </pre>
            </div>
            <div className="flex justify-end gap-2 p-6 border-t border-slate-700 flex-wrap">
              <button
                onClick={() => handleDownloadReportTxt(viewingReport)}
                className="flex items-center gap-2 px-3 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-300 rounded-xl border border-green-500/30 text-sm font-medium transition-colors"
              >
                <Download className="w-4 h-4" />
                TXT
              </button>
              <button
                onClick={() => handleDownloadReportCsv(viewingReport)}
                className="flex items-center gap-2 px-3 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 rounded-xl border border-cyan-500/30 text-sm font-medium transition-colors"
              >
                <FileDown className="w-4 h-4" />
                CSV
              </button>
              <button
                onClick={() => setViewingReport(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-white text-center mb-2">Delete Report</h3>
            <p className="text-slate-400 text-center mb-6">
              Delete <span className="text-white font-semibold">{deleteTarget.name}</span>? This cannot be
              undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteReport}
                className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalystDashboard;
