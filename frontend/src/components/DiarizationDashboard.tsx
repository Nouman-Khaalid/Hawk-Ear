import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Download, Upload, Users, Clock, Star, FileText, Activity, ServerCrash } from 'lucide-react';
import AudioVisualizer from './AudioVisualizer';
import { useAudioStream } from '../hooks/useAudioStream';
import { useDiarization, DiarizationOptions } from '../hooks/useDiarization';
import { useAlerts } from '../hooks/useAlerts';
import { AlertBanner } from './AlertBanner';

export const DiarizationDashboard: React.FC = () => {
    const { isDiarizing, diarizationResult, error, diarizeAudio, clearResults } = useDiarization();
    const { alerts, dismissAlert } = useAlerts();
    const { audioData: streamAudioData, isActive: isStreamActive } = useAudioStream();

    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [minSpeakers, setMinSpeakers] = useState<number>(1);
    const [maxSpeakers, setMaxSpeakers] = useState<number>(5);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const audioUrlRef = useRef<string | null>(null);
    const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 100);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
    };

    const getSpeakerColor = (speaker: string) => {
        // Generate deterministic color based on speaker name
        const colors = [
            'bg-blue-500', 'bg-green-500', 'bg-purple-500',
            'bg-yellow-500', 'bg-pink-500', 'bg-red-500',
            'bg-indigo-500', 'bg-orange-500', 'bg-teal-500'
        ];
        let hash = 0;
        for (let i = 0; i < speaker.length; i++) {
            hash = speaker.charCodeAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
    };

    const getSpeakerColorHex = (speaker: string) => {
        const bgClass = getSpeakerColor(speaker);
        const map: Record<string, string> = {
            'bg-blue-500': '#3b82f6', 'bg-green-500': '#22c55e', 'bg-purple-500': '#a855f7',
            'bg-yellow-500': '#eab308', 'bg-pink-500': '#ec4899', 'bg-red-500': '#ef4444',
            'bg-indigo-500': '#6366f1', 'bg-orange-500': '#f97316', 'bg-teal-500': '#14b8a6'
        };
        return map[bgClass] || '#cbd5e1';
    };

    const initializeAudio = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 16000 }
            });
            audioContextRef.current = new AudioContext();
            analyserRef.current = audioContextRef.current.createAnalyser();
            const source = audioContextRef.current.createMediaStreamSource(stream);
            analyserRef.current.fftSize = 256;
            source.connect(analyserRef.current);

            mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
            mediaRecorderRef.current.ondataavailable = (event) => {
                if (event.data.size > 0) audioChunksRef.current.push(event.data);
            };
            mediaRecorderRef.current.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                audioUrlRef.current = URL.createObjectURL(audioBlob);
                audioChunksRef.current = [];
            };
            return true;
        } catch (error) {
            console.error('Error accessing microphone:', error);
            alert('Could not access microphone. Please check permissions.');
            return false;
        }
    };

    const startRecording = async () => {
        const initialized = await initializeAudio();
        if (!initialized) return;
        setIsRecording(true);
        setRecordingTime(0);
        clearResults();
        mediaRecorderRef.current?.start();
        recordingIntervalRef.current = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
    };

    const stopRecording = () => {
        setIsRecording(false);
        mediaRecorderRef.current?.stop();
        if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
        if (mediaRecorderRef.current?.stream) {
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
        }
    };

    const performDiarization = async () => {
        if (!audioUrlRef.current) return;
        try {
            const response = await fetch(audioUrlRef.current);
            const audioBlob = await response.blob();
            await diarizeAudio(audioBlob, { min_speakers: minSpeakers, max_speakers: maxSpeakers });
        } catch (error) { }
    };

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
            clearResults();
            await diarizeAudio(file, { min_speakers: minSpeakers, max_speakers: maxSpeakers });
        } catch (error) { }
        event.target.value = '';
    };

    const downloadDiarization = () => {
        if (!diarizationResult) return;
        const content = diarizationResult.segments.map(seg => {
            const start = formatTime(seg.start);
            const end = formatTime(seg.end);
            const conf = (seg.confidence * 100).toFixed(1);
            return `[${start} - ${end}] ${seg.speaker} (Confidence: ${conf}%)`;
        }).join('\n');
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `diarization_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };

    useEffect(() => {
        return () => {
            if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
            if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        };
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden">
            <div className="h-full flex flex-col p-6 space-y-6 max-w-6xl mx-auto">

                {/* Header */}
                <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <Users className="h-8 w-8 text-blue-400" />
                            <div>
                                <h1 className="text-2xl font-bold text-white">Speaker Diarization</h1>
                                <p className="text-slate-400">Advanced AI separation of multiple speakers in audio streams</p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-2 text-sm text-slate-300">
                                <label>Min Speakers:</label>
                                <input
                                    type="number"
                                    min="1" max="10"
                                    value={minSpeakers}
                                    onChange={(e) => setMinSpeakers(parseInt(e.target.value))}
                                    className="w-16 bg-slate-700/50 border border-slate-600 rounded px-2 py-1 text-white"
                                />
                            </div>
                            <div className="flex items-center space-x-2 text-sm text-slate-300">
                                <label>Max Speakers:</label>
                                <input
                                    type="number"
                                    min="1" max="20"
                                    value={maxSpeakers}
                                    onChange={(e) => setMaxSpeakers(parseInt(e.target.value))}
                                    className="w-16 bg-slate-700/50 border border-slate-600 rounded px-2 py-1 text-white"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <AlertBanner alerts={alerts} onDismiss={dismissAlert} />

                {/* Recording Controls */}
                <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-8">
                    <div className="text-center space-y-6">
                        <div className="flex justify-center items-center h-24 w-full bg-slate-900/50 rounded-xl mb-6 overflow-hidden relative border border-slate-700/50 shadow-inner">
                            <AudioVisualizer audioData={streamAudioData} isActive={isStreamActive || isRecording} width={600} height={96} />
                            <div className="absolute top-2 right-2 text-xs text-slate-500 font-mono">
                                {isStreamActive ? 'LIVE STREAM' : (isRecording ? 'RECORDING' : 'IDLE')}
                            </div>
                        </div>

                        <div className="flex justify-center">
                            <button
                                onClick={isRecording ? stopRecording : startRecording}
                                disabled={isDiarizing}
                                className={`flex items-center space-x-3 px-8 py-4 rounded-full text-white font-semibold text-lg transition-all duration-200 ${isRecording ? 'bg-red-500 hover:bg-red-600 shadow-red-900/30' : 'bg-blue-500 hover:bg-blue-600 shadow-blue-900/30'} shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                {isRecording ? <><MicOff className="h-6 w-6" /><span>Stop Recording</span></> : <><Mic className="h-6 w-6" /><span>Start Recording</span></>}
                            </button>
                        </div>

                        {(isRecording || recordingTime > 0) && (
                            <div className="flex items-center justify-center space-x-2 text-lg font-mono">
                                <Clock className="h-5 w-5 text-slate-400" />
                                <span className="text-slate-200">{formatTime(recordingTime)}</span>
                            </div>
                        )}

                        {recordingTime > 0 && !isRecording && (
                            <div className="flex justify-center space-x-4">
                                <button onClick={performDiarization} disabled={isDiarizing} className="flex items-center space-x-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
                                    <Activity className="h-5 w-5" />
                                    <span>{isDiarizing ? 'Diarizing...' : 'Diarize Audio'}</span>
                                </button>
                                {audioUrlRef.current && (
                                    <a href={audioUrlRef.current} download="recording.webm" className="flex items-center space-x-2 px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-semibold transition-all">
                                        <Download className="h-5 w-5" /><span>Download Audio</span>
                                    </a>
                                )}
                            </div>
                        )}

                        {!isRecording && recordingTime === 0 && (
                            <div className="border-t border-slate-600/50 pt-6">
                                <p className="text-slate-400 text-center mb-4">Or upload an existing audio file</p>
                                <div className="flex justify-center">
                                    <button onClick={() => fileInputRef.current?.click()} disabled={isDiarizing} className="flex items-center space-x-2 px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-semibold transition-all disabled:opacity-50">
                                        <Upload className="h-5 w-5" /><span>Upload Audio File</span>
                                    </button>
                                    <input ref={fileInputRef} type="file" accept="audio/*" onChange={handleFileUpload} className="hidden" />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Loading State */}
                {isDiarizing && (
                    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-8">
                        <div className="text-center space-y-4">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
                            <div><h3 className="text-lg font-semibold text-white">AI Diarization Running...</h3><p className="text-slate-400">Separating voices across audio stream using PyAnnote pipeline</p></div>
                        </div>
                    </div>
                )}

                {/* Error State */}
                {error && (
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6">
                        <div className="flex items-center space-x-3 text-red-300">
                            <ServerCrash className="w-8 h-8 flex-shrink-0" />
                            <div className="flex-1"><h3 className="text-sm font-semibold">Diarization Error</h3><p className="text-sm text-red-200">{error}</p></div>
                            <button onClick={clearResults} className="text-red-400 hover:text-red-200 text-sm font-medium">Dismiss</button>
                        </div>
                    </div>
                )}

                {/* Diarization Results */}
                {diarizationResult && (
                    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6 space-y-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                                <Users className="h-6 w-6 text-green-400" />
                                <div>
                                    <h2 className="text-xl font-semibold text-white">Diarization Results</h2>
                                    <div className="flex items-center space-x-4 text-sm text-slate-400">
                                        <span className="flex items-center space-x-1"><Clock className="h-4 w-4" /><span>{diarizationResult.duration.toFixed(1)}s Audio Segment</span></span>
                                        <span className="flex items-center space-x-1 text-blue-300 font-medium"><Users className="h-4 w-4" /><span>{diarizationResult.num_speakers} Speakers Detected</span></span>
                                    </div>
                                </div>
                            </div>
                            <button onClick={downloadDiarization} className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-all">
                                <Download className="h-4 w-4" /><span>Export Layout</span>
                            </button>
                        </div>

                        {/* Horizontal Timeline */}
                        <div className="bg-slate-900/80 rounded-lg p-4 border border-slate-700/50 relative overflow-hidden">
                            <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center space-x-2">
                                <Activity className="h-4 w-4 text-purple-400" />
                                <span>Speaker Timeline</span>
                            </h3>
                            <div className="relative h-12 bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden shadow-inner">
                                {/* Render timeline chunks */}
                                {diarizationResult.segments.map((seg, i) => {
                                    const startPct = (seg.start / diarizationResult.duration) * 100;
                                    const widthPct = ((seg.end - seg.start) / diarizationResult.duration) * 100;
                                    return (
                                        <div
                                            key={i}
                                            className={`absolute h-full ${getSpeakerColor(seg.speaker)}/80 border-r border-slate-900 hover:brightness-125 transition-all cursor-crosshair`}
                                            style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                                            title={`${seg.speaker}: ${seg.start.toFixed(1)}s - ${seg.end.toFixed(1)}s`}
                                        />
                                    );
                                })}
                            </div>
                            {/* Timeline markers */}
                            <div className="flex justify-between text-[10px] text-slate-500 mt-2 font-mono">
                                <span>0.0s</span>
                                <span>{(diarizationResult.duration / 2).toFixed(1)}s</span>
                                <span>{diarizationResult.duration.toFixed(1)}s</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                            {/* Speaker Stats Cards */}
                            <div className="lg:col-span-1 space-y-3">
                                <h3 className="text-sm font-semibold text-slate-300 flex items-center space-x-2">
                                    <Users className="h-4 w-4 text-blue-400" />
                                    <span>Speaker Distribution</span>
                                </h3>
                                {diarizationResult.speakers.map((speaker, idx) => {
                                    const speakerSegments = diarizationResult.segments.filter(s => s.speaker === speaker);
                                    const totalTime = speakerSegments.reduce((acc, s) => acc + (s.end - s.start), 0);
                                    const pct = ((totalTime / diarizationResult.duration) * 100).toFixed(1);
                                    return (
                                        <div key={idx} className="bg-slate-800/80 p-4 rounded-lg border border-slate-600/30 flex items-center justify-between">
                                            <div className="flex items-center space-x-3">
                                                <div className={`w-3 h-3 rounded-full ${getSpeakerColor(speaker)} shadow-[0_0_10px_rgba(255,255,255,0.2)]`} />
                                                <span className="text-slate-200 font-semibold">{speaker}</span>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-lg font-bold text-white mb-0.5">{pct}%</div>
                                                <div className="text-xs text-slate-400">{totalTime.toFixed(1)}s</div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Segments Text Table */}
                            <div className="lg:col-span-2">
                                <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center space-x-2">
                                    <FileText className="h-4 w-4 text-green-400" />
                                    <span>Active Segments</span>
                                </h3>
                                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                    {diarizationResult.segments.map((segment, index) => (
                                        <div key={index} className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-3 hover:bg-slate-700/50 transition-colors">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center space-x-4 text-sm mb-1">
                                                    <span className={`px-2 py-0.5 rounded text-xs font-bold text-white shadow-sm ${getSpeakerColor(segment.speaker)}`}>
                                                        {segment.speaker}
                                                    </span>
                                                    <span className="text-slate-400 font-mono text-xs">{formatTime(segment.start)} → {formatTime(segment.end)}</span>
                                                </div>
                                                <div className="flex items-center space-x-1 text-slate-400 text-xs">
                                                    <Star className={`h-3 w-3 ${segment.confidence > 0.8 ? 'text-yellow-400 fill-current' : 'text-slate-500'}`} />
                                                    <span>{(segment.confidence * 100).toFixed(1)}%</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                        </div>

                    </div>
                )}

            </div>
        </div>
    );
};

export default DiarizationDashboard;
