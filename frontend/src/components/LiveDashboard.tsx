import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  AlertTriangle,
  Users,
  Activity,
  Monitor,
  Cpu,
  HardDrive,
  Wifi,
  Camera,
  Radio,
  Bell,
  Mic,
  Headphones,
  Signal,
  RefreshCw,
  Circle,
  Square,
  Clock,
  Download,
  Search,
  Check,
  Trash2
} from 'lucide-react';

interface LiveDashboardProps {
  onNavigate?: (
    page:
      | 'dashboard'
      | 'live-dashboard'
      | 'user-management'
      | 'alerts'
      | 'streams'
      | 'keywords'
      | 'settings'
  ) => void;
}

type Severity = 'critical' | 'high' | 'medium' | 'low';

interface Alert {
  id: string;
  type: string;
  severity: Severity;
  description: string;
  timestamp: string;
  source: string;
  acknowledged: boolean;
  confidence: number;
  keyword?: string;
}

interface Speaker {
  id: string;
  name: string;
  active: boolean;
  confidence: number;
  lastActive: string;
  segments?: { start: number; end: number; text: string }[];
}

interface StreamOption {
  id: string;
  label: string;
  location: string;
  bitrate: number;
  source: 'microphone' | 'rtsp' | 'websocket';
}

const STREAM_OPTIONS: StreamOption[] = [
  { id: 'mic-local', label: 'Local Microphone', location: 'This Device', bitrate: 256, source: 'microphone' },
  { id: 'strm-001', label: 'Lobby North Camera', location: 'HQ · Ground Floor', bitrate: 320, source: 'rtsp' },
  { id: 'strm-002', label: 'Conference Room B Mic', location: 'HQ · 4th Floor', bitrate: 192, source: 'websocket' },
  { id: 'strm-004', label: 'Parking Garage Mic', location: 'Garage · Level B2', bitrate: 192, source: 'websocket' },
  { id: 'strm-005', label: 'Rooftop Camera 2', location: 'HQ · Roof', bitrate: 320, source: 'rtsp' }
];

const INITIAL_ALERTS: Alert[] = [
  {
    id: 'a1',
    type: 'CRITICAL',
    severity: 'critical',
    description: '"HELP" detected on Stream 04',
    timestamp: '2 mins ago',
    source: 'Stream 04',
    acknowledged: false,
    confidence: 94,
    keyword: 'help'
  },
  {
    id: 'a2',
    type: 'HIGH',
    severity: 'high',
    description: 'Aggressive voice pattern detected',
    timestamp: '7 mins ago',
    source: 'Lobby North Camera',
    acknowledged: false,
    confidence: 81,
    keyword: 'threat'
  },
  {
    id: 'a3',
    type: 'MEDIUM',
    severity: 'medium',
    description: 'Unusual after-hours activity',
    timestamp: '22 mins ago',
    source: 'Parking Garage Mic',
    acknowledged: true,
    confidence: 68
  },
  {
    id: 'a4',
    type: 'LOW',
    severity: 'low',
    description: 'Background noise threshold exceeded',
    timestamp: '41 mins ago',
    source: 'Conference Room B Mic',
    acknowledged: false,
    confidence: 55
  },
  {
    id: 'a5',
    type: 'HIGH',
    severity: 'high',
    description: '"emergency" keyword match',
    timestamp: '1 hr ago',
    source: 'Rooftop Camera 2',
    acknowledged: true,
    confidence: 88,
    keyword: 'emergency'
  }
];

const LiveDashboard: React.FC<LiveDashboardProps> = ({ onNavigate: _onNavigate }) => {
  const [isStreaming, setIsStreaming] = useState(false);
  const isStreamingRef = useRef(false);
  const [micPermission, setMicPermission] = useState<'granted' | 'denied' | 'pending' | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [realSystemStats, setRealSystemStats] = useState({ cpu: 0, memory: 0, network: 0, storage: 0 });
  const [, setIsSpeaking] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const diarizationIntervalRef = useRef<ReturnType<typeof setInterval>>();
  const audioLevelRef = useRef(0);

  const [audioLevel, setAudioLevel] = useState(0);
  const [frequencyPeaks, setFrequencyPeaks] = useState({ low: 0, mid: 0, high: 0 });
  const [isDiarizing, setIsDiarizing] = useState(false);

  const [selectedStreamId, setSelectedStreamId] = useState<string>('mic-local');
  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS);
  const [alertSearch, setAlertSearch] = useState('');
  const [alertSeverity, setAlertSeverity] = useState<string>('all');
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const selectedStream = useMemo(
    () => STREAM_OPTIONS.find((s) => s.id === selectedStreamId) ?? STREAM_OPTIONS[0],
    [selectedStreamId]
  );

  const flash = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 2500);
  };

  const updateSystemStats = () => {
    try {
      const memory = (performance as any).memory;
      const connection = (navigator as any).connection;

      const memoryUsage = memory
        ? (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100
        : Math.random() * 30 + 40;

      const networkSpeed = connection && typeof connection.downlink === 'number'
        ? Math.min((connection.downlink / 10) * 100, 100)
        : Math.random() * 20 + 70;

      const cpuUsage = Math.random() * 30 + 20;
      const storageUsage = Math.random() * 20 + 30;

      setRealSystemStats({
        cpu: Number(cpuUsage.toFixed(1)),
        memory: Number(Number(memoryUsage).toFixed(1)),
        network: Number(Number(networkSpeed).toFixed(1)),
        storage: Number(storageUsage.toFixed(1))
      });
    } catch {
      setRealSystemStats({
        cpu: Math.random() * 30 + 20,
        memory: Math.random() * 40 + 30,
        network: Math.random() * 20 + 70,
        storage: Math.random() * 20 + 30
      });
    }
  };

  const simulateDiarization = () => {
    setIsDiarizing(true);
    window.setTimeout(() => {
      const now = new Date().toLocaleTimeString('en-US', { hour12: false });
      const active = audioLevelRef.current > 15;
      const primary: Speaker = {
        id: '1',
        name: 'Speaker 1',
        active,
        confidence: active ? 78 + Math.floor(Math.random() * 20) : 60 + Math.floor(Math.random() * 15),
        lastActive: now,
        segments: active
          ? [{ start: 0, end: 5, text: 'voice activity detected' }]
          : []
      };
      const secondary: Speaker = {
        id: '2',
        name: 'Speaker 2',
        active: false,
        confidence: 55 + Math.floor(Math.random() * 25),
        lastActive: now,
        segments: []
      };
      const pool = Math.random() < 0.3
        ? [primary, secondary, {
            id: '3',
            name: 'Speaker 3',
            active: false,
            confidence: 50 + Math.floor(Math.random() * 20),
            lastActive: now,
            segments: []
          }]
        : [primary, secondary];
      pool.sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0));
      setSpeakers(pool);
      setIsDiarizing(false);
    }, 400);
  };

  const requestMicrophoneAccess = async () => {
    try {
      setMicPermission('pending');
      setAudioError(null);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100
        }
      });

      setMicPermission('granted');
      mediaStreamRef.current = stream;

      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioContext;
      if (audioContext.state === 'suspended') await audioContext.resume();

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      analyserRef.current = analyser;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      dataArrayRef.current = new Uint8Array(bufferLength);

      setIsStreaming(true);
      isStreamingRef.current = true;
      startAudioAnalysis();

      simulateDiarization();
      diarizationIntervalRef.current = window.setInterval(() => {
        if (isStreamingRef.current) simulateDiarization();
      }, 5000);
    } catch (error) {
      setMicPermission('denied');
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          setAudioError('Microphone access denied. Please allow microphone permissions and try again.');
        } else if (error.name === 'NotFoundError') {
          setAudioError('No microphone found. Please connect a microphone and try again.');
        } else {
          setAudioError('Unable to access microphone. Please check your device settings.');
        }
      }
    }
  };

  const startAudioAnalysis = () => {
    const analyzeAudio = () => {
      try {
        if (!analyserRef.current || !dataArrayRef.current) return;

        analyserRef.current.getByteFrequencyData(dataArrayRef.current);

        const dataLen = dataArrayRef.current.length;
        if (dataLen === 0) {
          animationFrameRef.current = requestAnimationFrame(analyzeAudio);
          return;
        }

        let sum = 0;
        for (let i = 0; i < dataLen; i++) sum += dataArrayRef.current[i];
        const average = sum / dataLen;
        const level = (average / 255) * 100;
        setAudioLevel(level);
        audioLevelRef.current = level;
        setIsSpeaking(level > 15);

        const third = Math.floor(dataLen / 3);
        let lowMax = 0, midMax = 0, highMax = 0;
        for (let i = 0; i < third; i++) if (dataArrayRef.current[i] > lowMax) lowMax = dataArrayRef.current[i];
        for (let i = third; i < third * 2; i++) if (dataArrayRef.current[i] > midMax) midMax = dataArrayRef.current[i];
        for (let i = third * 2; i < dataLen; i++) if (dataArrayRef.current[i] > highMax) highMax = dataArrayRef.current[i];

        const peaks = { low: (lowMax / 255) * 100, mid: (midMax / 255) * 100, high: (highMax / 255) * 100 };
        setFrequencyPeaks(peaks);

        const waveformData = Array.from(dataArrayRef.current).map((value) => (value / 255) * 100);
        drawWaveform(waveformData, peaks);

        animationFrameRef.current = requestAnimationFrame(analyzeAudio);
      } catch {
        animationFrameRef.current = requestAnimationFrame(analyzeAudio);
      }
    };
    animationFrameRef.current = requestAnimationFrame(analyzeAudio);
  };

  const drawWaveform = (data: number[], peaks: { low: number; mid: number; high: number }) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const sliceWidth = width / data.length;
    let x = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 100;
      const y = (v * height) / 4;
      if (i === 0) ctx.moveTo(x, height / 2 - y);
      else ctx.lineTo(x, height / 2 - y);
      x += sliceWidth;
    }
    x = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 100;
      const y = (v * height) / 4;
      if (i === 0) ctx.moveTo(x, height / 2 + y);
      else ctx.lineTo(x, height / 2 + y);
      x += sliceWidth;
    }
    ctx.stroke();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    const barWidth = width / 3;
    const barHeight = 40;
    const barY = height - barHeight - 10;

    ctx.fillStyle = '#10b981';
    ctx.fillRect(10, barY + barHeight - (peaks.low / 100) * barHeight, barWidth - 20, (peaks.low / 100) * barHeight);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(
      barWidth + 10,
      barY + barHeight - (peaks.mid / 100) * barHeight,
      barWidth - 20,
      (peaks.mid / 100) * barHeight
    );
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(
      barWidth * 2 + 10,
      barY + barHeight - (peaks.high / 100) * barHeight,
      barWidth - 20,
      (peaks.high / 100) * barHeight
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px system-ui';
    ctx.fillText('Low', 15, height - 5);
    ctx.fillText('Mid', barWidth + 15, height - 5);
    ctx.fillText('High', barWidth * 2 + 15, height - 5);
  };

  const stopAudioAnalysis = () => {
    isStreamingRef.current = false;

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = undefined;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    dataArrayRef.current = null;
    setAudioLevel(0);
    audioLevelRef.current = 0;
    setFrequencyPeaks({ low: 0, mid: 0, high: 0 });
    setIsSpeaking(false);

    if (diarizationIntervalRef.current) {
      clearInterval(diarizationIntervalRef.current);
      diarizationIntervalRef.current = undefined;
    }
    setSpeakers([]);
    setIsDiarizing(false);

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#64748b';
        ctx.font = '16px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('No Signal Detected', canvas.width / 2, canvas.height / 2);
      }
    }
  };

  const handleToggleAnalysis = async () => {
    if (isStreaming) {
      setIsStreaming(false);
      stopAudioAnalysis();
      flash('success', 'Analysis stopped');
    } else {
      if (selectedStream.source !== 'microphone') {
        flash(
          'error',
          `${selectedStream.label}: remote streams require backend — select "Local Microphone" to run live`
        );
        return;
      }
      if (micPermission !== 'granted') {
        await requestMicrophoneAccess();
        if (isStreamingRef.current) flash('success', 'Analysis started');
      } else {
        setIsStreaming(true);
        isStreamingRef.current = true;
        startAudioAnalysis();
        simulateDiarization();
        diarizationIntervalRef.current = window.setInterval(() => {
          if (isStreamingRef.current) simulateDiarization();
        }, 5000);
        flash('success', 'Analysis started');
      }
    }
  };

  const handleRefresh = () => {
    updateSystemStats();
    if (isStreaming) simulateDiarization();
    setAlerts((prev) =>
      prev.map((a, idx) =>
        idx === 0 && !a.acknowledged
          ? { ...a, timestamp: 'just now' }
          : a
      )
    );
    flash('success', 'Dashboard refreshed');
  };

  const handleAcknowledgeAlert = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)));
    flash('success', 'Alert acknowledged');
  };

  const handleDismissAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    flash('success', 'Alert dismissed');
  };

  const handleClearAcknowledged = () => {
    const count = alerts.filter((a) => a.acknowledged).length;
    if (count === 0) {
      flash('error', 'No acknowledged alerts to clear');
      return;
    }
    setAlerts((prev) => prev.filter((a) => !a.acknowledged));
    flash('success', `Cleared ${count} acknowledged alert(s)`);
  };

  const handleStreamChange = (id: string) => {
    setSelectedStreamId(id);
    const target = STREAM_OPTIONS.find((s) => s.id === id);
    if (target) flash('success', `Switched to ${target.label}`);
  };

  const handleExportAlerts = () => {
    if (filteredAlerts.length === 0) {
      flash('error', 'No alerts to export');
      return;
    }
    const headers = ['id', 'type', 'severity', 'description', 'source', 'timestamp', 'confidence', 'keyword', 'acknowledged'];
    const escape = (v: unknown) => {
      const s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = filteredAlerts.map((a) =>
      [a.id, a.type, a.severity, a.description, a.source, a.timestamp, a.confidence, a.keyword ?? '', a.acknowledged]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `live_alerts_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(link);
    flash('success', `Exported ${filteredAlerts.length} alert(s)`);
  };

  const filteredAlerts = useMemo(() => {
    const q = alertSearch.trim().toLowerCase();
    return alerts.filter((a) => {
      const matchesSearch =
        q === '' ||
        a.description.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q) ||
        (a.keyword ?? '').toLowerCase().includes(q);
      const matchesSeverity = alertSeverity === 'all' || a.severity === alertSeverity;
      return matchesSearch && matchesSeverity;
    });
  }, [alerts, alertSearch, alertSeverity]);

  useEffect(() => {
    updateSystemStats();
    const statsInterval = setInterval(updateSystemStats, 2000);
    return () => clearInterval(statsInterval);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#64748b';
        ctx.font = '16px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('No Signal Detected', canvas.width / 2, canvas.height / 2);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAudioAnalysis();
    };
  }, []);

  const getSeverityBadge = (severity: Severity) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500/20 border-red-500/40 text-red-300';
      case 'high':
        return 'bg-orange-500/20 border-orange-500/40 text-orange-300';
      case 'medium':
        return 'bg-yellow-500/20 border-yellow-500/40 text-yellow-300';
      case 'low':
        return 'bg-blue-500/20 border-blue-500/40 text-blue-300';
    }
  };

  const getSourceIcon = (source: StreamOption['source']) => {
    switch (source) {
      case 'microphone':
        return <Mic className="w-3 h-3" />;
      case 'rtsp':
        return <Camera className="w-3 h-3" />;
      case 'websocket':
        return <Radio className="w-3 h-3" />;
    }
  };

  return (
    <div className="h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden">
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

      <div className="h-full flex flex-col p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 flex-shrink-0 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">Live Operations Dashboard</h1>
            <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
              <div className="flex items-center gap-2">
                <Circle
                  className={`w-2 h-2 ${isStreaming ? 'fill-green-400 text-green-400' : 'fill-red-400 text-red-400'}`}
                />
                <span>{isStreaming ? 'Live' : 'Offline'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Signal className="w-3 h-3" />
                <span>{selectedStream.bitrate} kbps</span>
              </div>
              <div className="flex items-center gap-2">
                {getSourceIcon(selectedStream.source)}
                <span>{selectedStream.location}</span>
              </div>
              {micPermission && (
                <div className="flex items-center gap-2">
                  <Mic
                    className={`w-3 h-3 ${micPermission === 'granted' ? 'text-green-400' : 'text-red-400'}`}
                  />
                  <span>Mic: {micPermission}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={selectedStreamId}
              onChange={(e) => handleStreamChange(e.target.value)}
              className="px-3 py-1.5 bg-slate-700/50 border border-slate-600/50 text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[180px]"
              title="Select Stream"
            >
              {STREAM_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-700/50 text-white rounded-lg hover:bg-slate-600/50 transition-colors text-sm"
            >
              <RefreshCw className="w-3 h-3" />
              Refresh
            </button>
            <button
              onClick={handleExportAlerts}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-700/50 text-white rounded-lg hover:bg-slate-600/50 transition-colors text-sm"
            >
              <Download className="w-3 h-3" />
              Export
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-4 gap-4 min-h-0">
          <div className="xl:col-span-3 flex flex-col bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4">
            <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
              <Headphones className="w-4 h-4 text-blue-400" />
              Real-time Audio Analysis
              <span className="text-xs text-slate-400 ml-2">· {selectedStream.label}</span>
            </h2>

            <div className="relative flex-1 min-h-0">
              <canvas
                ref={canvasRef}
                width={800}
                height={300}
                className="w-full h-full bg-slate-900/50 rounded-lg border border-slate-600/30"
                style={{ minHeight: '200px' }}
              />

              {audioError && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 rounded-lg">
                  <div className="text-center">
                    <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                    <p className="text-red-400 font-medium mb-2">Audio Error</p>
                    <p className="text-slate-400 text-sm max-w-md">{audioError}</p>
                    <button
                      onClick={requestMicrophoneAccess}
                      className="mt-4 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                    >
                      Try Again
                    </button>
                  </div>
                </div>
              )}

              {micPermission === 'pending' && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 rounded-lg">
                  <div className="text-center">
                    <Clock className="w-8 h-8 text-blue-400 mx-auto mb-2 animate-spin" />
                    <p className="text-slate-400">Requesting microphone access...</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Stream Controls */}
          <div className="flex flex-col bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4">
            <h2 className="text-lg font-bold text-white mb-3">Stream Controls</h2>

            <div className="mb-4">
              <button
                onClick={handleToggleAnalysis}
                disabled={micPermission === 'pending'}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg font-medium transition-all duration-200 ${
                  isStreaming
                    ? 'bg-red-500 hover:bg-red-600 border border-red-600 text-white'
                    : 'bg-green-500 hover:bg-green-600 border border-green-600 text-white'
                } disabled:opacity-50 disabled:cursor-not-allowed text-sm`}
              >
                {micPermission === 'pending' ? (
                  <>
                    <Clock className="w-4 h-4 animate-spin" />
                    Requesting...
                  </>
                ) : isStreaming ? (
                  <>
                    <Square className="w-4 h-4" />
                    Stop Analysis
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Start Analysis
                  </>
                )}
              </button>
              {selectedStream.source !== 'microphone' && !isStreaming && (
                <p className="text-xs text-slate-500 mt-2 text-center">
                  Remote streams are view-only in demo mode
                </p>
              )}
            </div>

            <div className="flex-1 bg-gradient-to-r from-slate-900/80 to-slate-800/80 rounded-lg border border-slate-600/30 p-3">
              <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-400" />
                Audio Metrics
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 font-medium text-sm">Input Level</span>
                  <span
                    className={`text-lg font-bold ${
                      audioLevel > 70
                        ? 'text-red-400'
                        : audioLevel > 40
                        ? 'text-yellow-400'
                        : audioLevel > 10
                        ? 'text-green-400'
                        : 'text-gray-400'
                    }`}
                  >
                    {audioLevel.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 font-medium text-sm">Sample Rate</span>
                  <span className="text-lg font-bold text-blue-400">
                    {audioContextRef.current?.sampleRate
                      ? audioContextRef.current.sampleRate.toFixed(0)
                      : '44100'}{' '}
                    Hz
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 font-medium text-sm">Status</span>
                  <span className={`text-sm font-bold ${isStreaming ? 'text-green-400' : 'text-gray-400'}`}>
                    {isStreaming ? 'LIVE' : 'STOPPED'}
                  </span>
                </div>

                <div className="mt-4">
                  <h4 className="text-sm font-medium text-slate-300 mb-2">Frequency Bands</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-emerald-400">Low</span>
                      <span className="text-emerald-400 font-mono">{frequencyPeaks.low.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded h-1.5">
                      <div
                        className="h-1.5 rounded bg-emerald-500 transition-all duration-200"
                        style={{ width: `${frequencyPeaks.low}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-amber-400">Mid</span>
                      <span className="text-amber-400 font-mono">{frequencyPeaks.mid.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded h-1.5">
                      <div
                        className="h-1.5 rounded bg-amber-500 transition-all duration-200"
                        style={{ width: `${frequencyPeaks.mid}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-red-400">High</span>
                      <span className="text-red-400 font-mono">{frequencyPeaks.high.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded h-1.5">
                      <div
                        className="h-1.5 rounded bg-red-500 transition-all duration-200"
                        style={{ width: `${frequencyPeaks.high}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4 h-72 flex-shrink-0">
          {/* Recent Alerts */}
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-red-400" />
                Recent Alerts
                <span className="text-xs text-slate-400 font-normal">
                  ({filteredAlerts.length}/{alerts.length})
                </span>
              </h2>
              <button
                onClick={handleClearAcknowledged}
                className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-700/50 transition-colors"
                title="Clear acknowledged alerts"
              >
                Clear ack'd
              </button>
            </div>

            <div className="flex gap-2 mb-2">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500" />
                <input
                  type="text"
                  value={alertSearch}
                  onChange={(e) => setAlertSearch(e.target.value)}
                  placeholder="Search alerts..."
                  className="w-full pl-7 pr-2 py-1 bg-slate-900/60 border border-slate-700 rounded text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <select
                value={alertSeverity}
                onChange={(e) => setAlertSeverity(e.target.value)}
                className="px-2 py-1 bg-slate-900/60 border border-slate-700 rounded text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">All</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="space-y-2 flex-1 overflow-y-auto">
              {filteredAlerts.length === 0 ? (
                <div className="text-center text-slate-500 text-xs py-6">No alerts match your filters</div>
              ) : (
                filteredAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-2.5 rounded-lg border ${getSeverityBadge(alert.severity)} ${
                      alert.acknowledged ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between mb-1 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                        <span className="font-medium text-xs">{alert.type}</span>
                        <span className="text-xs opacity-70">· {alert.confidence}%</span>
                        {alert.acknowledged && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded">ACK</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {!alert.acknowledged && (
                          <button
                            onClick={() => handleAcknowledgeAlert(alert.id)}
                            className="p-1 text-slate-400 hover:text-green-400 hover:bg-green-500/10 rounded transition-colors"
                            title="Acknowledge"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDismissAlert(alert.id)}
                          className="p-1 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                          title="Dismiss"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-200 mb-1 truncate">{alert.description}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="truncate">{alert.source}</span>
                      <span className="flex-shrink-0">{alert.timestamp}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Active Speakers */}
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4">
            <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-400" />
              Active Speakers
              {isDiarizing ? (
                <span className="text-xs text-blue-400 ml-2 animate-pulse">⟳ Processing...</span>
              ) : (
                <span className="text-xs text-slate-400 ml-2">
                  ({speakers.filter((s) => s.active).length} active)
                </span>
              )}
            </h2>

            <div className="space-y-3 h-56 overflow-y-auto">
              {!isStreaming && speakers.length === 0 && (
                <div className="flex flex-col items-center justify-center h-32 text-center">
                  <Mic className="w-8 h-8 text-slate-600 mb-2" />
                  <p className="text-slate-500 text-sm">
                    Click <span className="text-white font-medium">Start Analysis</span> to detect speakers
                  </p>
                </div>
              )}

              {isStreaming && speakers.length === 0 && (
                <div className="flex flex-col items-center justify-center h-32 text-center">
                  <div className="w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full animate-spin mb-2" />
                  <p className="text-slate-400 text-sm">Listening for speakers...</p>
                </div>
              )}

              {speakers.map((speaker) => (
                <div
                  key={speaker.id}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-300 ${
                    speaker.active
                      ? 'bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-green-500/30 shadow-lg'
                      : 'bg-slate-900/50 border-slate-600/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`relative w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-200 ${
                        speaker.active
                          ? 'bg-gradient-to-br from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/30'
                          : 'bg-slate-700 text-slate-400'
                      }`}
                    >
                      {speaker.id}
                      {speaker.active && (
                        <>
                          <div className="absolute -right-1 -top-1 w-3 h-3 bg-green-400 rounded-full flex items-center justify-center">
                            <Mic className="w-1.5 h-1.5 text-white" />
                          </div>
                          <div className="absolute inset-0 rounded-full border-2 border-green-400 animate-ping opacity-40" />
                        </>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{speaker.name}</span>
                        {speaker.active ? (
                          <div className="flex space-x-0.5 items-end h-4">
                            {[0, 100, 200, 50].map((delay, i) => (
                              <div
                                key={i}
                                className="w-0.5 bg-green-400 rounded animate-bounce"
                                style={{ height: `${8 + i * 2}px`, animationDelay: `${delay}ms` }}
                              />
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">Idle</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {speaker.active ? '🟢 Speaking now' : `Last active: ${speaker.lastActive}`}
                      </div>
                      {speaker.segments && speaker.segments.length > 0 && (
                        <div className="text-xs text-slate-500 mt-1 italic truncate max-w-[140px]">
                          "{speaker.segments[speaker.segments.length - 1].text}"
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400 mb-1">Confidence</div>
                    <div
                      className={`text-sm font-bold ${
                        speaker.confidence > 80
                          ? 'text-green-400'
                          : speaker.confidence > 60
                          ? 'text-yellow-400'
                          : 'text-red-400'
                      }`}
                    >
                      {speaker.confidence}%
                    </div>
                    <div className="w-12 h-1 bg-slate-700 rounded mt-1 ml-auto">
                      <div
                        className={`h-1 rounded transition-all duration-500 ${
                          speaker.confidence > 80
                            ? 'bg-green-400'
                            : speaker.confidence > 60
                            ? 'bg-yellow-400'
                            : 'bg-red-400'
                        }`}
                        style={{ width: `${speaker.confidence}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* System Status */}
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4">
            <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
              <Monitor className="w-4 h-4 text-cyan-400" />
              System Status
            </h2>

            <div className="space-y-3 h-56 overflow-y-auto">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-3 h-3 text-blue-400" />
                    <span className="text-slate-300 text-xs">CPU Usage</span>
                  </div>
                  <span className="text-white text-xs font-medium">{realSystemStats.cpu.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-500"
                    style={{ width: `${realSystemStats.cpu}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-3 h-3 text-purple-400" />
                    <span className="text-slate-300 text-xs">Memory Usage</span>
                  </div>
                  <span className="text-white text-xs font-medium">{realSystemStats.memory.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-500"
                    style={{ width: `${realSystemStats.memory}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <div className="flex items-center gap-2">
                    <Wifi className="w-3 h-3 text-green-400" />
                    <span className="text-slate-300 text-xs">Network Status</span>
                  </div>
                  <span className="text-white text-xs font-medium">{realSystemStats.network.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-500"
                    style={{ width: `${realSystemStats.network}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-3 h-3 text-cyan-400" />
                    <span className="text-slate-300 text-xs">Storage</span>
                  </div>
                  <span className="text-white text-xs font-medium">{realSystemStats.storage.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-500"
                    style={{ width: `${realSystemStats.storage}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-600/30">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Circle className="w-1.5 h-1.5 fill-green-400 text-green-400" />
                    <span className="text-slate-400">AI Engine</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Circle className="w-1.5 h-1.5 fill-green-400 text-green-400" />
                    <span className="text-slate-400">Database</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Circle className="w-1.5 h-1.5 fill-green-400 text-green-400" />
                    <span className="text-slate-400">Stream API</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Circle className="w-1.5 h-1.5 fill-yellow-400 text-yellow-400" />
                    <span className="text-slate-400">Cache</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveDashboard;
