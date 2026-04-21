import React, { useState, useMemo } from 'react';
import {
  Radio,
  Camera,
  Mic,
  Play,
  Square,
  Trash2,
  Eye,
  Plus,
  Edit3,
  Download,
  Monitor,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Zap,
  Search,
  X,
  RefreshCw
} from 'lucide-react';

type StreamSource = 'websocket' | 'rtsp' | 'http' | 'file';
type StreamStatus = 'active' | 'stopped' | 'error' | 'reconnecting' | 'maintenance';

interface HealthMetrics {
  errorCount: number;
  dataReceivedBytes: number;
  averageLatencyMs: number;
  lastActivity: string;
  totalUptimeSeconds: number;
}

interface StreamMetadata {
  cameraName: string;
  location: string;
  sampleRate: number;
  channels: number;
  bitDepth: number;
  codec: string;
  url: string;
}

interface AudioStream {
  streamId: string;
  deviceId: string;
  source: StreamSource;
  status: StreamStatus;
  metadata: StreamMetadata;
  healthMetrics: HealthMetrics;
  createdAt: string;
  updatedAt: string;
}

interface StreamFormState {
  deviceId: string;
  source: StreamSource;
  cameraName: string;
  location: string;
  url: string;
  sampleRate: number;
  channels: number;
  bitDepth: number;
  codec: string;
  status: StreamStatus;
}

const INITIAL_FORM: StreamFormState = {
  deviceId: '',
  source: 'rtsp',
  cameraName: '',
  location: '',
  url: '',
  sampleRate: 48000,
  channels: 2,
  bitDepth: 16,
  codec: 'AAC',
  status: 'stopped'
};

const MOCK_STREAMS: AudioStream[] = [
  {
    streamId: 'strm-001',
    deviceId: 'cam-lobby-01',
    source: 'rtsp',
    status: 'active',
    metadata: {
      cameraName: 'Lobby North Camera',
      location: 'HQ · Ground Floor',
      sampleRate: 48000,
      channels: 2,
      bitDepth: 16,
      codec: 'AAC',
      url: 'rtsp://10.0.12.41:554/stream1'
    },
    healthMetrics: {
      errorCount: 0,
      dataReceivedBytes: 418 * 1024 * 1024,
      averageLatencyMs: 42,
      lastActivity: '2026-04-18T11:42:00Z',
      totalUptimeSeconds: 86400 * 12
    },
    createdAt: '2025-10-04T09:00:00Z',
    updatedAt: '2026-04-18T11:42:00Z'
  },
  {
    streamId: 'strm-002',
    deviceId: 'mic-meeting-03',
    source: 'websocket',
    status: 'active',
    metadata: {
      cameraName: 'Conference Room B Mic',
      location: 'HQ · 4th Floor',
      sampleRate: 44100,
      channels: 1,
      bitDepth: 16,
      codec: 'Opus',
      url: 'wss://stream.hawkear.local/mic-03'
    },
    healthMetrics: {
      errorCount: 2,
      dataReceivedBytes: 87 * 1024 * 1024,
      averageLatencyMs: 118,
      lastActivity: '2026-04-18T11:40:00Z',
      totalUptimeSeconds: 86400 * 3
    },
    createdAt: '2026-02-01T09:00:00Z',
    updatedAt: '2026-04-18T11:40:00Z'
  },
  {
    streamId: 'strm-003',
    deviceId: 'cam-dock-07',
    source: 'rtsp',
    status: 'error',
    metadata: {
      cameraName: 'Loading Dock Camera 7',
      location: 'Warehouse · Bay 7',
      sampleRate: 48000,
      channels: 2,
      bitDepth: 16,
      codec: 'AAC',
      url: 'rtsp://10.0.18.102:554/stream1'
    },
    healthMetrics: {
      errorCount: 47,
      dataReceivedBytes: 0,
      averageLatencyMs: 0,
      lastActivity: '2026-04-18T07:10:00Z',
      totalUptimeSeconds: 0
    },
    createdAt: '2025-08-15T09:00:00Z',
    updatedAt: '2026-04-18T07:10:00Z'
  },
  {
    streamId: 'strm-004',
    deviceId: 'mic-garage-01',
    source: 'websocket',
    status: 'stopped',
    metadata: {
      cameraName: 'Parking Garage Mic',
      location: 'Garage · Level B2',
      sampleRate: 44100,
      channels: 1,
      bitDepth: 16,
      codec: 'Opus',
      url: 'wss://stream.hawkear.local/mic-garage-01'
    },
    healthMetrics: {
      errorCount: 0,
      dataReceivedBytes: 14 * 1024 * 1024,
      averageLatencyMs: 96,
      lastActivity: '2026-04-15T22:00:00Z',
      totalUptimeSeconds: 86400 * 1
    },
    createdAt: '2026-03-10T09:00:00Z',
    updatedAt: '2026-04-15T22:00:00Z'
  },
  {
    streamId: 'strm-005',
    deviceId: 'cam-rooftop-02',
    source: 'rtsp',
    status: 'reconnecting',
    metadata: {
      cameraName: 'Rooftop Camera 2',
      location: 'HQ · Roof',
      sampleRate: 48000,
      channels: 2,
      bitDepth: 16,
      codec: 'AAC',
      url: 'rtsp://10.0.12.77:554/stream1'
    },
    healthMetrics: {
      errorCount: 6,
      dataReceivedBytes: 52 * 1024 * 1024,
      averageLatencyMs: 240,
      lastActivity: '2026-04-18T11:35:00Z',
      totalUptimeSeconds: 86400 * 5
    },
    createdAt: '2025-12-20T09:00:00Z',
    updatedAt: '2026-04-18T11:35:00Z'
  }
];

const StreamManager: React.FC = () => {
  const [streams, setStreams] = useState<AudioStream[]>(MOCK_STREAMS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<StreamFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState('');

  const [viewingStream, setViewingStream] = useState<AudioStream | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AudioStream | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const flash = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 2500);
  };

  const filteredStreams = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return streams.filter((s) => {
      const matchesSearch =
        q === '' ||
        s.deviceId.toLowerCase().includes(q) ||
        s.streamId.toLowerCase().includes(q) ||
        s.metadata.cameraName.toLowerCase().includes(q) ||
        s.metadata.location.toLowerCase().includes(q) ||
        s.metadata.url.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchesType = typeFilter === 'all' || s.source === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [streams, searchTerm, statusFilter, typeFilter]);

  const streamStats = useMemo(
    () => ({
      total: streams.length,
      active: streams.filter((s) => s.status === 'active').length,
      stopped: streams.filter((s) => s.status === 'stopped').length,
      errors: streams.filter((s) => s.status === 'error').length,
      rtsp: streams.filter((s) => s.source === 'rtsp').length,
      websocket: streams.filter((s) => s.source === 'websocket').length
    }),
    [streams]
  );

  const activePct = streamStats.total > 0 ? Math.round((streamStats.active / streamStats.total) * 100) : 0;

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'stopped':
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
      case 'error':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'reconnecting':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'maintenance':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getStatusIconBg = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-gradient-to-r from-green-500 to-emerald-500';
      case 'stopped':
        return 'bg-gradient-to-r from-slate-500 to-slate-600';
      case 'error':
        return 'bg-gradient-to-r from-red-500 to-pink-500';
      case 'reconnecting':
        return 'bg-gradient-to-r from-yellow-500 to-orange-500';
      case 'maintenance':
        return 'bg-gradient-to-r from-blue-500 to-cyan-500';
      default:
        return 'bg-gradient-to-r from-slate-500 to-slate-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4" />;
      case 'stopped':
        return <XCircle className="w-4 h-4" />;
      case 'error':
        return <AlertTriangle className="w-4 h-4" />;
      case 'reconnecting':
      case 'maintenance':
        return <Clock className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getTypeIcon = (source: string) => {
    switch (source) {
      case 'rtsp':
        return <Camera className="w-5 h-5 text-white" />;
      case 'websocket':
        return <Mic className="w-5 h-5 text-white" />;
      case 'http':
        return <Radio className="w-5 h-5 text-white" />;
      default:
        return <Monitor className="w-5 h-5 text-white" />;
    }
  };

  const getTypeColor = (source: string) => {
    switch (source) {
      case 'rtsp':
        return 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white';
      case 'websocket':
        return 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white';
      case 'http':
        return 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white';
      case 'file':
        return 'bg-gradient-to-r from-amber-500 to-orange-500 text-white';
      default:
        return 'bg-slate-500 text-white';
    }
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
    setFormError('');
  };

  const openCreateModal = () => {
    resetForm();
    setModalMode('create');
    setModalOpen(true);
  };

  const openEditModal = (s: AudioStream) => {
    setEditingId(s.streamId);
    setForm({
      deviceId: s.deviceId,
      source: s.source,
      cameraName: s.metadata.cameraName,
      location: s.metadata.location,
      url: s.metadata.url,
      sampleRate: s.metadata.sampleRate,
      channels: s.metadata.channels,
      bitDepth: s.metadata.bitDepth,
      codec: s.metadata.codec,
      status: s.status
    });
    setFormError('');
    setModalMode('edit');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    resetForm();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const deviceId = form.deviceId.trim();
    const cameraName = form.cameraName.trim();
    const url = form.url.trim();

    if (!deviceId) return setFormError('Device ID is required.');
    if (!cameraName) return setFormError('Stream name is required.');
    if (!url) return setFormError('Stream URL is required.');
    if (form.sampleRate <= 0) return setFormError('Sample rate must be positive.');
    if (form.channels <= 0) return setFormError('Channels must be positive.');

    const duplicate = streams.some(
      (s) =>
        s.deviceId.toLowerCase() === deviceId.toLowerCase() &&
        (modalMode === 'create' || s.streamId !== editingId)
    );
    if (duplicate) return setFormError('A stream with this Device ID already exists.');

    const now = new Date().toISOString();

    if (modalMode === 'create') {
      const newStream: AudioStream = {
        streamId: `strm-${Date.now().toString(36)}`,
        deviceId,
        source: form.source,
        status: form.status,
        metadata: {
          cameraName,
          location: form.location.trim(),
          url,
          sampleRate: form.sampleRate,
          channels: form.channels,
          bitDepth: form.bitDepth,
          codec: form.codec.trim() || 'AAC'
        },
        healthMetrics: {
          errorCount: 0,
          dataReceivedBytes: 0,
          averageLatencyMs: 0,
          lastActivity: now,
          totalUptimeSeconds: 0
        },
        createdAt: now,
        updatedAt: now
      };
      setStreams((prev) => [newStream, ...prev]);
      flash('success', `Stream "${cameraName}" added`);
    } else if (editingId) {
      setStreams((prev) =>
        prev.map((s) =>
          s.streamId === editingId
            ? {
                ...s,
                deviceId,
                source: form.source,
                status: form.status,
                metadata: {
                  ...s.metadata,
                  cameraName,
                  location: form.location.trim(),
                  url,
                  sampleRate: form.sampleRate,
                  channels: form.channels,
                  bitDepth: form.bitDepth,
                  codec: form.codec.trim() || s.metadata.codec
                },
                updatedAt: now
              }
            : s
        )
      );
      flash('success', 'Stream updated');
    }

    closeModal();
  };

  const handleStart = (s: AudioStream) => {
    const now = new Date().toISOString();
    setStreams((prev) =>
      prev.map((x) =>
        x.streamId === s.streamId
          ? {
              ...x,
              status: 'active',
              updatedAt: now,
              healthMetrics: { ...x.healthMetrics, lastActivity: now }
            }
          : x
      )
    );
    flash('success', `Started ${s.metadata.cameraName}`);
  };

  const handleStop = (s: AudioStream) => {
    const now = new Date().toISOString();
    setStreams((prev) =>
      prev.map((x) => (x.streamId === s.streamId ? { ...x, status: 'stopped', updatedAt: now } : x))
    );
    flash('success', `Stopped ${s.metadata.cameraName}`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.metadata.cameraName;
    setStreams((prev) => prev.filter((s) => s.streamId !== deleteTarget.streamId));
    setDeleteTarget(null);
    flash('success', `Deleted "${name}"`);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setTypeFilter('all');
  };

  const handleExportCSV = () => {
    if (filteredStreams.length === 0) {
      flash('error', 'No streams to export');
      return;
    }
    const headers = [
      'streamId',
      'deviceId',
      'source',
      'status',
      'cameraName',
      'location',
      'url',
      'sampleRate',
      'channels',
      'bitDepth',
      'codec',
      'errorCount',
      'dataReceivedBytes',
      'averageLatencyMs',
      'lastActivity',
      'createdAt',
      'updatedAt'
    ];
    const escape = (v: unknown) => {
      const s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = filteredStreams.map((s) =>
      [
        s.streamId,
        s.deviceId,
        s.source,
        s.status,
        s.metadata.cameraName,
        s.metadata.location,
        s.metadata.url,
        s.metadata.sampleRate,
        s.metadata.channels,
        s.metadata.bitDepth,
        s.metadata.codec,
        s.healthMetrics.errorCount,
        s.healthMetrics.dataReceivedBytes,
        s.healthMetrics.averageLatencyMs,
        s.healthMetrics.lastActivity,
        s.createdAt,
        s.updatedAt
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `streams_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(link);
    flash('success', `Exported ${filteredStreams.length} stream(s)`);
  };

  const formatBytes = (bytes: number) => {
    if (bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
  };

  const formatUptime = (seconds: number) => {
    if (!seconds) return '—';
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    return d > 0 ? `${d}d ${h}h` : `${h}h`;
  };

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
              Stream Management
            </h1>
            <p className="text-slate-400 text-lg">Audio Surveillance Control — Real-time Stream Monitoring</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-blue-500/25"
            >
              <Plus className="w-5 h-5" />
              Add Stream
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/30"
            >
              <Download className="w-5 h-5" />
              Export CSV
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
              <Radio className="w-6 h-6 text-white" />
            </div>
            <div className="text-blue-400 text-sm font-medium">All streams</div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{streamStats.total}</h3>
          <p className="text-slate-400 font-medium">Total Streams</p>
          <p className="text-xs text-slate-500 mt-1">Configured endpoints</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <div className="text-green-400 text-sm font-medium">{activePct}% active</div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{streamStats.active}</h3>
          <p className="text-slate-400 font-medium">Active Streams</p>
          <p className="text-xs text-slate-500 mt-1">Currently live</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
              <XCircle className="w-6 h-6 text-white" />
            </div>
            <div className="text-red-400 text-sm font-medium">
              {streamStats.errors > 0 ? 'Action needed' : 'All clear'}
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{streamStats.errors}</h3>
          <p className="text-slate-400 font-medium">Error Streams</p>
          <p className="text-xs text-slate-500 mt-1">Need attention</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{streamStats.rtsp + streamStats.websocket}</h3>
          <p className="text-slate-400 font-medium">Stream Sources</p>
          <p className="text-xs text-slate-500 mt-1">
            {streamStats.rtsp} RTSP · {streamStats.websocket} WebSocket
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search streams by name, device ID, location, or URL..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-4 flex-wrap">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="stopped">Stopped</option>
              <option value="error">Error</option>
              <option value="reconnecting">Reconnecting</option>
              <option value="maintenance">Maintenance</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
            >
              <option value="all">All Types</option>
              <option value="rtsp">RTSP</option>
              <option value="websocket">WebSocket</option>
              <option value="http">HTTP</option>
              <option value="file">File</option>
            </select>
          </div>
        </div>

        {/* Streams List */}
        <div className="grid gap-4">
          {filteredStreams.length === 0 ? (
            <div className="text-center py-12">
              <Radio className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">No streams found</h3>
              <p className="text-slate-500">
                {streams.length === 0
                  ? 'No streams yet. Click "Add Stream" to create one.'
                  : 'Try adjusting your search filters.'}
              </p>
            </div>
          ) : (
            filteredStreams.map((stream) => (
              <div
                key={stream.streamId}
                className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-6 hover:bg-slate-700/50 transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${getStatusIconBg(stream.status)}`}
                    >
                      {getTypeIcon(stream.source)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h3 className="text-xl font-bold text-white truncate">{stream.metadata.cameraName}</h3>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadgeColor(stream.status)}`}
                        >
                          {getStatusIcon(stream.status)}
                          <span className="ml-1">{stream.status.toUpperCase()}</span>
                        </span>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getTypeColor(stream.source)}`}>
                          {stream.source.toUpperCase()}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-slate-400">Device ID</span>
                          <div className="text-white font-semibold">{stream.deviceId}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Location</span>
                          <div className="text-white font-semibold">{stream.metadata.location || 'Unknown'}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Sample Rate</span>
                          <div className="text-white font-semibold">{stream.metadata.sampleRate} Hz</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Channels</span>
                          <div className="text-white font-semibold">
                            {stream.metadata.channels} · {stream.metadata.codec}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-600/30">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                          <div>
                            <span className="text-slate-400">Errors</span>
                            <div
                              className={`font-semibold ${stream.healthMetrics.errorCount > 0 ? 'text-red-400' : 'text-slate-300'}`}
                            >
                              {stream.healthMetrics.errorCount}
                            </div>
                          </div>
                          <div>
                            <span className="text-slate-400">Data Received</span>
                            <div className="text-green-400 font-semibold">
                              {formatBytes(stream.healthMetrics.dataReceivedBytes)}
                            </div>
                          </div>
                          <div>
                            <span className="text-slate-400">Avg Latency</span>
                            <div className="text-blue-400 font-semibold">
                              {stream.healthMetrics.averageLatencyMs}ms
                            </div>
                          </div>
                          <div>
                            <span className="text-slate-400">Uptime</span>
                            <div className="text-slate-300 font-semibold">
                              {formatUptime(stream.healthMetrics.totalUptimeSeconds)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {stream.status === 'active' ? (
                      <button
                        onClick={() => handleStop(stream)}
                        className="p-2 text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-xl transition-all duration-200"
                        title="Stop Stream"
                      >
                        <Square className="w-5 h-5" />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStart(stream)}
                        className="p-2 text-green-400 bg-green-500/10 hover:bg-green-500/20 rounded-xl transition-all duration-200"
                        title="Start Stream"
                      >
                        <Play className="w-5 h-5" />
                      </button>
                    )}
                    <button
                      onClick={() => openEditModal(stream)}
                      className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all duration-200"
                      title="Edit Stream"
                    >
                      <Edit3 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setViewingStream(stream)}
                      className="p-2 text-slate-400 hover:text-purple-400 hover:bg-purple-500/10 rounded-xl transition-all duration-200"
                      title="View Details"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(stream)}
                      className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200"
                      title="Delete Stream"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={closeModal}
        >
          <form
            onSubmit={handleFormSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between p-6 border-b border-slate-700">
              <h2 className="text-xl font-bold text-white">
                {modalMode === 'create' ? 'Add Stream' : 'Edit Stream'}
              </h2>
              <button type="button" onClick={closeModal} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {formError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-lg p-3 text-sm">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Stream Name *</label>
                  <input
                    type="text"
                    value={form.cameraName}
                    onChange={(e) => setForm({ ...form, cameraName: e.target.value })}
                    placeholder="Lobby North Camera"
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Device ID *</label>
                  <input
                    type="text"
                    value={form.deviceId}
                    onChange={(e) => setForm({ ...form, deviceId: e.target.value })}
                    placeholder="cam-lobby-01"
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Source Type</label>
                  <select
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value as StreamSource })}
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="rtsp">RTSP</option>
                    <option value="websocket">WebSocket</option>
                    <option value="http">HTTP</option>
                    <option value="file">File</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Initial Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as StreamStatus })}
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="stopped">Stopped</option>
                    <option value="active">Active</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="error">Error</option>
                    <option value="reconnecting">Reconnecting</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-1">Stream URL *</label>
                  <input
                    type="text"
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    placeholder="rtsp://10.0.12.41:554/stream1"
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-1">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="HQ · Ground Floor"
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Sample Rate (Hz)</label>
                  <input
                    type="number"
                    value={form.sampleRate}
                    onChange={(e) => setForm({ ...form, sampleRate: Number(e.target.value) })}
                    min={1}
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Channels</label>
                  <input
                    type="number"
                    value={form.channels}
                    onChange={(e) => setForm({ ...form, channels: Number(e.target.value) })}
                    min={1}
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Bit Depth</label>
                  <input
                    type="number"
                    value={form.bitDepth}
                    onChange={(e) => setForm({ ...form, bitDepth: Number(e.target.value) })}
                    min={1}
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Codec</label>
                  <input
                    type="text"
                    value={form.codec}
                    onChange={(e) => setForm({ ...form, codec: e.target.value })}
                    placeholder="AAC"
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-slate-700">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2.5 text-slate-300 hover:text-white bg-slate-700/50 hover:bg-slate-700 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all"
              >
                {modalMode === 'create' ? 'Add Stream' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Details Modal */}
      {viewingStream && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setViewingStream(null)}
        >
          <div
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-slate-700">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${getStatusIconBg(viewingStream.status)}`}
                >
                  {getTypeIcon(viewingStream.source)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{viewingStream.metadata.cameraName}</h2>
                  <p className="text-slate-400 text-sm">{viewingStream.streamId}</p>
                </div>
              </div>
              <button onClick={() => setViewingStream(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadgeColor(viewingStream.status)}`}
                >
                  {getStatusIcon(viewingStream.status)}
                  <span className="ml-1">{viewingStream.status.toUpperCase()}</span>
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${getTypeColor(viewingStream.source)}`}
                >
                  {viewingStream.source.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Device ID</label>
                    <p className="text-white font-mono">{viewingStream.deviceId}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Location</label>
                    <p className="text-white">{viewingStream.metadata.location || '—'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">URL</label>
                    <p className="text-white font-mono text-sm break-all">{viewingStream.metadata.url}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Codec</label>
                    <p className="text-white">
                      {viewingStream.metadata.codec} · {viewingStream.metadata.channels}ch ·{' '}
                      {viewingStream.metadata.sampleRate}Hz · {viewingStream.metadata.bitDepth}-bit
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Errors</label>
                    <p
                      className={
                        viewingStream.healthMetrics.errorCount > 0 ? 'text-red-400' : 'text-white'
                      }
                    >
                      {viewingStream.healthMetrics.errorCount}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Data Received</label>
                    <p className="text-white">{formatBytes(viewingStream.healthMetrics.dataReceivedBytes)}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Average Latency</label>
                    <p className="text-white">{viewingStream.healthMetrics.averageLatencyMs}ms</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Total Uptime</label>
                    <p className="text-white">{formatUptime(viewingStream.healthMetrics.totalUptimeSeconds)}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Last Activity</label>
                    <p className="text-white">
                      {new Date(viewingStream.healthMetrics.lastActivity).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-700">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Created</span>
                    <div className="text-white">{new Date(viewingStream.createdAt).toLocaleString()}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Updated</span>
                    <div className="text-white">{new Date(viewingStream.updatedAt).toLocaleString()}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-slate-700">
              <button
                onClick={() => setViewingStream(null)}
                className="px-4 py-2.5 text-slate-300 hover:text-white bg-slate-700/50 hover:bg-slate-700 rounded-xl transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const s = viewingStream;
                  setViewingStream(null);
                  if (s) openEditModal(s);
                }}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all"
              >
                Edit Stream
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-center w-12 h-12 bg-red-500/20 rounded-full mx-auto mb-4">
              <AlertTriangle className="w-6 h-6 text-red-400" />
            </div>
            <h3 className="text-xl font-bold text-white text-center mb-2">Delete Stream</h3>
            <p className="text-slate-400 text-center mb-6">
              Delete <span className="text-white font-semibold">{deleteTarget.metadata.cameraName}</span>? This cannot
              be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl font-medium transition-all border border-slate-600/30"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl font-medium transition-all shadow-lg shadow-red-500/25"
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

export default StreamManager;
