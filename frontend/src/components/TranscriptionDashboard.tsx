import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Download, Upload, Settings, FileText, Users, Clock, Star, Smile, Frown, Activity, Music, VolumeX } from 'lucide-react';

import AudioVisualizer from './AudioVisualizer'; // Import Component
import { useAudioStream } from '../hooks/useAudioStream'; // Import Hook
import { useTranscription, TranscriptionOptions } from '../hooks/useTranscription';
import { useAlerts } from '../hooks/useAlerts';
import { AlertBanner } from './AlertBanner';
import { API_CONFIG } from '../config/api';

export const TranscriptionDashboard: React.FC = () => {
  // Transcription hook
  const { isTranscribing, transcriptionResult, error, transcribeAudio, clearResults } = useTranscription();

  // Alert System Hook
  const { alerts, dismissAlert } = useAlerts();

  // Audio Stream Hook (For Visualizer)
  const { audioData: streamAudioData, isActive: isStreamActive } = useAudioStream();

  // Recording state

  // Recording state
  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  // Transcription options
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [enableSpeakerDetection, setEnableSpeakerDetection] = useState(true);

  // Audio processing
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioUrlRef = useRef<string | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Language options
  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'auto', name: 'Auto-detect' }
  ];

  // Initialize audio context for visualization
  const initializeAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000
        }
      });

      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);

      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);

      // Setup MediaRecorder
      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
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



  // Start recording
  const startRecording = async () => {
    const initialized = await initializeAudio();
    if (!initialized) return;

    setIsRecording(true);
    setRecordingTime(0);
    clearResults(); // Clear previous results

    mediaRecorderRef.current?.start();
    // updateAudioLevel(); // Removed legacy visualizer logic

    // Update recording time
    recordingIntervalRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  };

  // Stop recording
  const stopRecording = () => {
    setIsRecording(false);
    // setAudioLevel(0); // Removed legacy visualizer logic

    mediaRecorderRef.current?.stop();

    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    // Stop all audio tracks
    if (mediaRecorderRef.current?.stream) {
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  // Transcription function using the hook
  const performTranscription = async () => {
    if (!audioUrlRef.current) return;

    try {
      // Convert audio URL to blob
      const response = await fetch(audioUrlRef.current);
      const audioBlob = await response.blob();

      const options: TranscriptionOptions = {
        language: selectedLanguage,
        enableSpeakerDetection,
        merge_segments: true
      };

      await transcribeAudio(audioBlob, options);
    } catch (error) {
      console.error('Transcription failed:', error);
      alert(`Transcription failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // File upload handler
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const options: TranscriptionOptions = {
        language: selectedLanguage,
        enableSpeakerDetection,
        merge_segments: true
      };

      clearResults(); // Clear previous results

      if (API_CONFIG.FEATURES.ENABLE_LOGGING) {
        console.log('📁 Processing uploaded file:', {
          name: file.name,
          size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
          type: file.type,
          lastModified: new Date(file.lastModified).toLocaleString(),
          options
        });
      }

      await transcribeAudio(file, options);
    } catch (error) {
      console.error('File transcription failed:', error);
      // The error will be displayed by the error state from the hook
    }

    // Reset file input
    event.target.value = '';
  };

  // Download transcription
  const downloadTranscription = () => {
    if (!transcriptionResult) return;

    const content = transcriptionResult.segments.map(segment => {
      const timeStr = `[${formatTime(segment.startTime)} - ${formatTime(segment.endTime)}]`;
      const speakerStr = segment.speaker ? `${segment.speaker}: ` : '';
      const confidenceStr = ` (${(segment.confidence * 100).toFixed(1)}%)`;
      return `${timeStr} ${speakerStr}${segment.text}${confidenceStr}`;
    }).join('\n');

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcription_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Format time helper
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden">
      <div className="h-full flex flex-col p-6 space-y-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileText className="h-8 w-8 text-blue-400" />
              <div>
                <h1 className="text-2xl font-bold text-white">Speech Transcription</h1>
                <p className="text-slate-400">Record audio and convert speech to text</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Settings className="h-5 w-5 text-slate-400" />
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="bg-slate-700/50 border border-slate-600/50 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {languages.map(lang => (
                    <option key={lang.code} value={lang.code} className="bg-slate-700 text-white">{lang.name}</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center space-x-2 text-sm">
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

        {/* Real-time Alert Banner */}
        <AlertBanner alerts={alerts} onDismiss={dismissAlert} />

        {/* Recording Controls */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-8">
          <div className="text-center space-y-6">
            {/* Audio Visualization */}
            <div className="flex justify-center items-center h-24 w-full bg-slate-900/50 rounded-xl mb-6 overflow-hidden relative">
              <AudioVisualizer
                audioData={streamAudioData}
                isActive={isStreamActive || isRecording}
                width={600}
                height={96}
              />

              {/* Overlay Label */}
              <div className="absolute top-2 right-2 text-xs text-slate-500 font-mono">
                {isStreamActive ? 'LIVE STREAM' : (isRecording ? 'RECORDING' : 'IDLE')}
              </div>
            </div>

            {/* Recording Button */}
            <div className="flex justify-center">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isTranscribing}
                className={`flex items-center space-x-3 px-8 py-4 rounded-full text-white font-semibold text-lg transition-all duration-200 ${isRecording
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

            {/* Recording Time */}
            {(isRecording || recordingTime > 0) && (
              <div className="flex items-center justify-center space-x-2 text-lg font-mono">
                <Clock className="h-5 w-5 text-slate-400" />
                <span className="text-slate-200">{formatTime(recordingTime)}</span>
              </div>
            )}

            {/* Action Buttons */}
            {recordingTime > 0 && !isRecording && (
              <div className="flex justify-center space-x-4">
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
                    className="flex items-center space-x-2 px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-semibold transition-all duration-200"
                  >
                    <Download className="h-5 w-5" />
                    <span>Download Audio</span>
                  </a>
                )}
              </div>
            )}

            {/* File Upload Section */}
            {!isRecording && recordingTime === 0 && (
              <div className="border-t border-slate-600/50 pt-6">
                <p className="text-slate-400 text-center mb-4">Or upload an existing audio file</p>
                <div className="flex justify-center">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isTranscribing}
                    className="flex items-center space-x-2 px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Upload className="h-5 w-5" />
                    <span>Upload Audio File</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
                <p className="text-xs text-slate-500 text-center mt-2">
                  Supported formats: MP3, WAV, FLAC, M4A, WebM
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Transcription Loading */}
        {isTranscribing && (
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-8">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <div>
                <h3 className="text-lg font-semibold text-white">Processing Audio...</h3>
                <p className="text-slate-400">Converting speech to text using AI</p>
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center">
                  <span className="text-red-400 text-sm font-semibold">!</span>
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-red-300">Transcription Error</h3>
                <p className="text-sm text-red-200">{error}</p>
              </div>
              <button
                onClick={clearResults}
                className="text-red-400 hover:text-red-200 text-sm font-medium"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Transcription Results */}
        {transcriptionResult && (
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl shadow-lg p-6 space-y-6">
            {/* Results Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FileText className="h-6 w-6 text-green-400" />
                <div>
                  <h2 className="text-xl font-semibold text-white">Transcription Results</h2>
                  <div className="flex items-center space-x-4 text-sm text-slate-400">
                    <span className="flex items-center space-x-1">
                      <Clock className="h-4 w-4" />
                      <span>{formatTime(transcriptionResult.duration)}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Users className="h-4 w-4" />
                      <span>{transcriptionResult.speakerCount} Speaker{transcriptionResult.speakerCount !== 1 ? 's' : ''}</span>
                    </span>
                    <span>Language: {transcriptionResult.language.toUpperCase()}</span>
                  </div>

                  {/* Sentiment Indicator */}
                  {transcriptionResult.sentiment && (
                    <div className={`mt-2 flex items-center space-x-2 px-3 py-1.5 rounded-lg border ${transcriptionResult.sentiment.overall_sentiment.label === 'POSITIVE'
                      ? 'bg-green-500/20 border-green-500/30 text-green-300'
                      : 'bg-red-500/20 border-red-500/30 text-red-300'
                      }`}>
                      {transcriptionResult.sentiment.overall_sentiment.label === 'POSITIVE' ? (
                        <Smile className="h-5 w-5" />
                      ) : (
                        <Frown className="h-5 w-5" />
                      )}
                      <span className="font-medium">
                        {transcriptionResult.sentiment.overall_sentiment.label} Sentiment
                      </span>
                      <span className="text-sm opacity-80">
                        ({(transcriptionResult.sentiment.overall_sentiment.confidence * 100).toFixed(1)}%)
                      </span>
                    </div>
                  )}

                </div>
              </div>
              <button
                onClick={downloadTranscription}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-all duration-200"
              >
                <Download className="h-4 w-4" />
                <span>Download</span>
              </button>
            </div>

            {/* Structural Analysis (Phase 3) */}
            {transcriptionResult.segmentation && (
              <div className="bg-slate-700/30 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center space-x-2">
                  <Activity className="h-4 w-4 text-purple-400" />
                  <span>Structural Analysis</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {/* Speech Stat */}
                  <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-600/30">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-slate-400">Speech</span>
                      <Mic className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="text-lg font-semibold text-slate-200">
                      {Math.round((transcriptionResult.segmentation.segments.filter(s => s.audio_type === 'speech').reduce((acc, s) => acc + (s.end - s.start), 0) / transcriptionResult.segmentation.duration) * 100) || 0}%
                    </div>
                    {/* Gender Breakdown */}
                    <div className="flex space-x-2 mt-1 text-[10px] text-slate-500">
                      <span className="text-blue-300">
                        M: {transcriptionResult.segmentation.segments.filter(s => s.audio_type === 'speech' && s.gender === 'male').length}
                      </span>
                      <span className="text-pink-300">
                        F: {transcriptionResult.segmentation.segments.filter(s => s.audio_type === 'speech' && s.gender === 'female').length}
                      </span>
                    </div>
                  </div>

                  {/* Music Stat */}
                  <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-600/30">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-slate-400">Music</span>
                      <Music className="h-4 w-4 text-pink-400" />
                    </div>
                    <div className="text-lg font-semibold text-slate-200">
                      {Math.round((transcriptionResult.segmentation.segments.filter(s => s.audio_type === 'music').reduce((acc, s) => acc + (s.end - s.start), 0) / transcriptionResult.segmentation.duration) * 100) || 0}%
                    </div>
                  </div>

                  {/* Noise Stat */}
                  <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-600/30">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-slate-400">Noise</span>
                      <Activity className="h-4 w-4 text-yellow-400" />
                    </div>
                    <div className="text-lg font-semibold text-slate-200">
                      {Math.round((transcriptionResult.segmentation.segments.filter(s => s.audio_type === 'noise').reduce((acc, s) => acc + (s.end - s.start), 0) / transcriptionResult.segmentation.duration) * 100) || 0}%
                    </div>
                  </div>

                  {/* Silence Stat */}
                  <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-600/30">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-slate-400">Silence</span>
                      <VolumeX className="h-4 w-4 text-slate-400" />
                    </div>
                    <div className="text-lg font-semibold text-slate-200">
                      {Math.round((transcriptionResult.segmentation.segments.filter(s => s.audio_type === 'silence').reduce((acc, s) => acc + (s.end - s.start), 0) / transcriptionResult.segmentation.duration) * 100) || 0}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Full Text */}
            <div className="bg-slate-700/30 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-slate-300 mb-2">Full Transcript</h3>
              <p className="text-slate-100 leading-relaxed">{transcriptionResult.fullText}</p>
            </div>

            {/* Segments */}
            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Detailed Segments</h3>
              <div className="space-y-3">
                {transcriptionResult.segments.map((segment, index) => (
                  <div key={segment.id} className="border border-slate-600/50 rounded-lg p-4 hover:bg-slate-700/30 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 text-sm text-slate-400 mb-2">
                          <span className="bg-blue-500/20 text-blue-300 px-2 py-1 rounded text-xs font-medium">
                            #{index + 1}
                          </span>
                          <span>{formatTime(segment.startTime)} - {formatTime(segment.endTime)}</span>
                          {segment.speaker && (
                            <span className="bg-green-500/20 text-green-300 px-2 py-1 rounded text-xs font-medium">
                              {segment.speaker}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-100">{segment.text}</p>
                      </div>
                      <div className="flex items-center space-x-1 text-yellow-400">
                        <Star className="h-4 w-4 fill-current" />
                        <span className="text-sm font-medium">{(segment.confidence * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-blue-300 mb-3">How to Use</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-blue-200">
            <div className="flex items-start space-x-2">
              <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold flex-shrink-0">1</div>
              <div>
                <p className="font-semibold">Setup</p>
                <p>Choose your language and enable speaker detection if needed</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold flex-shrink-0">2</div>
              <div>
                <p className="font-semibold">Record or Upload</p>
                <p>Either record live audio or upload an existing audio file</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold flex-shrink-0">3</div>
              <div>
                <p className="font-semibold">Transcribe</p>
                <p>Click "Generate Transcript" to process your audio</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold flex-shrink-0">4</div>
              <div>
                <p className="font-semibold">Export</p>
                <p>Download the transcript or review the detailed segments</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};