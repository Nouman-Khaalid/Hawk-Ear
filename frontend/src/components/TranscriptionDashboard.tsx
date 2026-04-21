import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Mic,
  MicOff,
  Download,
  Upload,
  Settings,
  FileText,
  Users,
  Clock,
  Star,
  Search,
  Trash2,
  Eye,
  X,
  FileDown
} from 'lucide-react';
import AudioVisualizer from './AudioVisualizer';

interface TranscriptSegment {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
  speaker?: string;
  confidence: number;
}

interface TranscriptionResult {
  id: string;
  title: string;
  sourceType: 'upload' | 'recording';
  fullText: string;
  segments: TranscriptSegment[];
  speakerCount: number;
  speakers: string[];
  language: string;
  duration: number;
  createdAt: string;
  sizeBytes?: number;
}

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'auto', name: 'Auto-detect' }
];

const MOCK_PHRASES = [
  'Good morning, thanks for joining the call today.',
  'We reviewed the quarterly numbers and they exceeded expectations.',
  'Let me pull up the dashboard to share the latest figures.',
  'I think the deployment should happen after the security review completes.',
  'Can you confirm whether the alert was acknowledged by the on-call engineer?',
  'The stream from camera seven dropped again around two AM.',
  'We need to escalate that to the network team first thing tomorrow.',
  'Understood, I will open a ticket with all the context attached.',
  'Perfect, let us regroup after lunch to go over the action items.',
  'One quick note on the compliance request from legal last week.',
  'That makes sense, I will follow up with the stakeholders by end of day.'
];

const SEED_TRANSCRIPTS: TranscriptionResult[] = [
  {
    id: 'tr-demo-1',
    title: 'Weekly SOC Standup — April 15',
    sourceType: 'upload',
    fullText:
      'Good morning team. We had three critical alerts this week all related to after-hours access. Sarah is investigating the root cause and will share findings by Friday. Marcus has the camera rollout on track.',
    segments: [
      {
        id: 's1',
        startTime: 0,
        endTime: 3.2,
        text: 'Good morning team.',
        speaker: 'Speaker 1',
        confidence: 0.97
      },
      {
        id: 's2',
        startTime: 3.4,
        endTime: 10.1,
        text: 'We had three critical alerts this week all related to after-hours access.',
        speaker: 'Speaker 1',
        confidence: 0.94
      },
      {
        id: 's3',
        startTime: 10.4,
        endTime: 17.8,
        text: 'Sarah is investigating the root cause and will share findings by Friday.',
        speaker: 'Speaker 2',
        confidence: 0.91
      },
      {
        id: 's4',
        startTime: 18.2,
        endTime: 22.0,
        text: 'Marcus has the camera rollout on track.',
        speaker: 'Speaker 3',
        confidence: 0.88
      }
    ],
    speakerCount: 3,
    speakers: ['Speaker 1', 'Speaker 2', 'Speaker 3'],
    language: 'en',
    duration: 22.0,
    createdAt: '2026-04-15T14:30:00Z',
    sizeBytes: 1_842_000
  },
  {
    id: 'tr-demo-2',
    title: 'Lobby Camera — Incident Review',
    sourceType: 'recording',
    fullText:
      'The incident occurred around 11:42 PM. The subject approached the main entrance and lingered for approximately four minutes before leaving. Security was notified but no alarm was triggered.',
    segments: [
      {
        id: 's1',
        startTime: 0,
        endTime: 4.5,
        text: 'The incident occurred around 11:42 PM.',
        speaker: 'Speaker 1',
        confidence: 0.96
      },
      {
        id: 's2',
        startTime: 4.8,
        endTime: 13.2,
        text: 'The subject approached the main entrance and lingered for approximately four minutes before leaving.',
        speaker: 'Speaker 1',
        confidence: 0.89
      },
      {
        id: 's3',
        startTime: 13.6,
        endTime: 18.0,
        text: 'Security was notified but no alarm was triggered.',
        speaker: 'Speaker 2',
        confidence: 0.92
      }
    ],
    speakerCount: 2,
    speakers: ['Speaker 1', 'Speaker 2'],
    language: 'en',
    duration: 18.0,
    createdAt: '2026-04-17T23:00:00Z'
  }
];

const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms
    .toString()
    .padStart(2, '0')}`;
};

const generateMockTranscript = (
  options: {
    title: string;
    sourceType: 'upload' | 'recording';
    language: string;
    speakerDetection: boolean;
    sizeBytes?: number;
    approxDurationSec?: number;
  }
): TranscriptionResult => {
  const segmentCount = 4 + Math.floor(Math.random() * 4);
  const speakers = options.speakerDetection
    ? ['Speaker 1', 'Speaker 2', Math.random() < 0.5 ? 'Speaker 3' : null].filter(Boolean) as string[]
    : [];

  let cursor = 0;
  const segments: TranscriptSegment[] = Array.from({ length: segmentCount }, (_, i) => {
    const dur = 3 + Math.random() * 6;
    const start = cursor;
    const end = cursor + dur;
    cursor = end + 0.2 + Math.random() * 0.6;
    const speaker = options.speakerDetection
      ? speakers[i % speakers.length]
      : undefined;
    const text = MOCK_PHRASES[(i * 3 + Math.floor(Math.random() * MOCK_PHRASES.length)) % MOCK_PHRASES.length];
    return {
      id: `seg-${i + 1}`,
      startTime: start,
      endTime: end,
      text,
      speaker,
      confidence: 0.82 + Math.random() * 0.16
    };
  });

  return {
    id: `tr-${Date.now().toString(36)}`,
    title: options.title,
    sourceType: options.sourceType,
    fullText: segments.map((s) => s.text).join(' '),
    segments,
    speakerCount: speakers.length,
    speakers,
    language: options.language === 'auto' ? 'en' : options.language,
    duration: options.approxDurationSec ?? cursor,
    createdAt: new Date().toISOString(),
    sizeBytes: options.sizeBytes
  };
};

export const TranscriptionDashboard: React.FC = () => {
  // Transcript library
  const [transcripts, setTranscripts] = useState<TranscriptionResult[]>(SEED_TRANSCRIPTS);
  const [activeResult, setActiveResult] = useState<TranscriptionResult | null>(null);

  // Transcription state
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);

  // Recording
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  // Upload
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Options
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [enableSpeakerDetection, setEnableSpeakerDetection] = useState(true);

  // Library filters
  const [librarySearch, setLibrarySearch] = useState('');
  const [speakerFilter, setSpeakerFilter] = useState<string>('all');

  // Viewer
  const [viewingTranscript, setViewingTranscript] = useState<TranscriptionResult | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TranscriptionResult | null>(null);

  // Toast
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Live visualizer data (updated from mic analyser)
  const [visualizerData, setVisualizerData] = useState<number[]>(new Array(128).fill(0));

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioUrlRef = useRef<string | null>(null);
  const recordedDurationRef = useRef(0);
  const recordingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const flash = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 2500);
  };

  const allSpeakers = useMemo(() => {
    const set = new Set<string>();
    transcripts.forEach((t) => t.speakers.forEach((s) => set.add(s)));
    return Array.from(set).sort();
  }, [transcripts]);

  const filteredTranscripts = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return transcripts.filter((t) => {
      const matchesSearch =
        q === '' ||
        t.title.toLowerCase().includes(q) ||
        t.fullText.toLowerCase().includes(q) ||
        t.speakers.some((s) => s.toLowerCase().includes(q));
      const matchesSpeaker = speakerFilter === 'all' || t.speakers.includes(speakerFilter);
      return matchesSearch && matchesSpeaker;
    });
  }, [transcripts, librarySearch, speakerFilter]);

  const cleanupRecording = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaRecorderRef.current?.stream) {
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setVisualizerData(new Array(128).fill(0));
  };

  const startVisualizerLoop = () => {
    const update = () => {
      if (!analyserRef.current) return;
      const buffer = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteTimeDomainData(buffer);
      const normalized = Array.from(buffer).map((v) => (v - 128) / 128);
      setVisualizerData(normalized);
      animationFrameRef.current = requestAnimationFrame(update);
    };
    animationFrameRef.current = requestAnimationFrame(update);
  };

  const startRecording = async () => {
    setTranscribeError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 16000 }
      });

      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = URL.createObjectURL(audioBlob);
        audioChunksRef.current = [];
      };

      recorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordedDurationRef.current = 0;
      setActiveResult(null);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          const next = prev + 1;
          recordedDurationRef.current = next;
          return next;
        });
      }, 1000);

      startVisualizerLoop();
      flash('success', 'Recording started');
    } catch (err) {
      flash('error', 'Microphone access denied or unavailable');
      setTranscribeError('Could not access microphone. Please check permissions.');
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state !== 'inactive') {
      mediaRecorderRef.current?.stop();
    }
    setIsRecording(false);
    cleanupRecording();
    flash('success', `Recorded ${formatTime(recordedDurationRef.current)}`);
  };

  const performTranscription = async () => {
    setIsTranscribing(true);
    setTranscribeError(null);
    setActiveResult(null);

    await new Promise((r) => setTimeout(r, 1200));

    try {
      const result = generateMockTranscript({
        title: `Recording · ${new Date().toLocaleString()}`,
        sourceType: 'recording',
        language: selectedLanguage,
        speakerDetection: enableSpeakerDetection,
        approxDurationSec: recordedDurationRef.current || undefined
      });
      setActiveResult(result);
      flash('success', 'Transcript generated');
    } catch (err) {
      setTranscribeError(err instanceof Error ? err.message : 'Transcription failed');
      flash('error', 'Transcription failed');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSelectedFile(file);
    setActiveResult(null);
    setTranscribeError(null);
    flash('success', `Selected: ${file.name}`);
  };

  const transcribeSelectedFile = async () => {
    if (!selectedFile) return;
    setIsTranscribing(true);
    setTranscribeError(null);
    setActiveResult(null);

    await new Promise((r) => setTimeout(r, 1500));

    try {
      const result = generateMockTranscript({
        title: selectedFile.name,
        sourceType: 'upload',
        language: selectedLanguage,
        speakerDetection: enableSpeakerDetection,
        sizeBytes: selectedFile.size
      });
      setActiveResult(result);
      flash('success', 'Transcript generated');
    } catch (err) {
      setTranscribeError(err instanceof Error ? err.message : 'Transcription failed');
      flash('error', 'Transcription failed');
    } finally {
      setIsTranscribing(false);
    }
  };

  const clearCurrentResult = () => {
    setActiveResult(null);
    setSelectedFile(null);
    setRecordingTime(0);
    recordedDurationRef.current = 0;
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  };

  const saveToLibrary = () => {
    if (!activeResult) return;
    if (transcripts.some((t) => t.id === activeResult.id)) {
      flash('error', 'Already saved to library');
      return;
    }
    setTranscripts((prev) => [activeResult, ...prev]);
    flash('success', 'Saved to library');
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const title = deleteTarget.title;
    setTranscripts((prev) => prev.filter((t) => t.id !== deleteTarget.id));
    if (activeResult?.id === deleteTarget.id) setActiveResult(null);
    if (viewingTranscript?.id === deleteTarget.id) setViewingTranscript(null);
    setDeleteTarget(null);
    flash('success', `Deleted "${title}"`);
  };

  const escapeCSV = (v: unknown) => {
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

  const safeFilename = (name: string) =>
    name.replace(/[^a-z0-9._-]+/gi, '_').slice(0, 80) || 'transcript';

  const exportTranscriptTxt = (t: TranscriptionResult) => {
    const content = t.segments
      .map((seg) => {
        const timeStr = `[${formatTime(seg.startTime)} - ${formatTime(seg.endTime)}]`;
        const speakerStr = seg.speaker ? `${seg.speaker}: ` : '';
        const confStr = ` (${(seg.confidence * 100).toFixed(1)}%)`;
        return `${timeStr} ${speakerStr}${seg.text}${confStr}`;
      })
      .join('\n');
    const header = `# ${t.title}\n# Duration: ${formatTime(t.duration)} | Language: ${t.language}\n\n`;
    downloadBlob(header + content, 'text/plain;charset=utf-8;', `${safeFilename(t.title)}.txt`);
    flash('success', 'Downloaded TXT');
  };

  const exportTranscriptCsv = (t: TranscriptionResult) => {
    const headers = ['segment', 'startTime', 'endTime', 'speaker', 'confidence', 'text'];
    const rows = t.segments.map((seg, idx) =>
      [idx + 1, seg.startTime.toFixed(2), seg.endTime.toFixed(2), seg.speaker ?? '', (seg.confidence * 100).toFixed(1) + '%', seg.text]
        .map(escapeCSV)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    downloadBlob(csv, 'text/csv;charset=utf-8;', `${safeFilename(t.title)}.csv`);
    flash('success', 'Downloaded CSV');
  };

  useEffect(() => {
    return () => {
      cleanupRecording();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  const formatBytes = (bytes?: number) => {
    if (!bytes) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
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

      <div className="h-full flex flex-col p-6 space-y-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-3">
              <FileText className="h-8 w-8 text-blue-400" />
              <div>
                <h1 className="text-2xl font-bold text-white">Speech Transcription</h1>
                <p className="text-slate-400">Record audio and convert speech to text</p>
              </div>
            </div>
            <div className="flex items-center space-x-4 flex-wrap">
              <div className="flex items-center space-x-2">
                <Settings className="h-5 w-5 text-slate-400" />
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="bg-slate-700/50 border border-slate-600/50 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-slate-700 text-white">
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center space-x-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableSpeakerDetection}
                  onChange={(e) => setEnableSpeakerDetection(e.target.checked)}
                  className="rounded border-slate-500 text-blue-500 focus:ring-blue-500 bg-slate-700"
                />
                <span className="text-slate-300">Speaker Detection</span>
              </label>
            </div>
          </div>
        </div>

        {/* Recording / Upload Controls */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-8">
          <div className="text-center space-y-6">
            <div className="flex justify-center items-center h-24 w-full bg-slate-900/50 rounded-xl mb-6 overflow-hidden relative">
              <AudioVisualizer audioData={visualizerData} isActive={isRecording} width={600} height={96} />
              <div className="absolute top-2 right-2 text-xs text-slate-500 font-mono">
                {isRecording ? 'RECORDING' : 'IDLE'}
              </div>
            </div>

            <div className="flex justify-center">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isTranscribing}
                className={`flex items-center space-x-3 px-8 py-4 rounded-full text-white font-semibold text-lg transition-all duration-200 ${
                  isRecording
                    ? 'bg-red-500 hover:bg-red-600 shadow-red-900/30'
                    : 'bg-blue-500 hover:bg-blue-600 shadow-blue-900/30'
                } shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isRecording ? (
                  <>
                    <MicOff className="h-6 w-6" />
                    <span>Stop Recording</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-6 w-6" />
                    <span>Start Recording</span>
                  </>
                )}
              </button>
            </div>

            {(isRecording || recordingTime > 0) && (
              <div className="flex items-center justify-center space-x-2 text-lg font-mono">
                <Clock className="h-5 w-5 text-slate-400" />
                <span className="text-slate-200">{formatTime(recordingTime)}</span>
              </div>
            )}

            {recordingTime > 0 && !isRecording && !activeResult && (
              <div className="flex justify-center space-x-4 flex-wrap gap-3">
                <button
                  onClick={performTranscription}
                  disabled={isTranscribing}
                  className="flex items-center space-x-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FileText className="h-5 w-5" />
                  <span>{isTranscribing ? 'Transcribing...' : 'Generate Transcript'}</span>
                </button>
                {audioUrlRef.current && (
                  <a
                    href={audioUrlRef.current}
                    download={`recording_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`}
                    className="flex items-center space-x-2 px-6 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg font-semibold transition-all duration-200"
                  >
                    <Download className="h-5 w-5" />
                    <span>Download Audio</span>
                  </a>
                )}
                <button
                  onClick={clearCurrentResult}
                  className="flex items-center space-x-2 px-6 py-3 bg-slate-600 hover:bg-slate-500 text-white rounded-lg font-semibold transition-all duration-200"
                >
                  <X className="h-5 w-5" />
                  <span>Discard</span>
                </button>
              </div>
            )}

            {!isRecording && recordingTime === 0 && !activeResult && (
              <div className="border-t border-slate-600/50 pt-6">
                <p className="text-slate-400 text-center mb-4">Or upload an existing audio file</p>
                <div className="flex justify-center flex-wrap gap-3">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isTranscribing}
                    className="flex items-center space-x-2 px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Upload className="h-5 w-5" />
                    <span>Upload Audio File</span>
                  </button>
                  {selectedFile && (
                    <>
                      <button
                        onClick={transcribeSelectedFile}
                        disabled={isTranscribing}
                        className="flex items-center space-x-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FileText className="h-5 w-5" />
                        <span>{isTranscribing ? 'Transcribing...' : 'Generate Transcript'}</span>
                      </button>
                      <button
                        onClick={() => setSelectedFile(null)}
                        className="flex items-center space-x-2 px-6 py-3 bg-slate-600 hover:bg-slate-500 text-white rounded-lg font-semibold transition-all duration-200"
                      >
                        <X className="h-5 w-5" />
                        <span>Remove</span>
                      </button>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>
                {selectedFile ? (
                  <div className="mt-3 inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/30 text-purple-200 rounded-lg px-4 py-2 text-sm">
                    <FileText className="h-4 w-4" />
                    <span className="font-medium">{selectedFile.name}</span>
                    <span className="text-purple-300/70">· {formatBytes(selectedFile.size)}</span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 text-center mt-2">
                    Supported formats: MP3, WAV, FLAC, M4A, WebM
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Transcribing */}
        {isTranscribing && (
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-8">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <div>
                <h3 className="text-lg font-semibold text-white">Processing Audio...</h3>
                <p className="text-slate-400">Generating mock transcript</p>
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {transcribeError && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center">
                  <span className="text-red-400 text-sm font-semibold">!</span>
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-red-300">Transcription Error</h3>
                <p className="text-sm text-red-200">{transcribeError}</p>
              </div>
              <button
                onClick={() => setTranscribeError(null)}
                className="text-red-400 hover:text-red-200 text-sm font-medium"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Current Result */}
        {activeResult && <ResultCard result={activeResult} onExportTxt={exportTranscriptTxt} onExportCsv={exportTranscriptCsv} onSave={saveToLibrary} onClear={clearCurrentResult} formatTime={formatTime} />}

        {/* Library */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-400" />
              Transcript Library
              <span className="text-sm text-slate-400 font-normal">
                ({filteredTranscripts.length}/{transcripts.length})
              </span>
            </h2>
          </div>

          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search by title, text, or speaker..."
                className="pl-9 pr-4 py-2 w-full bg-slate-700/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            <select
              value={speakerFilter}
              onChange={(e) => setSpeakerFilter(e.target.value)}
              className="px-4 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm min-w-[160px]"
            >
              <option value="all">All Speakers</option>
              {allSpeakers.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {(librarySearch || speakerFilter !== 'all') && (
              <button
                onClick={() => {
                  setLibrarySearch('');
                  setSpeakerFilter('all');
                }}
                className="px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-lg text-sm border border-slate-600/30"
              >
                Clear
              </button>
            )}
          </div>

          <div className="space-y-3">
            {filteredTranscripts.length === 0 ? (
              <div className="text-center py-10 text-slate-500">
                <FileText className="h-10 w-10 mx-auto mb-2 text-slate-600" />
                <p className="text-sm">
                  {transcripts.length === 0
                    ? 'No transcripts yet. Record or upload audio to get started.'
                    : 'No transcripts match your filters.'}
                </p>
              </div>
            ) : (
              filteredTranscripts.map((t) => (
                <div
                  key={t.id}
                  className="border border-slate-600/50 rounded-lg p-4 hover:bg-slate-700/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-semibold text-white truncate">{t.title}</h3>
                        <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded">
                          {t.sourceType}
                        </span>
                        <span className="text-xs bg-green-500/20 text-green-300 px-2 py-0.5 rounded">
                          {t.language.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mb-2 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTime(t.duration)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {t.speakerCount} speaker{t.speakerCount !== 1 ? 's' : ''}
                        </span>
                        <span>{new Date(t.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-sm text-slate-300 line-clamp-2">{t.fullText}</p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => setViewingTranscript(t)}
                        className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                        title="View"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => exportTranscriptTxt(t)}
                        className="p-2 text-slate-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                        title="Download TXT"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => exportTranscriptCsv(t)}
                        className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-lg transition-colors"
                        title="Download CSV"
                      >
                        <FileDown className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(t)}
                        className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Viewer modal */}
      {viewingTranscript && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setViewingTranscript(null)}
        >
          <div
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-slate-700">
              <div>
                <h2 className="text-xl font-bold text-white">{viewingTranscript.title}</h2>
                <div className="flex gap-3 text-xs text-slate-400 mt-1 flex-wrap">
                  <span>{formatTime(viewingTranscript.duration)}</span>
                  <span>·</span>
                  <span>{viewingTranscript.speakerCount} speakers</span>
                  <span>·</span>
                  <span>{viewingTranscript.language.toUpperCase()}</span>
                  <span>·</span>
                  <span>{new Date(viewingTranscript.createdAt).toLocaleString()}</span>
                </div>
              </div>
              <button
                onClick={() => setViewingTranscript(null)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-slate-700/30 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-300 mb-2">Full Transcript</h3>
                <p className="text-slate-100 leading-relaxed">{viewingTranscript.fullText}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-300 mb-3">Detailed Segments</h3>
                <div className="space-y-2">
                  {viewingTranscript.segments.map((seg, idx) => (
                    <div key={seg.id} className="border border-slate-600/50 rounded-lg p-3">
                      <div className="flex items-center gap-3 text-xs text-slate-400 mb-1 flex-wrap">
                        <span className="bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded">#{idx + 1}</span>
                        <span>
                          {formatTime(seg.startTime)} - {formatTime(seg.endTime)}
                        </span>
                        {seg.speaker && (
                          <span className="bg-green-500/20 text-green-300 px-2 py-0.5 rounded">
                            {seg.speaker}
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-yellow-400 ml-auto">
                          <Star className="h-3 w-3 fill-current" />
                          {(seg.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                      <p className="text-slate-100 text-sm">{seg.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 p-6 border-t border-slate-700">
              <button
                onClick={() => exportTranscriptTxt(viewingTranscript)}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors"
              >
                <Download className="h-4 w-4" />
                TXT
              </button>
              <button
                onClick={() => exportTranscriptCsv(viewingTranscript)}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-medium transition-colors"
              >
                <FileDown className="h-4 w-4" />
                CSV
              </button>
              <button
                onClick={() => setViewingTranscript(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-white text-center mb-2">Delete Transcript</h3>
            <p className="text-slate-400 text-center mb-6">
              Delete <span className="text-white font-semibold">{deleteTarget.title}</span>? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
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

interface ResultCardProps {
  result: TranscriptionResult;
  onExportTxt: (r: TranscriptionResult) => void;
  onExportCsv: (r: TranscriptionResult) => void;
  onSave: () => void;
  onClear: () => void;
  formatTime: (s: number) => string;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onExportTxt, onExportCsv, onSave, onClear, formatTime }) => (
  <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6 space-y-6">
    <div className="flex items-center justify-between flex-wrap gap-3">
      <div className="flex items-center space-x-3">
        <FileText className="h-6 w-6 text-green-400" />
        <div>
          <h2 className="text-xl font-semibold text-white">Transcription Result</h2>
          <div className="flex items-center space-x-4 text-sm text-slate-400 flex-wrap">
            <span className="flex items-center space-x-1">
              <Clock className="h-4 w-4" />
              <span>{formatTime(result.duration)}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Users className="h-4 w-4" />
              <span>
                {result.speakerCount} Speaker{result.speakerCount !== 1 ? 's' : ''}
              </span>
            </span>
            <span>Language: {result.language.toUpperCase()}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={onSave}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
        >
          <FileText className="h-4 w-4" />
          <span>Save to Library</span>
        </button>
        <button
          onClick={() => onExportTxt(result)}
          className="flex items-center space-x-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors"
        >
          <Download className="h-4 w-4" />
          <span>TXT</span>
        </button>
        <button
          onClick={() => onExportCsv(result)}
          className="flex items-center space-x-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-medium transition-colors"
        >
          <FileDown className="h-4 w-4" />
          <span>CSV</span>
        </button>
        <button
          onClick={onClear}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
        >
          <X className="h-4 w-4" />
          <span>Clear</span>
        </button>
      </div>
    </div>

    <div className="bg-slate-700/30 rounded-lg p-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-2">Full Transcript</h3>
      <p className="text-slate-100 leading-relaxed">{result.fullText}</p>
    </div>

    <div>
      <h3 className="text-sm font-semibold text-slate-300 mb-4">Detailed Segments</h3>
      <div className="space-y-3">
        {result.segments.map((segment, index) => (
          <div
            key={segment.id}
            className="border border-slate-600/50 rounded-lg p-4 hover:bg-slate-700/30 transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-4 text-sm text-slate-400 mb-2 flex-wrap">
                  <span className="bg-blue-500/20 text-blue-300 px-2 py-1 rounded text-xs font-medium">
                    #{index + 1}
                  </span>
                  <span>
                    {formatTime(segment.startTime)} - {formatTime(segment.endTime)}
                  </span>
                  {segment.speaker && (
                    <span className="bg-green-500/20 text-green-300 px-2 py-1 rounded text-xs font-medium">
                      {segment.speaker}
                    </span>
                  )}
                </div>
                <p className="text-slate-100">{segment.text}</p>
              </div>
              <div className="flex items-center space-x-1 text-yellow-400 flex-shrink-0 ml-3">
                <Star className="h-4 w-4 fill-current" />
                <span className="text-sm font-medium">{(segment.confidence * 100).toFixed(1)}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default TranscriptionDashboard;
