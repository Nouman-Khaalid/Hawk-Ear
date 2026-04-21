import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
    Mic,
    MicOff,
    Download,
    Upload,
    Users,
    Clock,
    Star,
    FileText,
    Activity,
    Search,
    Trash2,
    Eye,
    X,
    FileDown,
    Filter,
    SlidersHorizontal
} from 'lucide-react';
import AudioVisualizer from './AudioVisualizer';

interface DiarizationSegment {
    id: string;
    start: number;
    end: number;
    speaker: string;
    confidence: number;
    text?: string;
}

interface DiarizationSession {
    id: string;
    title: string;
    sourceType: 'upload' | 'recording';
    segments: DiarizationSegment[];
    speakers: string[];
    num_speakers: number;
    duration: number;
    createdAt: string;
    sizeBytes?: number;
}

const SPEAKER_COLORS: { bg: string; hex: string; ring: string }[] = [
    { bg: 'bg-blue-500', hex: '#3b82f6', ring: 'ring-blue-500' },
    { bg: 'bg-green-500', hex: '#22c55e', ring: 'ring-green-500' },
    { bg: 'bg-purple-500', hex: '#a855f7', ring: 'ring-purple-500' },
    { bg: 'bg-yellow-500', hex: '#eab308', ring: 'ring-yellow-500' },
    { bg: 'bg-pink-500', hex: '#ec4899', ring: 'ring-pink-500' },
    { bg: 'bg-red-500', hex: '#ef4444', ring: 'ring-red-500' },
    { bg: 'bg-indigo-500', hex: '#6366f1', ring: 'ring-indigo-500' },
    { bg: 'bg-orange-500', hex: '#f97316', ring: 'ring-orange-500' },
    { bg: 'bg-teal-500', hex: '#14b8a6', ring: 'ring-teal-500' }
];

const MOCK_UTTERANCES = [
    'So when we look at the quarterly numbers, overall growth was strong.',
    'I agree, but we need to double check the conversion rates on the new landing page.',
    'Right, and marketing still owes us the updated attribution report.',
    'Can someone remind me who is on point for the security audit next week?',
    'That falls under the compliance team — Marcus has the lead on that one.',
    'Great, then let us circle back after the audit kickoff call Friday.',
    'Moving on, did anyone review the incident report from last Tuesday?',
    'Yes, I signed off on it this morning, just waiting on final sign-off from legal.',
    'Perfect. Anything else before we wrap up?',
    'One quick thing — the on-call rotation needs an update for April.',
    'I will take care of that by end of day, thanks for flagging.',
    'Let us also make sure we add the new hire to the access list.',
    'Good call. Alright, that is all from me, thanks everyone.'
];

const SEED_SESSIONS: DiarizationSession[] = [
    {
        id: 'di-demo-1',
        title: 'Board Meeting · Monthly Review',
        sourceType: 'upload',
        segments: [
            { id: 's1', start: 0, end: 4.2, speaker: 'Speaker 1', confidence: 0.96, text: MOCK_UTTERANCES[0] },
            { id: 's2', start: 4.5, end: 10.8, speaker: 'Speaker 2', confidence: 0.91, text: MOCK_UTTERANCES[1] },
            { id: 's3', start: 11.0, end: 15.5, speaker: 'Speaker 1', confidence: 0.89, text: MOCK_UTTERANCES[2] },
            { id: 's4', start: 15.7, end: 20.4, speaker: 'Speaker 3', confidence: 0.94, text: MOCK_UTTERANCES[3] },
            { id: 's5', start: 20.6, end: 26.3, speaker: 'Speaker 2', confidence: 0.87, text: MOCK_UTTERANCES[4] },
            { id: 's6', start: 26.5, end: 31.0, speaker: 'Speaker 1', confidence: 0.93, text: MOCK_UTTERANCES[5] }
        ],
        speakers: ['Speaker 1', 'Speaker 2', 'Speaker 3'],
        num_speakers: 3,
        duration: 31.0,
        createdAt: '2026-04-15T10:30:00Z',
        sizeBytes: 2_410_000
    },
    {
        id: 'di-demo-2',
        title: 'Incident Debrief · Lobby Camera',
        sourceType: 'recording',
        segments: [
            { id: 's1', start: 0, end: 3.8, speaker: 'Speaker 1', confidence: 0.92, text: MOCK_UTTERANCES[6] },
            { id: 's2', start: 4.0, end: 10.1, speaker: 'Speaker 2', confidence: 0.88, text: MOCK_UTTERANCES[7] },
            { id: 's3', start: 10.4, end: 13.0, speaker: 'Speaker 1', confidence: 0.95, text: MOCK_UTTERANCES[8] },
            { id: 's4', start: 13.3, end: 18.6, speaker: 'Speaker 2', confidence: 0.73, text: MOCK_UTTERANCES[9] }
        ],
        speakers: ['Speaker 1', 'Speaker 2'],
        num_speakers: 2,
        duration: 18.6,
        createdAt: '2026-04-17T16:45:00Z'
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

const getSpeakerIndex = (speaker: string): number => {
    let hash = 0;
    for (let i = 0; i < speaker.length; i++) {
        hash = speaker.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash) % SPEAKER_COLORS.length;
};

const getSpeakerColor = (speaker: string) => SPEAKER_COLORS[getSpeakerIndex(speaker)];

const generateMockDiarization = (options: {
    title: string;
    sourceType: 'upload' | 'recording';
    minSpeakers: number;
    maxSpeakers: number;
    sizeBytes?: number;
    approxDurationSec?: number;
}): DiarizationSession => {
    const speakerCount = Math.max(
        1,
        Math.min(
            options.maxSpeakers,
            Math.max(
                options.minSpeakers,
                Math.min(5, Math.max(2, Math.round(options.minSpeakers + Math.random() * (options.maxSpeakers - options.minSpeakers))))
            )
        )
    );
    const speakers = Array.from({ length: speakerCount }, (_, i) => `Speaker ${i + 1}`);

    const targetDuration = options.approxDurationSec && options.approxDurationSec > 0
        ? options.approxDurationSec
        : 25 + Math.random() * 50;

    const segments: DiarizationSegment[] = [];
    let cursor = 0;
    let idx = 0;
    let lastSpeaker = '';

    while (cursor < targetDuration && idx < 40) {
        const segDur = 2 + Math.random() * 6;
        const end = Math.min(targetDuration, cursor + segDur);
        let speaker = speakers[Math.floor(Math.random() * speakers.length)];
        if (speakers.length > 1 && speaker === lastSpeaker) {
            speaker = speakers[(speakers.indexOf(speaker) + 1) % speakers.length];
        }
        lastSpeaker = speaker;
        segments.push({
            id: `seg-${idx + 1}`,
            start: parseFloat(cursor.toFixed(2)),
            end: parseFloat(end.toFixed(2)),
            speaker,
            confidence: 0.65 + Math.random() * 0.33,
            text: MOCK_UTTERANCES[(idx * 2 + Math.floor(Math.random() * MOCK_UTTERANCES.length)) % MOCK_UTTERANCES.length]
        });
        cursor = end + 0.1 + Math.random() * 0.4;
        idx++;
    }

    const usedSpeakers = Array.from(new Set(segments.map((s) => s.speaker))).sort();

    return {
        id: `di-${Date.now().toString(36)}-${Math.floor(Math.random() * 10000).toString(36)}`,
        title: options.title,
        sourceType: options.sourceType,
        segments,
        speakers: usedSpeakers,
        num_speakers: usedSpeakers.length,
        duration: parseFloat(cursor.toFixed(2)),
        createdAt: new Date().toISOString(),
        sizeBytes: options.sizeBytes
    };
};

const formatBytes = (bytes?: number): string => {
    if (!bytes || bytes <= 0) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
};

const escapeCSV = (v: unknown): string => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const safeFilename = (name: string): string =>
    name.replace(/[^a-z0-9._-]+/gi, '_').slice(0, 80) || 'diarization';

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

export const DiarizationDashboard: React.FC = () => {
    // Library
    const [sessions, setSessions] = useState<DiarizationSession[]>(SEED_SESSIONS);
    const [activeSession, setActiveSession] = useState<DiarizationSession | null>(null);

    // Processing state
    const [isDiarizing, setIsDiarizing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Recording
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [visualizerData, setVisualizerData] = useState<number[]>(new Array(128).fill(0));

    // Upload
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    // Global options
    const [minSpeakers, setMinSpeakers] = useState(1);
    const [maxSpeakers, setMaxSpeakers] = useState(5);
    const [confidenceThreshold, setConfidenceThreshold] = useState(0);

    // Library filters
    const [librarySearch, setLibrarySearch] = useState('');
    const [librarySpeakerFilter, setLibrarySpeakerFilter] = useState<string>('all');

    // Active card filters
    const [activeSegmentSearch, setActiveSegmentSearch] = useState('');
    const [activeSpeakerFilter, setActiveSpeakerFilter] = useState<string>('all');

    // Modals
    const [viewingSession, setViewingSession] = useState<DiarizationSession | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<DiarizationSession | null>(null);

    // Toast
    const [toast, setToast] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null);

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

    const flash = (kind: 'success' | 'error' | 'info', text: string) => {
        setToast({ kind, text });
        window.setTimeout(() => setToast(null), 2800);
    };

    // Ensure max >= min and both valid
    useEffect(() => {
        if (Number.isFinite(minSpeakers) && Number.isFinite(maxSpeakers) && maxSpeakers < minSpeakers) {
            setMaxSpeakers(minSpeakers);
        }
    }, [minSpeakers, maxSpeakers]);

    const allLibrarySpeakers = useMemo(() => {
        const set = new Set<string>();
        sessions.forEach((s) => s.speakers.forEach((sp) => set.add(sp)));
        return Array.from(set).sort();
    }, [sessions]);

    const filteredSessions = useMemo(() => {
        const q = librarySearch.trim().toLowerCase();
        return sessions.filter((s) => {
            const matchesSearch =
                q === '' ||
                s.title.toLowerCase().includes(q) ||
                s.speakers.some((sp) => sp.toLowerCase().includes(q)) ||
                s.segments.some((seg) => (seg.text || '').toLowerCase().includes(q));
            const matchesSpeaker =
                librarySpeakerFilter === 'all' || s.speakers.includes(librarySpeakerFilter);
            return matchesSearch && matchesSpeaker;
        });
    }, [sessions, librarySearch, librarySpeakerFilter]);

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
            audioContextRef.current.close().catch(() => undefined);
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
        setError(null);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 16000 }
            });

            const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            const audioContext = new AudioCtx!();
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
            setActiveSession(null);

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
            console.error(err);
            setError('Could not access microphone. Please check browser permissions.');
            flash('error', 'Microphone access denied');
            setIsRecording(false);
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
        }
        setIsRecording(false);
        cleanupRecording();
        flash('info', `Recorded ${formatTime(recordedDurationRef.current)}`);
    };

    const runDiarization = async (opts: {
        title: string;
        sourceType: 'upload' | 'recording';
        sizeBytes?: number;
        approxDurationSec?: number;
    }) => {
        setIsDiarizing(true);
        setError(null);
        setActiveSession(null);

        await new Promise((r) => setTimeout(r, 1400));

        try {
            if (minSpeakers < 1 || maxSpeakers < minSpeakers) {
                throw new Error('Invalid speaker range. Min must be >= 1 and <= Max.');
            }
            const result = generateMockDiarization({
                title: opts.title,
                sourceType: opts.sourceType,
                minSpeakers,
                maxSpeakers,
                sizeBytes: opts.sizeBytes,
                approxDurationSec: opts.approxDurationSec
            });
            setActiveSession(result);
            setActiveSegmentSearch('');
            setActiveSpeakerFilter('all');
            flash('success', `Diarized into ${result.num_speakers} speaker${result.num_speakers !== 1 ? 's' : ''}`);
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Diarization failed';
            setError(msg);
            flash('error', msg);
        } finally {
            setIsDiarizing(false);
        }
    };

    const performDiarizationOnRecording = () => {
        runDiarization({
            title: `Recording · ${new Date().toLocaleString()}`,
            sourceType: 'recording',
            approxDurationSec: recordedDurationRef.current || undefined
        });
    };

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('audio/') && !/\.(mp3|wav|flac|m4a|webm|ogg|aac)$/i.test(file.name)) {
            flash('error', 'Please select a supported audio file');
            return;
        }
        setSelectedFile(file);
        setActiveSession(null);
        setError(null);
        flash('success', `Selected: ${file.name}`);
    };

    const diarizeSelectedFile = () => {
        if (!selectedFile) return;
        runDiarization({
            title: selectedFile.name,
            sourceType: 'upload',
            sizeBytes: selectedFile.size
        });
    };

    const clearCurrentResult = () => {
        setActiveSession(null);
        setSelectedFile(null);
        setRecordingTime(0);
        recordedDurationRef.current = 0;
        if (audioUrlRef.current) {
            URL.revokeObjectURL(audioUrlRef.current);
            audioUrlRef.current = null;
        }
        flash('info', 'Cleared');
    };

    const saveToLibrary = () => {
        if (!activeSession) return;
        if (sessions.some((s) => s.id === activeSession.id)) {
            flash('info', 'Already saved to library');
            return;
        }
        setSessions((prev) => [activeSession, ...prev]);
        flash('success', 'Saved to library');
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        const title = deleteTarget.title;
        setSessions((prev) => prev.filter((s) => s.id !== deleteTarget.id));
        if (activeSession?.id === deleteTarget.id) setActiveSession(null);
        if (viewingSession?.id === deleteTarget.id) setViewingSession(null);
        setDeleteTarget(null);
        flash('success', `Deleted "${title}"`);
    };

    const exportTxt = (session: DiarizationSession) => {
        const header = `# ${session.title}\n# Duration: ${formatTime(session.duration)} | Speakers: ${session.num_speakers}\n# Min confidence filter: ${(confidenceThreshold * 100).toFixed(0)}%\n\n`;
        const body = session.segments
            .filter((seg) => seg.confidence >= confidenceThreshold)
            .map((seg) => {
                const range = `[${formatTime(seg.start)} - ${formatTime(seg.end)}]`;
                const conf = `(${(seg.confidence * 100).toFixed(1)}%)`;
                const txt = seg.text ? ` ${seg.text}` : '';
                return `${range} ${seg.speaker}${txt} ${conf}`;
            })
            .join('\n');
        downloadBlob(header + body, 'text/plain;charset=utf-8;', `${safeFilename(session.title)}.txt`);
        flash('success', 'Downloaded TXT');
    };

    const exportCsv = (session: DiarizationSession) => {
        const headers = ['segment', 'start', 'end', 'duration', 'speaker', 'confidence', 'text'];
        const rows = session.segments
            .filter((seg) => seg.confidence >= confidenceThreshold)
            .map((seg, idx) =>
                [
                    idx + 1,
                    seg.start.toFixed(2),
                    seg.end.toFixed(2),
                    (seg.end - seg.start).toFixed(2),
                    seg.speaker,
                    (seg.confidence * 100).toFixed(1) + '%',
                    seg.text ?? ''
                ]
                    .map(escapeCSV)
                    .join(',')
            );
        const csv = [headers.join(','), ...rows].join('\n');
        downloadBlob(csv, 'text/csv;charset=utf-8;', `${safeFilename(session.title)}.csv`);
        flash('success', 'Downloaded CSV');
    };

    useEffect(() => {
        return () => {
            cleanupRecording();
            if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        };
    }, []);

    // Derived lists for the active card
    const activeFilteredSegments = useMemo(() => {
        if (!activeSession) return [];
        const q = activeSegmentSearch.trim().toLowerCase();
        return activeSession.segments.filter((seg) => {
            if (seg.confidence < confidenceThreshold) return false;
            if (activeSpeakerFilter !== 'all' && seg.speaker !== activeSpeakerFilter) return false;
            if (q === '') return true;
            return (
                seg.speaker.toLowerCase().includes(q) ||
                (seg.text || '').toLowerCase().includes(q)
            );
        });
    }, [activeSession, activeSegmentSearch, activeSpeakerFilter, confidenceThreshold]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            {toast && (
                <div
                    className={`fixed top-6 right-6 z-[60] px-5 py-3 rounded-xl shadow-2xl border text-sm font-medium ${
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

            <div className="h-full flex flex-col p-6 space-y-6 max-w-6xl mx-auto">
                {/* Header */}
                <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="flex items-center space-x-3">
                            <Users className="h-8 w-8 text-blue-400" />
                            <div>
                                <h1 className="text-2xl font-bold text-white">Speaker Diarization</h1>
                                <p className="text-slate-400">AI separation of multiple speakers in audio streams</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 flex-wrap">
                            <div className="flex items-center gap-2 text-sm text-slate-300">
                                <label htmlFor="min-spk">Min Speakers</label>
                                <input
                                    id="min-spk"
                                    type="number"
                                    min={1}
                                    max={10}
                                    value={minSpeakers}
                                    onChange={(e) => {
                                        const v = parseInt(e.target.value, 10);
                                        setMinSpeakers(Number.isFinite(v) ? Math.max(1, Math.min(10, v)) : 1);
                                    }}
                                    className="w-16 bg-slate-700/50 border border-slate-600 rounded px-2 py-1 text-white"
                                />
                            </div>
                            <div className="flex items-center gap-2 text-sm text-slate-300">
                                <label htmlFor="max-spk">Max Speakers</label>
                                <input
                                    id="max-spk"
                                    type="number"
                                    min={1}
                                    max={20}
                                    value={maxSpeakers}
                                    onChange={(e) => {
                                        const v = parseInt(e.target.value, 10);
                                        setMaxSpeakers(Number.isFinite(v) ? Math.max(1, Math.min(20, v)) : 1);
                                    }}
                                    className="w-16 bg-slate-700/50 border border-slate-600 rounded px-2 py-1 text-white"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Confidence threshold slider */}
                    <div className="mt-5 pt-5 border-t border-slate-700/50 flex items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-2 text-slate-300 text-sm">
                            <SlidersHorizontal className="h-4 w-4 text-cyan-400" />
                            <span className="font-medium">Min Confidence</span>
                        </div>
                        <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={Math.round(confidenceThreshold * 100)}
                            onChange={(e) => setConfidenceThreshold(parseInt(e.target.value, 10) / 100)}
                            className="flex-1 min-w-[200px] accent-cyan-500"
                        />
                        <span className="text-cyan-300 font-mono text-sm w-14 text-right">
                            {(confidenceThreshold * 100).toFixed(0)}%
                        </span>
                        {confidenceThreshold > 0 && (
                            <button
                                onClick={() => setConfidenceThreshold(0)}
                                className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded border border-slate-700 hover:border-slate-500"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </div>

                {/* Recording / Upload */}
                <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-8">
                    <div className="text-center space-y-6">
                        <div className="flex justify-center items-center h-24 w-full bg-slate-900/50 rounded-xl mb-6 overflow-hidden relative border border-slate-700/50 shadow-inner">
                            <AudioVisualizer audioData={visualizerData} isActive={isRecording} width={600} height={96} />
                            <div className="absolute top-2 right-2 text-xs text-slate-500 font-mono">
                                {isRecording ? 'RECORDING' : 'IDLE'}
                            </div>
                        </div>

                        <div className="flex justify-center">
                            <button
                                onClick={isRecording ? stopRecording : startRecording}
                                disabled={isDiarizing}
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

                        {recordingTime > 0 && !isRecording && !activeSession && (
                            <div className="flex justify-center space-x-4 flex-wrap gap-3">
                                <button
                                    onClick={performDiarizationOnRecording}
                                    disabled={isDiarizing}
                                    className="flex items-center space-x-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Activity className="h-5 w-5" />
                                    <span>{isDiarizing ? 'Diarizing...' : 'Start Diarization'}</span>
                                </button>
                                {audioUrlRef.current && (
                                    <a
                                        href={audioUrlRef.current}
                                        download={`recording_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`}
                                        className="flex items-center space-x-2 px-6 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg font-semibold transition-all"
                                    >
                                        <Download className="h-5 w-5" />
                                        <span>Download Audio</span>
                                    </a>
                                )}
                                <button
                                    onClick={clearCurrentResult}
                                    className="flex items-center space-x-2 px-6 py-3 bg-slate-600 hover:bg-slate-500 text-white rounded-lg font-semibold transition-all"
                                >
                                    <X className="h-5 w-5" />
                                    <span>Discard</span>
                                </button>
                            </div>
                        )}

                        {!isRecording && recordingTime === 0 && !activeSession && (
                            <div className="border-t border-slate-600/50 pt-6">
                                <p className="text-slate-400 text-center mb-4">Or upload an existing audio file</p>
                                <div className="flex justify-center flex-wrap gap-3">
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={isDiarizing}
                                        className="flex items-center space-x-2 px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-semibold transition-all disabled:opacity-50"
                                    >
                                        <Upload className="h-5 w-5" />
                                        <span>Upload Audio File</span>
                                    </button>
                                    {selectedFile && (
                                        <>
                                            <button
                                                onClick={diarizeSelectedFile}
                                                disabled={isDiarizing}
                                                className="flex items-center space-x-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-all disabled:opacity-50"
                                            >
                                                <Activity className="h-5 w-5" />
                                                <span>{isDiarizing ? 'Diarizing...' : 'Start Diarization'}</span>
                                            </button>
                                            <button
                                                onClick={() => setSelectedFile(null)}
                                                className="flex items-center space-x-2 px-6 py-3 bg-slate-600 hover:bg-slate-500 text-white rounded-lg font-semibold transition-all"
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
                                        Supported: MP3, WAV, FLAC, M4A, WebM, OGG
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Loading */}
                {isDiarizing && (
                    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-8">
                        <div className="text-center space-y-4">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto" />
                            <div>
                                <h3 className="text-lg font-semibold text-white">Running Diarization...</h3>
                                <p className="text-slate-400">Separating voices across the audio stream</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6">
                        <div className="flex items-center space-x-3 text-red-300">
                            <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                                <span className="text-red-400 text-sm font-semibold">!</span>
                            </div>
                            <div className="flex-1">
                                <h3 className="text-sm font-semibold">Diarization Error</h3>
                                <p className="text-sm text-red-200">{error}</p>
                            </div>
                            <button
                                onClick={() => setError(null)}
                                className="text-red-400 hover:text-red-200 text-sm font-medium"
                            >
                                Dismiss
                            </button>
                        </div>
                    </div>
                )}

                {/* Active Result */}
                {activeSession && (
                    <ResultCard
                        session={activeSession}
                        filteredSegments={activeFilteredSegments}
                        confidenceThreshold={confidenceThreshold}
                        segmentSearch={activeSegmentSearch}
                        onSegmentSearchChange={setActiveSegmentSearch}
                        speakerFilter={activeSpeakerFilter}
                        onSpeakerFilterChange={setActiveSpeakerFilter}
                        onSave={saveToLibrary}
                        onClear={clearCurrentResult}
                        onExportTxt={() => exportTxt(activeSession)}
                        onExportCsv={() => exportCsv(activeSession)}
                        isSaved={sessions.some((s) => s.id === activeSession.id)}
                    />
                )}

                {/* Library */}
                <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                            <FileText className="h-5 w-5 text-blue-400" />
                            Session History
                            <span className="text-sm text-slate-400 font-normal">
                                ({filteredSessions.length}/{sessions.length})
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
                                placeholder="Search by title, speaker, or text..."
                                className="pl-9 pr-4 py-2 w-full bg-slate-700/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <Filter className="h-4 w-4 text-slate-400" />
                            <select
                                value={librarySpeakerFilter}
                                onChange={(e) => setLibrarySpeakerFilter(e.target.value)}
                                className="px-4 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm min-w-[160px]"
                            >
                                <option value="all">All Speakers</option>
                                {allLibrarySpeakers.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {(librarySearch || librarySpeakerFilter !== 'all') && (
                            <button
                                onClick={() => {
                                    setLibrarySearch('');
                                    setLibrarySpeakerFilter('all');
                                }}
                                className="px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-lg text-sm border border-slate-600/30"
                            >
                                Clear
                            </button>
                        )}
                    </div>

                    <div className="space-y-3">
                        {filteredSessions.length === 0 ? (
                            <div className="text-center py-10 text-slate-500">
                                <Users className="h-10 w-10 mx-auto mb-2 text-slate-600" />
                                <p className="text-sm">
                                    {sessions.length === 0
                                        ? 'No sessions yet. Record or upload audio to get started.'
                                        : 'No sessions match your filters.'}
                                </p>
                            </div>
                        ) : (
                            filteredSessions.map((s) => (
                                <div
                                    key={s.id}
                                    className="border border-slate-600/50 rounded-lg p-4 hover:bg-slate-700/30 transition-colors"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                                <h3 className="font-semibold text-white truncate">{s.title}</h3>
                                                <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded">
                                                    {s.sourceType}
                                                </span>
                                                <span className="text-xs bg-green-500/20 text-green-300 px-2 py-0.5 rounded">
                                                    {s.num_speakers} speaker{s.num_speakers !== 1 ? 's' : ''}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3 text-xs text-slate-400 mb-2 flex-wrap">
                                                <span className="flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    {formatTime(s.duration)}
                                                </span>
                                                <span>{s.segments.length} segments</span>
                                                <span>{new Date(s.createdAt).toLocaleString()}</span>
                                                {s.sizeBytes ? <span>{formatBytes(s.sizeBytes)}</span> : null}
                                            </div>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {s.speakers.map((sp) => {
                                                    const col = getSpeakerColor(sp);
                                                    return (
                                                        <span
                                                            key={sp}
                                                            className="text-[11px] text-white px-2 py-0.5 rounded"
                                                            style={{ backgroundColor: col.hex }}
                                                        >
                                                            {sp}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 flex-shrink-0">
                                            <button
                                                onClick={() => setViewingSession(s)}
                                                className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                                                title="View details"
                                                aria-label="View details"
                                            >
                                                <Eye className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => exportTxt(s)}
                                                className="p-2 text-slate-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                                                title="Download TXT"
                                                aria-label="Download TXT"
                                            >
                                                <Download className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => exportCsv(s)}
                                                className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-lg transition-colors"
                                                title="Download CSV"
                                                aria-label="Download CSV"
                                            >
                                                <FileDown className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => setDeleteTarget(s)}
                                                className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                                title="Delete"
                                                aria-label="Delete"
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
            {viewingSession && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
                    onClick={() => setViewingSession(null)}
                >
                    <div
                        className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between p-6 border-b border-slate-700">
                            <div>
                                <h2 className="text-xl font-bold text-white">{viewingSession.title}</h2>
                                <div className="flex gap-3 text-xs text-slate-400 mt-1 flex-wrap">
                                    <span>{formatTime(viewingSession.duration)}</span>
                                    <span>·</span>
                                    <span>
                                        {viewingSession.num_speakers} speaker
                                        {viewingSession.num_speakers !== 1 ? 's' : ''}
                                    </span>
                                    <span>·</span>
                                    <span>{viewingSession.segments.length} segments</span>
                                    <span>·</span>
                                    <span>{new Date(viewingSession.createdAt).toLocaleString()}</span>
                                </div>
                            </div>
                            <button
                                onClick={() => setViewingSession(null)}
                                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-6">
                            <TimelineStrip session={viewingSession} />
                            <SpeakerStats session={viewingSession} />
                            <div>
                                <h3 className="text-sm font-semibold text-slate-300 mb-3">
                                    Segments (min confidence {(confidenceThreshold * 100).toFixed(0)}%)
                                </h3>
                                <div className="space-y-2">
                                    {viewingSession.segments
                                        .filter((seg) => seg.confidence >= confidenceThreshold)
                                        .map((seg, idx) => {
                                            const col = getSpeakerColor(seg.speaker);
                                            return (
                                                <div key={seg.id} className="border border-slate-600/50 rounded-lg p-3">
                                                    <div className="flex items-center gap-3 text-xs text-slate-400 mb-1 flex-wrap">
                                                        <span className="bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded">
                                                            #{idx + 1}
                                                        </span>
                                                        <span>
                                                            {formatTime(seg.start)} - {formatTime(seg.end)}
                                                        </span>
                                                        <span
                                                            className="text-white px-2 py-0.5 rounded"
                                                            style={{ backgroundColor: col.hex }}
                                                        >
                                                            {seg.speaker}
                                                        </span>
                                                        <span className="flex items-center gap-1 text-yellow-400 ml-auto">
                                                            <Star className="h-3 w-3 fill-current" />
                                                            {(seg.confidence * 100).toFixed(1)}%
                                                        </span>
                                                    </div>
                                                    {seg.text && <p className="text-slate-100 text-sm">{seg.text}</p>}
                                                </div>
                                            );
                                        })}
                                    {viewingSession.segments.filter((s) => s.confidence >= confidenceThreshold).length === 0 && (
                                        <p className="text-sm text-slate-500 text-center py-4">
                                            No segments meet the {(confidenceThreshold * 100).toFixed(0)}% confidence threshold.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end gap-3 p-6 border-t border-slate-700">
                            <button
                                onClick={() => exportTxt(viewingSession)}
                                className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors"
                            >
                                <Download className="h-4 w-4" />
                                TXT
                            </button>
                            <button
                                onClick={() => exportCsv(viewingSession)}
                                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-medium transition-colors"
                            >
                                <FileDown className="h-4 w-4" />
                                CSV
                            </button>
                            <button
                                onClick={() => setViewingSession(null)}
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
                        <h3 className="text-xl font-bold text-white text-center mb-2">Delete Session</h3>
                        <p className="text-slate-400 text-center mb-6">
                            Delete <span className="text-white font-semibold">{deleteTarget.title}</span>? This cannot be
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

interface TimelineStripProps {
    session: DiarizationSession;
}

const TimelineStrip: React.FC<TimelineStripProps> = ({ session }) => {
    const duration = Math.max(session.duration, 0.01);
    return (
        <div className="bg-slate-900/80 rounded-lg p-4 border border-slate-700/50">
            <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center space-x-2">
                <Activity className="h-4 w-4 text-purple-400" />
                <span>Speaker Timeline</span>
            </h3>
            <div className="relative h-12 bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden shadow-inner">
                {session.segments.map((seg) => {
                    const col = getSpeakerColor(seg.speaker);
                    const startPct = (seg.start / duration) * 100;
                    const widthPct = ((seg.end - seg.start) / duration) * 100;
                    return (
                        <div
                            key={seg.id}
                            className="absolute h-full border-r border-slate-900 hover:brightness-125 transition-all cursor-crosshair"
                            style={{
                                left: `${startPct}%`,
                                width: `${Math.max(widthPct, 0.5)}%`,
                                backgroundColor: col.hex,
                                opacity: 0.85
                            }}
                            title={`${seg.speaker}: ${seg.start.toFixed(1)}s - ${seg.end.toFixed(1)}s (${(
                                seg.confidence * 100
                            ).toFixed(0)}%)`}
                        />
                    );
                })}
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 mt-2 font-mono">
                <span>0.0s</span>
                <span>{(duration / 2).toFixed(1)}s</span>
                <span>{duration.toFixed(1)}s</span>
            </div>
        </div>
    );
};

interface SpeakerStatsProps {
    session: DiarizationSession;
}

const SpeakerStats: React.FC<SpeakerStatsProps> = ({ session }) => {
    const duration = Math.max(session.duration, 0.01);
    return (
        <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-300 flex items-center space-x-2">
                <Users className="h-4 w-4 text-blue-400" />
                <span>Speaker Distribution</span>
            </h3>
            {session.speakers.map((speaker) => {
                const speakerSegments = session.segments.filter((s) => s.speaker === speaker);
                const totalTime = speakerSegments.reduce((acc, s) => acc + (s.end - s.start), 0);
                const pct = (totalTime / duration) * 100;
                const col = getSpeakerColor(speaker);
                return (
                    <div
                        key={speaker}
                        className="bg-slate-800/60 p-3 rounded-lg border border-slate-600/30 flex items-center justify-between"
                    >
                        <div className="flex items-center space-x-3">
                            <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: col.hex, boxShadow: `0 0 10px ${col.hex}55` }}
                            />
                            <span className="text-slate-200 font-semibold">{speaker}</span>
                            <span className="text-xs text-slate-400">
                                {speakerSegments.length} seg{speakerSegments.length !== 1 ? 's' : ''}
                            </span>
                        </div>
                        <div className="text-right">
                            <div className="text-lg font-bold text-white leading-none">{pct.toFixed(1)}%</div>
                            <div className="text-xs text-slate-400">{totalTime.toFixed(1)}s</div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

interface ResultCardProps {
    session: DiarizationSession;
    filteredSegments: DiarizationSegment[];
    confidenceThreshold: number;
    segmentSearch: string;
    onSegmentSearchChange: (v: string) => void;
    speakerFilter: string;
    onSpeakerFilterChange: (v: string) => void;
    onSave: () => void;
    onClear: () => void;
    onExportTxt: () => void;
    onExportCsv: () => void;
    isSaved: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({
    session,
    filteredSegments,
    confidenceThreshold,
    segmentSearch,
    onSegmentSearchChange,
    speakerFilter,
    onSpeakerFilterChange,
    onSave,
    onClear,
    onExportTxt,
    onExportCsv,
    isSaved
}) => {
    return (
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6 space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center space-x-3">
                    <Users className="h-6 w-6 text-green-400" />
                    <div>
                        <h2 className="text-xl font-semibold text-white">Diarization Results</h2>
                        <div className="flex items-center space-x-4 text-sm text-slate-400 flex-wrap">
                            <span className="flex items-center space-x-1">
                                <Clock className="h-4 w-4" />
                                <span>{formatTime(session.duration)}</span>
                            </span>
                            <span className="flex items-center space-x-1 text-blue-300 font-medium">
                                <Users className="h-4 w-4" />
                                <span>
                                    {session.num_speakers} speaker{session.num_speakers !== 1 ? 's' : ''}
                                </span>
                            </span>
                            <span>{session.segments.length} segments</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <button
                        onClick={onSave}
                        disabled={isSaved}
                        className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                    >
                        <FileText className="h-4 w-4" />
                        <span>{isSaved ? 'Saved' : 'Save to Library'}</span>
                    </button>
                    <button
                        onClick={onExportTxt}
                        className="flex items-center space-x-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors"
                    >
                        <Download className="h-4 w-4" />
                        <span>TXT</span>
                    </button>
                    <button
                        onClick={onExportCsv}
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

            <TimelineStrip session={session} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                    <SpeakerStats session={session} />
                </div>

                <div className="lg:col-span-2 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                        <h3 className="text-sm font-semibold text-slate-300 flex items-center space-x-2">
                            <FileText className="h-4 w-4 text-green-400" />
                            <span>
                                Segments ({filteredSegments.length}/{session.segments.length})
                            </span>
                        </h3>
                    </div>
                    <div className="flex flex-col md:flex-row gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                value={segmentSearch}
                                onChange={(e) => onSegmentSearchChange(e.target.value)}
                                placeholder="Search speaker or transcript..."
                                className="pl-9 pr-3 py-2 w-full bg-slate-700/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            />
                        </div>
                        <select
                            value={speakerFilter}
                            onChange={(e) => onSpeakerFilterChange(e.target.value)}
                            className="px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        >
                            <option value="all">All Speakers</option>
                            {session.speakers.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                        {(segmentSearch || speakerFilter !== 'all') && (
                            <button
                                onClick={() => {
                                    onSegmentSearchChange('');
                                    onSpeakerFilterChange('all');
                                }}
                                className="px-3 py-2 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 rounded-lg text-sm border border-slate-600/30"
                            >
                                Clear
                            </button>
                        )}
                    </div>

                    <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                        {filteredSegments.length === 0 ? (
                            <p className="text-sm text-slate-500 text-center py-6">
                                No segments match the current filters
                                {confidenceThreshold > 0 ? ` (min ${(confidenceThreshold * 100).toFixed(0)}%)` : ''}.
                            </p>
                        ) : (
                            filteredSegments.map((segment, index) => {
                                const col = getSpeakerColor(segment.speaker);
                                return (
                                    <div
                                        key={segment.id}
                                        className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-3 hover:bg-slate-700/50 transition-colors"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center flex-wrap gap-2 text-sm mb-1">
                                                <span
                                                    className="px-2 py-0.5 rounded text-xs font-bold text-white shadow-sm"
                                                    style={{ backgroundColor: col.hex }}
                                                >
                                                    {segment.speaker}
                                                </span>
                                                <span className="text-slate-400 font-mono text-xs">
                                                    #{index + 1} · {formatTime(segment.start)} → {formatTime(segment.end)}
                                                </span>
                                            </div>
                                            <div className="flex items-center space-x-1 text-xs flex-shrink-0">
                                                <Star
                                                    className={`h-3 w-3 ${
                                                        segment.confidence > 0.8
                                                            ? 'text-yellow-400 fill-current'
                                                            : 'text-slate-500'
                                                    }`}
                                                />
                                                <span className="text-slate-300">
                                                    {(segment.confidence * 100).toFixed(1)}%
                                                </span>
                                            </div>
                                        </div>
                                        {segment.text && (
                                            <p className="text-slate-200 text-sm mt-1">{segment.text}</p>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DiarizationDashboard;
