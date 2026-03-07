import { useState, useRef, useCallback } from 'react';
import { API_CONFIG, createApiUrl, createFetchOptions, validateAudioFile } from '../config/api';

export interface TranscriptionSegment {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
  speaker?: string;
  confidence: number;
}

export interface SentimentData {
  label: 'POSITIVE' | 'NEGATIVE';
  confidence: number;
  positive_score: number;
  negative_score: number;
}

export interface SentimentResult {
  overall_sentiment: SentimentData;
  segments: any[];
}


export interface AudioSegment {
  start: number;
  end: number;
  audio_type: 'speech' | 'music' | 'noise' | 'silence' | 'unknown';
  gender?: 'male' | 'female' | 'unknown';
  confidence: number;
}

export interface SegmentationResult {
  segments: AudioSegment[];
  duration: number;
  metadata?: any;
}

export interface TranscriptionResult {
  segments: TranscriptionSegment[];
  language: string;
  duration: number;
  fullText: string;
  speakerCount: number;
  sentiment?: SentimentResult;
  segmentation?: SegmentationResult;
}


export interface TranscriptionOptions {
  language: string;
  enableSpeakerDetection: boolean;
  merge_segments: boolean;
}

interface UseTranscriptionReturn {
  isTranscribing: boolean;
  transcriptionResult: TranscriptionResult | null;
  error: string | null;
  transcribeAudio: (audioBlob: Blob, options: TranscriptionOptions) => Promise<TranscriptionResult>;
  transcribeFile: (file: File, options: TranscriptionOptions) => Promise<TranscriptionResult>;
  clearResults: () => void;
}

export const useTranscription = (): UseTranscriptionReturn => {
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptionResult, setTranscriptionResult] = useState<TranscriptionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const transcribeAudio = useCallback(async (
    audioBlob: Blob,
    options: TranscriptionOptions
  ): Promise<TranscriptionResult> => {
    setIsTranscribing(true);
    setError(null);

    if (audioBlob instanceof File) {
      const validation = validateAudioFile(audioBlob);
      if (!validation.valid) {
        setError(validation.error || 'Invalid file');
        setIsTranscribing(false);
        throw new Error(validation.error || 'Invalid file');
      }
    }

    abortControllerRef.current = new AbortController();

    try {
      const formData = new FormData();
      const fileName = audioBlob instanceof File ? audioBlob.name : 'recording.webm';
      formData.append('audio_file', audioBlob, fileName);
      formData.append('language', options.language === 'auto' ? 'auto' : options.language);
      formData.append('merge_segments', options.merge_segments.toString());

      const url = createApiUrl(API_CONFIG.ENDPOINTS.AI.TRANSCRIPTION);

      if (API_CONFIG.FEATURES.ENABLE_LOGGING) {
        console.log('🎯 Sending transcription request →', url, {
          language: options.language,
          fileSize: audioBlob.size,
          fileName,
        });
      }

      const response = await fetch(url, {
        ...createFetchOptions({
          method: 'POST',
          body: formData,
          signal: abortControllerRef.current.signal,
        })
      });

      // ── Unwrap Node.js backend envelope: { success, data | error } ──────────
      const body = await response.json();
      if (!response.ok || !body.success) {
        throw new Error(body.error || `Server error ${response.status}: ${response.statusText}`);
      }

      // Actual Python AI payload is inside body.data
      const payload = body.data;

      if (API_CONFIG.FEATURES.ENABLE_LOGGING) {
        console.log('✅ Transcription payload:', payload);
      }

      // Python AI shape: { language, transcription: [...segments], full_text, statistics, ... }
      const rawSegments: any[] = Array.isArray(payload.transcription)
        ? payload.transcription
        : (payload.transcription?.segments || payload.segments || []);

      const result: TranscriptionResult = {
        segments: rawSegments.map((seg: any, idx: number) => ({
          id: `segment_${idx + 1}`,
          text: seg.text || '',
          startTime: seg.start ?? seg.start_time ?? 0,
          endTime: seg.end ?? seg.end_time ?? 0,
          speaker: seg.speaker_id || seg.speaker || undefined,
          confidence: seg.confidence ?? 0.85,
        })),
        language: payload.language || options.language,
        duration: payload.duration || payload.statistics?.total_duration || 0,
        fullText: payload.full_text || payload.full_text_no_speakers || '',
        speakerCount: payload.statistics?.unique_speakers || 0,
        sentiment: payload.sentiment ?? undefined,
        segmentation: payload.segmentation ?? undefined,
      };

      setTranscriptionResult(result);
      return result;

    } catch (err) {
      const msg = err instanceof Error
        ? (err.name === 'AbortError' ? 'Transcription was cancelled' : err.message)
        : 'Transcription failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  const transcribeFile = useCallback(async (
    file: File,
    options: TranscriptionOptions
  ): Promise<TranscriptionResult> => {
    return transcribeAudio(file, options);
  }, [transcribeAudio]);

  const clearResults = useCallback(() => {
    setTranscriptionResult(null);
    setError(null);

    // Cancel any ongoing transcription
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  return {
    isTranscribing,
    transcriptionResult,
    error,
    transcribeAudio,
    transcribeFile,
    clearResults
  };
};

export default useTranscription;
