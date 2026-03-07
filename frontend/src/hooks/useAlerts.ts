import { useState, useEffect, useRef, useCallback } from 'react';
import { API_CONFIG } from '../config/api';

export interface Alert {
    id: string;
    type: 'keyword' | 'sound_event';
    severity: 'critical' | 'warning' | 'info';
    message: string;
    streamId?: string;
    timestamp: number;
    details?: any;
}

export const useAlerts = () => {
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const wsRef = useRef<WebSocket | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const connect = useCallback(() => {
        // Determine WebSocket URL from centralized config
        const wsUrl = `${API_CONFIG.WS_URL}/dashboard/events`;

        console.log('🔔 Connecting to Alert System:', wsUrl);

        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            console.log('✅ Connected to Alert System');
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                if (data.type === 'alert') {
                    const newAlert: Alert = {
                        id: `alert-${Date.now()}-${Math.random()}`, // Client-side unique ID
                        type: data.alertType,
                        severity: data.severity,
                        message: data.message,
                        streamId: data.streamId,
                        timestamp: data.timestamp,
                        details: data.details
                    };

                    addAlert(newAlert);
                }
            } catch (e) {
                console.error('Failed to parse alert message:', e);
            }
        };

        ws.onclose = () => {
            console.log('❌ Disconnected from Alert System. Reconnecting in 5s...');
            wsRef.current = null;
            reconnectTimeoutRef.current = setTimeout(connect, 5000);
        };

        ws.onerror = (err) => {
            console.error('Alert Socket Error:', err);
            ws.close();
        };

        wsRef.current = ws;
    }, []);

    useEffect(() => {
        connect();
        return () => {
            if (wsRef.current) wsRef.current.close();
            if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
        };
    }, [connect]);

    const addAlert = (alert: Alert) => {
        setAlerts(prev => [alert, ...prev].slice(0, 5)); // Keep max 5 alerts

        // Auto-dismiss critical alerts after 10s, others after 5s
        const dismissTime = alert.severity === 'critical' ? 10000 : 5000;

        setTimeout(() => {
            dismissAlert(alert.id);
        }, dismissTime);
    };

    const dismissAlert = (id: string) => {
        setAlerts(prev => prev.filter(a => a.id !== id));
    };

    return { alerts, dismissAlert };
};
