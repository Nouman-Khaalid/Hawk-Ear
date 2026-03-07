import React, { useState, useEffect, useRef } from 'react';
import { API_CONFIG, createApiUrl } from '../config/api';
import {
  Play,
  Pause,
  Volume2,
  Settings,
  AlertTriangle,
  CheckCircle,
  Users,
  Activity,
  Monitor,
  Cpu,
  HardDrive,
  Wifi,
  Hash,
  Camera,
  BarChart3,
  Radio,
  Bell,
  Mic,
  MicOff,
  Headphones,
  Signal,
  Zap,
  Eye,
  Heart,
  Brain,
  Shield,
  RefreshCw,
  Maximize2,
  TrendingUp,
  TrendingDown,
  Circle,
  Square,
  Clock
} from 'lucide-react';

interface LiveDashboardProps {
  onNavigate?: (page: 'dashboard' | 'live-dashboard' | 'user-management' | 'alerts' | 'streams' | 'keywords' | 'settings') => void;
}

interface Alert {
  id: string;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  timestamp: string;
  source: string;
  acknowledged: boolean;
  confidence: number;
  keyword?: string;
}

interface DetectionEvent {
  id: string;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  keyword: string;
  confidence: number;
  timestamp: number;
  source: string;
  acknowledged: boolean;
}

interface Speaker {
  id: string;
  name: string;
  active: boolean;
  confidence: number;
  lastActive: string;
  segments?: { start: number; end: number; text: string }[];
}

interface DiarizationSegment {
  speaker: string;
  start: number;
  end: number;
  text?: string;
  confidence?: number;
}

interface DiarizationResponse {
  segments: DiarizationSegment[];
  num_speakers: number;
  speakers: string[];
  duration: number;
  audio_id?: string | null;
}

const LiveDashboard: React.FC<LiveDashboardProps> = ({ onNavigate }) => {
  // Basic state
  const [isStreaming, setIsStreaming] = useState(false);
  const isStreamingRef = useRef(false);
  const [isConnected, setIsConnected] = useState(true);
  const [micPermission, setMicPermission] = useState<'granted' | 'denied' | 'pending' | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [realSystemStats, setRealSystemStats] = useState({
    cpu: 0,
    memory: 0,
    network: 0,
    storage: 0
  });
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Canvas and audio context refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const diarizationIntervalRef = useRef<ReturnType<typeof setInterval>>();

  // Audio data state
  const [audioData, setAudioData] = useState<number[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [frequencyPeaks, setFrequencyPeaks] = useState({ low: 0, mid: 0, high: 0 });
  const [isDiarizing, setIsDiarizing] = useState(false);
  const [diarizationError, setDiarizationError] = useState<string | null>(null);

  // Mock data
  const [streamQuality] = useState({
    bitrate: 320,
    latency: 12.0,
    packetLoss: 0.02
  });

  const [alerts] = useState<Alert[]>([
    {
      id: '1',
      type: 'CRITICAL',
      severity: 'critical',
      description: '"HELP" detected on Stream 04',
      timestamp: '2 mins ago',
      source: 'Stream 04',
      acknowledged: false,
      confidence: 94,
      keyword: 'help'
    }
  ]);

  const [speakers, setSpeakers] = useState<Speaker[]>([]);

  // Real-time system monitoring
  const updateSystemStats = async () => {
    try {
      // Use Performance API and Navigator API for real system stats
      const memory = (performance as any).memory;
      const connection = (navigator as any).connection;

      const memoryUsage = memory ?
        ((memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100).toFixed(1) :
        Math.random() * 30 + 40; // Fallback simulation

      const networkSpeed = connection ?
        Math.min((connection.downlink / 10) * 100, 100).toFixed(1) :
        Math.random() * 20 + 70; // Fallback simulation

      // Simulate CPU and storage (these aren't directly accessible via Web APIs)
      const cpuUsage = Math.random() * 30 + 20;
      const storageUsage = Math.random() * 20 + 30;

      setRealSystemStats({
        cpu: parseFloat(cpuUsage.toFixed(1)),
        memory: parseFloat(memoryUsage.toString()),
        network: parseFloat(networkSpeed.toString()),
        storage: parseFloat(storageUsage.toFixed(1))
      });
    } catch (error) {
      console.log('System stats unavailable, using simulation');
      setRealSystemStats({
        cpu: Math.random() * 30 + 20,
        memory: Math.random() * 40 + 30,
        network: Math.random() * 20 + 70,
        storage: Math.random() * 20 + 30
      });
    }
  };

  // Run diarization on a recorded audio blob
  const runDiarization = async (audioBlob: Blob) => {
    if (audioBlob.size < 10000) return; // Skip tiny blobs (< ~10 KB = silence)
    setIsDiarizing(true);
    setDiarizationError(null);
    try {
      const formData = new FormData();
      formData.append('audio_file', audioBlob, 'chunk.webm');
      formData.append('min_speakers', '1');
      formData.append('max_speakers', '5');

      const url = createApiUrl(API_CONFIG.ENDPOINTS.AI.DIARIZATION);
      const response = await fetch(url, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Diarization failed: ${response.status}`);
      }

      const data: DiarizationResponse = await response.json();
      const now = new Date().toLocaleTimeString('en-US', { hour12: false });

      if (!data.segments || data.segments.length === 0) {
        // No segments returned — silent/no speech detected
        setDiarizationError(null);
        setIsDiarizing(false);
        return;
      }

      // Group segments by speaker
      const speakerMap = new Map<string, { confidence: number; segments: DiarizationSegment[]; lastEnd: number }>();
      for (const seg of data.segments) {
        const key = seg.speaker || 'UNKNOWN';
        if (!speakerMap.has(key)) {
          speakerMap.set(key, { confidence: 0, segments: [], lastEnd: 0 });
        }
        const entry = speakerMap.get(key)!;
        entry.segments.push(seg);
        // API returns confidence=1.0 always; use as-is
        const conf = seg.confidence != null ? seg.confidence * 100 : 90;
        entry.confidence = Math.max(entry.confidence, conf);
        entry.lastEnd = Math.max(entry.lastEnd, seg.end);
      }

      // Use actual total duration from API
      const maxEnd = data.duration || (data.segments.length > 0 ? Math.max(...data.segments.map(s => s.end)) : 0);

      const updatedSpeakers: Speaker[] = Array.from(speakerMap.entries()).map(([id, info], idx) => {
        const label = `Speaker ${idx + 1}`;
        // Active = spoke in last 2s of chunk
        const isActive = (maxEnd - info.lastEnd) < 2;
        return {
          id: id.replace('SPEAKER_', ''),
          name: label,
          active: isActive,
          confidence: Math.min(Math.round(info.confidence), 100),
          lastActive: now,
          segments: info.segments.map(s => ({ start: s.start, end: s.end, text: s.text || '' })),
        };
      });

      // Sort: active speakers first
      updatedSpeakers.sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0));
      setSpeakers(updatedSpeakers);
    } catch (err) {
      setDiarizationError(err instanceof Error ? err.message : 'Diarization failed');
      console.warn('Diarization error:', err);
    } finally {
      setIsDiarizing(false);
    }
  };

  // Request microphone access
  const requestMicrophoneAccess = async () => {
    console.log('🎤 Requesting microphone access...');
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

      console.log('✅ Microphone access granted, stream:', stream);
      setMicPermission('granted');
      mediaStreamRef.current = stream;

      // Create audio context
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      console.log('🔊 Audio context created:', audioContext);
      audioContextRef.current = audioContext;

      // Resume audio context if suspended
      if (audioContext.state === 'suspended') {
        console.log('▶️ Resuming suspended audio context...');
        await audioContext.resume();
      }

      // Create analyser node
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      analyserRef.current = analyser;
      console.log('📊 Analyser node created:', analyser);

      // Connect microphone to analyser
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      console.log('🔗 Audio source connected to analyser');

      // Create data array for frequency analysis
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      dataArrayRef.current = dataArray;
      console.log('📈 Data array created, buffer length:', bufferLength);

      // Start MediaRecorder for diarization
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];

        await runDiarization(blob);

        // Restart recording if still streaming
        if (isStreamingRef.current && mediaRecorderRef.current && mediaStreamRef.current) {
          try {
            mediaRecorderRef.current.start();
            diarizationIntervalRef.current = setTimeout(() => {
              if (mediaRecorderRef.current?.state === 'recording') {
                mediaRecorderRef.current.stop();
              }
            }, 15000);
          } catch (e) { }
        }
      };

      // Start first recording chunk
      recorder.start();
      diarizationIntervalRef.current = setTimeout(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 15000);

      // Automatically start streaming after permission granted
      console.log('🚀 Starting audio analysis...');
      setIsStreaming(true);
      isStreamingRef.current = true;
      startAudioAnalysis();

    } catch (error) {
      console.error('Error accessing microphone:', error);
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

  // Start real-time audio analysis
  const startAudioAnalysis = () => {
    console.log('🎵 Starting real-time audio analysis...');

    const analyzeAudio = () => {
      try {
        if (!analyserRef.current || !dataArrayRef.current) {
          return; // Stop silently when unmounted
        }

        // Get frequency data
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);

        // Calculate audio level (0-100)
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

        // Update speaking indicator based on audio level (visual only)
        const currentlySpeaking = level > 15;
        setIsSpeaking(currentlySpeaking);

        // NOTE: setSpeakers is intentionally NOT called here.
        // Speaker data comes exclusively from the diarization API call (runDiarization).
        // Calling setSpeakers from inside requestAnimationFrame caused React to process
        // the updater during rendering, crashing the component with "Cannot read properties
        // of undefined (reading 'active')". Removing it fixes the white screen crash.

        // Calculate frequency peaks — use a safe loop instead of spread (avoids stack overflow on large arrays)
        const third = Math.floor(dataLen / 3);
        let lowMax = 0, midMax = 0, highMax = 0;
        for (let i = 0; i < third; i++) if (dataArrayRef.current[i] > lowMax) lowMax = dataArrayRef.current[i];
        for (let i = third; i < third * 2; i++) if (dataArrayRef.current[i] > midMax) midMax = dataArrayRef.current[i];
        for (let i = third * 2; i < dataLen; i++) if (dataArrayRef.current[i] > highMax) highMax = dataArrayRef.current[i];

        setFrequencyPeaks({
          low: (lowMax / 255) * 100,
          mid: (midMax / 255) * 100,
          high: (highMax / 255) * 100
        });

        // Convert to waveform data for visualization
        const waveformData = Array.from(dataArrayRef.current).map(value => (value / 255) * 100);
        setAudioData(waveformData);

        // Draw waveform
        drawWaveform(waveformData);

        // Continue analysis loop
        animationFrameRef.current = requestAnimationFrame(analyzeAudio);
      } catch (err) {
        console.error('Audio analysis loop error (non-fatal):', err);
        // Retry the loop so a single error doesn't freeze visualization
        animationFrameRef.current = requestAnimationFrame(analyzeAudio);
      }
    };

    // Start the analysis loop
    animationFrameRef.current = requestAnimationFrame(analyzeAudio);
  };

  // Draw waveform on canvas
  const drawWaveform = (data: number[]) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      console.log('❌ Canvas ref not found');
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.log('❌ Canvas context not found');
      return;
    }

    // Log canvas info periodically
    if (Math.random() < 0.005) { // Log ~0.5% of the time
      console.log('🎨 Drawing waveform, canvas size:', canvas.width + 'x' + canvas.height, 'data points:', data.length);
    }

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'; // slate-900 with opacity
    ctx.fillRect(0, 0, width, height);

    // Draw waveform with improved visualization
    ctx.strokeStyle = '#3b82f6'; // blue-500
    ctx.lineWidth = 2;
    ctx.beginPath();

    const sliceWidth = width / data.length;
    let x = 0;

    // Draw mirrored waveform (top and bottom)
    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 100; // normalize to 0-1
      const y = (v * height) / 4; // Use quarter height for better visualization

      if (i === 0) {
        ctx.moveTo(x, height / 2 - y);
      } else {
        ctx.lineTo(x, height / 2 - y);
      }

      x += sliceWidth;
    }

    // Draw bottom mirror
    x = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 100;
      const y = (v * height) / 4;

      if (i === 0) {
        ctx.moveTo(x, height / 2 + y);
      } else {
        ctx.lineTo(x, height / 2 + y);
      }

      x += sliceWidth;
    }

    ctx.stroke();

    // Add center line
    ctx.strokeStyle = '#1e293b'; // slate-800
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    // Draw frequency bars
    const barWidth = width / 3;
    const barHeight = 40;
    const barY = height - barHeight - 10;

    // Low frequency bar
    ctx.fillStyle = '#10b981'; // emerald-500
    ctx.fillRect(10, barY + barHeight - (frequencyPeaks.low / 100) * barHeight, barWidth - 20, (frequencyPeaks.low / 100) * barHeight);

    // Mid frequency bar
    ctx.fillStyle = '#f59e0b'; // amber-500
    ctx.fillRect(barWidth + 10, barY + barHeight - (frequencyPeaks.mid / 100) * barHeight, barWidth - 20, (frequencyPeaks.mid / 100) * barHeight);

    // High frequency bar
    ctx.fillStyle = '#ef4444'; // red-500
    ctx.fillRect(barWidth * 2 + 10, barY + barHeight - (frequencyPeaks.high / 100) * barHeight, barWidth - 20, (frequencyPeaks.high / 100) * barHeight);

    // Add labels
    ctx.fillStyle = '#94a3b8'; // slate-400
    ctx.font = '12px system-ui';
    ctx.fillText('Low', 15, height - 5);
    ctx.fillText('Mid', barWidth + 15, height - 5);
    ctx.fillText('High', barWidth * 2 + 15, height - 5);
  };

  // Stop audio analysis
  const stopAudioAnalysis = () => {
    console.log('🛑 Stopping audio analysis...');
    isStreamingRef.current = false;

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = undefined;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => {
        track.stop();
        console.log('🔇 Audio track stopped');
      });
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
      console.log('🔊 Audio context closed');
    }

    analyserRef.current = null;
    dataArrayRef.current = null;
    setAudioLevel(0);
    setFrequencyPeaks({ low: 0, mid: 0, high: 0 });
    setAudioData([]);
    setIsSpeaking(false);

    // Stop diarization recording
    if (diarizationIntervalRef.current) {
      clearTimeout(diarizationIntervalRef.current);
      diarizationIntervalRef.current = undefined;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    audioChunksRef.current = [];
    setSpeakers([]);
    setIsDiarizing(false);

    // Clear canvas
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw "No Signal" message
        ctx.fillStyle = '#64748b'; // slate-500
        ctx.font = '16px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('No Signal Detected', canvas.width / 2, canvas.height / 2);
      }
    }
  };

  // Handle start/stop analysis
  const handleToggleAnalysis = async () => {
    console.log('🎛️ Toggle analysis clicked, current streaming:', isStreaming);

    if (isStreaming) {
      console.log('🛑 Stopping analysis...');
      setIsStreaming(false);
      stopAudioAnalysis();
    } else {
      console.log('▶️ Starting analysis...');
      if (micPermission !== 'granted') {
        console.log('🎤 Microphone permission not granted, requesting...');
        await requestMicrophoneAccess();
        // After permission is granted, streaming will start automatically
      } else if (audioContextRef.current) {
        console.log('🚀 Permission already granted, starting analysis...');
        setIsStreaming(true);
        startAudioAnalysis();
      } else {
        console.log('❌ No audio context available');
      }
    }
  };

  // System stats monitoring
  useEffect(() => {
    updateSystemStats(); // Initial load
    const statsInterval = setInterval(updateSystemStats, 2000); // Update every 2 seconds

    return () => {
      clearInterval(statsInterval);
    };
  }, []);

  // Canvas initialization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      console.log('🎨 Canvas initialized:', canvas.width + 'x' + canvas.height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Draw initial "No Signal" state
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#64748b';
        ctx.font = '16px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('No Signal Detected', canvas.width / 2, canvas.height / 2);
        console.log('🎨 Initial canvas state drawn');
      }
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudioAnalysis();
    };
  }, []);

  return (
    <div className="h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden">
      <div className="h-full flex flex-col p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">Live Operations Dashboard</h1>
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Circle className={`w-2 h-2 ${isStreaming ? 'fill-green-400 text-green-400' : 'fill-red-400 text-red-400'}`} />
                <span>{isStreaming ? 'Live' : 'Offline'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Signal className="w-3 h-3" />
                <span>{streamQuality.bitrate} kbps</span>
              </div>
              {micPermission && (
                <div className="flex items-center gap-2">
                  <Mic className={`w-3 h-3 ${micPermission === 'granted' ? 'text-green-400' : 'text-red-400'}`} />
                  <span>Mic: {micPermission}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-3 py-1.5 bg-slate-700/50 text-white rounded-lg hover:bg-slate-600/50 transition-colors text-sm">
              <RefreshCw className="w-3 h-3" />
              Refresh
            </button>
          </div>
        </div>

        {/* Main Content - Flexible Grid */}
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-4 gap-4 min-h-0">
          {/* Audio Analysis - Takes 3/4 width on large screens */}
          <div className="xl:col-span-3 flex flex-col bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4">
            <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
              <Headphones className="w-4 h-4 text-blue-400" />
              Real-time Audio Analysis
            </h2>

            <div className="relative flex-1 min-h-0">
              {/* Canvas for waveform - fills available space */}
              <canvas
                ref={canvasRef}
                width={800}
                height={300}
                className="w-full h-full bg-slate-900/50 rounded-lg border border-slate-600/30"
                style={{ minHeight: '200px' }}
              />

              {/* Error message overlay */}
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

              {/* Permission pending overlay */}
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

          {/* Stream Controls - Takes 1/4 width */}
          <div className="flex flex-col bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4">
            <h2 className="text-lg font-bold text-white mb-3">Stream Controls</h2>

            <div className="mb-4">
              <button
                onClick={handleToggleAnalysis}
                disabled={micPermission === 'pending'}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg font-medium transition-all duration-200 ${isStreaming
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
            </div>

            {/* Audio Metrics - Expand to fill remaining space */}
            <div className="flex-1 bg-gradient-to-r from-slate-900/80 to-slate-800/80 rounded-lg border border-slate-600/30 p-3">
              <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-400" />
                Audio Metrics
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 font-medium text-sm">Input Level</span>
                  <span className={`text-lg font-bold ${audioLevel > 70 ? 'text-red-400' :
                    audioLevel > 40 ? 'text-yellow-400' :
                      audioLevel > 10 ? 'text-green-400' : 'text-gray-400'
                    }`}>
                    {audioLevel.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 font-medium text-sm">Sample Rate</span>
                  <span className="text-lg font-bold text-blue-400">
                    {audioContextRef.current?.sampleRate.toFixed(0) || '44100'} Hz
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 font-medium text-sm">Status</span>
                  <span className={`text-sm font-bold ${isStreaming ? 'text-green-400' : 'text-gray-400'}`}>
                    {isStreaming ? 'LIVE' : 'STOPPED'}
                  </span>
                </div>

                {/* Frequency Visualization */}
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-slate-300 mb-2">Frequency Bands</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-emerald-400">Low</span>
                      <span className="text-emerald-400 font-mono">{frequencyPeaks.low.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded h-1.5">
                      <div className="h-1.5 rounded bg-emerald-500 transition-all duration-200" style={{ width: `${frequencyPeaks.low}%` }}></div>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-amber-400">Mid</span>
                      <span className="text-amber-400 font-mono">{frequencyPeaks.mid.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded h-1.5">
                      <div className="h-1.5 rounded bg-amber-500 transition-all duration-200" style={{ width: `${frequencyPeaks.mid}%` }}></div>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-red-400">High</span>
                      <span className="text-red-400 font-mono">{frequencyPeaks.high.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded h-1.5">
                      <div className="h-1.5 rounded bg-red-500 transition-all duration-200" style={{ width: `${frequencyPeaks.high}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Panel - Horizontal Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4 h-64 flex-shrink-0">
          {/* Recent Alerts */}
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4 overflow-hidden">
            <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
              <Bell className="w-4 h-4 text-red-400" />
              Recent Alerts
            </h2>

            <div className="space-y-2 h-48 overflow-y-auto">
              {alerts.slice(0, 4).map((alert) => (
                <div key={alert.id} className="p-3 rounded-lg border border-red-500/30 bg-red-500/10">
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-3 h-3" />
                      <span className="font-medium text-xs">{alert.type}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 mb-1">{alert.description}</p>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{alert.source}</span>
                    <span>{alert.timestamp}</span>
                  </div>
                </div>
              ))}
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
                <span className="text-xs text-slate-400 ml-2">({speakers.filter(s => s.active).length} active)</span>
              )}
            </h2>

            <div className="space-y-3 h-48 overflow-y-auto">
              {/* Waiting state — not yet streaming */}
              {!isStreaming && speakers.length === 0 && (
                <div className="flex flex-col items-center justify-center h-32 text-center">
                  <Mic className="w-8 h-8 text-slate-600 mb-2" />
                  <p className="text-slate-500 text-sm">Click <span className="text-white font-medium">Start Analysis</span> at the top right to detect speakers</p>
                </div>
              )}

              {/* First-chunk loading — streaming but no diarization result yet */}
              {isStreaming && speakers.length === 0 && (
                <div className="flex flex-col items-center justify-center h-32 text-center">
                  <div className="w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full animate-spin mb-2" />
                  <p className="text-slate-400 text-sm">Listening for speakers...</p>
                  <p className="text-slate-500 text-xs mt-1">First result in ~15 seconds</p>
                </div>
              )}

              {/* Diarization error */}
              {diarizationError && (
                <div className="p-2 rounded bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                  {diarizationError}
                </div>
              )}

              {/* Speaker cards */}
              {speakers.map((speaker) => (
                <div key={speaker.id} className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-300 ${speaker.active
                  ? 'bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-green-500/30 shadow-lg'
                  : 'bg-slate-900/50 border-slate-600/30'
                  }`}>
                  <div className="flex items-center gap-3">
                    {/* Avatar */}
                    <div className={`relative w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-200 ${speaker.active
                      ? 'bg-gradient-to-br from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/30'
                      : 'bg-slate-700 text-slate-400'
                      }`}>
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

                    {/* Info */}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{speaker.name}</span>
                        {speaker.active ? (
                          <div className="flex space-x-0.5 items-end h-4">
                            {[0, 100, 200, 50].map((delay, i) => (
                              <div key={i} className="w-0.5 bg-green-400 rounded animate-bounce"
                                style={{ height: `${8 + i * 2}px`, animationDelay: `${delay}ms` }} />
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">Idle</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {speaker.active ? '🟢 Speaking now' : `Last active: ${speaker.lastActive}`}
                      </div>
                      {/* Latest text snippet */}
                      {speaker.segments && speaker.segments.length > 0 && (
                        <div className="text-xs text-slate-500 mt-1 italic truncate max-w-[140px]">
                          "{speaker.segments[speaker.segments.length - 1].text}"
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Confidence */}
                  <div className="text-right">
                    <div className="text-xs text-slate-400 mb-1">Confidence</div>
                    <div className={`text-sm font-bold ${speaker.confidence > 80 ? 'text-green-400' :
                      speaker.confidence > 60 ? 'text-yellow-400' : 'text-red-400'
                      }`}>
                      {speaker.confidence}%
                    </div>
                    {/* Mini confidence bar */}
                    <div className="w-12 h-1 bg-slate-700 rounded mt-1 ml-auto">
                      <div
                        className={`h-1 rounded transition-all duration-500 ${speaker.confidence > 80 ? 'bg-green-400' :
                          speaker.confidence > 60 ? 'bg-yellow-400' : 'bg-red-400'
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

            <div className="space-y-3 h-48 overflow-y-auto">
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

              {/* System Health Indicators */}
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