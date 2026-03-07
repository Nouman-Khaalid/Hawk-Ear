import { useState, useRef, useCallback } from 'react';
import { API_CONFIG, createApiUrl, createFetchOptions, validateAudioFile } from '../config/api';

export interface DiarizationSegment {
    start: number;
    end: number;
    speaker: string;
    confidence: number;
    text?: string;
}

export interface DiarizationResult {
    segments: DiarizationSegment[];
    num_speakers: number;
    speakers: string[];
    duration: number;
    audio_id?: string | null;
}

export interface DiarizationOptions {
    min_speakers: number;
    max_speakers: number;
}

interface UseDiarizationReturn {
    isDiarizing: boolean;
    diarizationResult: DiarizationResult | null;
    error: string | null;
    diarizeAudio: (audioBlob: Blob, options: DiarizationOptions) => Promise<DiarizationResult>;
    diarizeFile: (file: File, options: DiarizationOptions) => Promise<DiarizationResult>;
    clearResults: () => void;
}

export const useDiarization = (): UseDiarizationReturn => {
    const [isDiarizing, setIsDiarizing] = useState(false);
    const [diarizationResult, setDiarizationResult] = useState<DiarizationResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);

    const diarizeAudio = useCallback(async (
        audioBlob: Blob,
        options: DiarizationOptions
    ): Promise<DiarizationResult> => {
        setIsDiarizing(true);
        setError(null);

        if (audioBlob instanceof File) {
            const validation = validateAudioFile(audioBlob);
            if (!validation.valid) {
                setError(validation.error || 'Invalid file');
                setIsDiarizing(false);
                throw new Error(validation.error || 'Invalid file');
            }
        }

        abortControllerRef.current = new AbortController();

        try {
            const formData = new FormData();
            const fileName = audioBlob instanceof File ? audioBlob.name : 'recording.webm';
            formData.append('audio_file', audioBlob, fileName);
            formData.append('min_speakers', options.min_speakers.toString());
            formData.append('max_speakers', options.max_speakers.toString());

            const url = createApiUrl(API_CONFIG.ENDPOINTS.AI.DIARIZATION);

            const response = await fetch(url, {
                ...createFetchOptions({
                    method: 'POST',
                    body: formData,
                    signal: abortControllerRef.current.signal,
                })
            });

            if (!response.ok) {
                throw new Error(`Backend API failed: ${response.status} ${response.statusText}`);
            }

            const data: DiarizationResult = await response.json();

            // Fallback calculations just in case
            if (data.duration === undefined || data.duration === 0) {
                if (data.segments && data.segments.length > 0) {
                    data.duration = data.segments[data.segments.length - 1].end;
                }
            }

            setDiarizationResult(data);
            return data;

        } catch (err) {
            if (err instanceof Error) {
                if (err.name === 'AbortError') {
                    throw new Error('Diarization was cancelled');
                }
                setError(err.message);
                throw err;
            }
            const errorMessage = 'Diarization failed';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setIsDiarizing(false);
        }
    }, []);

    const diarizeFile = useCallback(async (
        file: File,
        options: DiarizationOptions
    ): Promise<DiarizationResult> => {
        return diarizeAudio(file, options);
    }, [diarizeAudio]);

    const clearResults = useCallback(() => {
        setDiarizationResult(null);
        setError(null);

        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
    }, []);

    return {
        isDiarizing,
        diarizationResult,
        error,
        diarizeAudio,
        diarizeFile,
        clearResults
    };
};

export default useDiarization;
