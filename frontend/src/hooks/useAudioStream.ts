import { useState, useEffect, useRef, useCallback } from 'react';
import { API_CONFIG } from '../config/api';

export const useAudioStream = () => {
    const [audioData, setAudioData] = useState<number[]>([]);
    const [isActive, setIsActive] = useState(false);
    const wsRef = useRef<WebSocket | null>(null);

    const connect = useCallback(() => {
        const wsUrl = `${API_CONFIG.WS_URL}/dashboard/events`; // Same endpoint as alerts

        // Avoid duplicate connection if useAlerts is also open, but for now separate is safer for logic isolation
        // In production, use a Context to share the socket
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            console.log('✅ Connected to Audio Stream Visualization');
            setIsActive(true);
        };

        ws.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);

                if (message.type === 'audio_waveform') {
                    // Update audio data for visualization
                    // Expecting message.samples to be number[] (-1.0 to 1.0)
                    setAudioData(message.samples);
                    setIsActive(true);
                }
            } catch (e) {
                // Ignore parsing errors for high-freq data
            }
        };

        ws.onclose = () => {
            setIsActive(false);
            wsRef.current = null;
            // Auto-reconnect managed by component re-mount or simple timeout
            setTimeout(connect, 3000);
        };

        ws.onerror = () => {
            ws.close();
        };

        wsRef.current = ws;
    }, []);

    useEffect(() => {
        connect();
        return () => {
            if (wsRef.current) wsRef.current.close();
        };
    }, [connect]);

    return { audioData, isActive };
};
