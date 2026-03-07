import React from 'react';
import { AlertTriangle, ShieldAlert, X } from 'lucide-react';
import { Alert } from '../hooks/useAlerts';

interface AlertBannerProps {
    alerts: Alert[];
    onDismiss: (id: string) => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ alerts, onDismiss }) => {
    if (alerts.length === 0) return null;

    return (
        <div className="fixed top-4 left-0 right-0 z-50 flex flex-col items-center space-y-2 pointer-events-none px-4">
            {alerts.map((alert) => (
                <div
                    key={alert.id}
                    className={`
            pointer-events-auto
            flex items-center justify-between
            w-full max-w-2xl
            px-6 py-4 rounded-xl shadow-2xl
            transform transition-all duration-300 ease-out translate-y-0 opacity-100
            ${alert.severity === 'critical'
                            ? 'bg-gradient-to-r from-red-600 to-red-800 text-white animate-pulse-subtle border-2 border-red-400'
                            : 'bg-gradient-to-r from-yellow-500 to-orange-600 text-white border-2 border-yellow-300'}
          `}
                >
                    <div className="flex items-center space-x-4">
                        <div className={`p-2 rounded-full ${alert.severity === 'critical' ? 'bg-red-900/30' : 'bg-yellow-900/20'}`}>
                            {alert.severity === 'critical' ? (
                                <ShieldAlert className="h-8 w-8 animate-bounce-subtle" />
                            ) : (
                                <AlertTriangle className="h-8 w-8" />
                            )}
                        </div>
                        <div>
                            <h3 className="text-xl font-bold tracking-wide uppercase">
                                {alert.severity === 'critical' ? 'CRITICAL THREAT DETECTED' : 'WARNING'}
                            </h3>
                            <p className="font-semibold text-lg opacity-95">
                                {alert.message}
                            </p>
                            <p className="text-xs opacity-75 mt-1">
                                Stream: {alert.streamId || 'Unknown'} | {new Date(alert.timestamp).toLocaleTimeString()}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => onDismiss(alert.id)}
                        className="p-2 hover:bg-white/20 rounded-full transition-colors"
                    >
                        <X className="h-6 w-6" />
                    </button>
                </div>
            ))}

            <style>{`
        @keyframes pulse-subtle {
          0%, 100% { box-shadow: 0 0 15px rgba(220, 38, 38, 0.5); transform: scale(1); }
          50% { box-shadow: 0 0 30px rgba(220, 38, 38, 0.8); transform: scale(1.02); }
        }
        .animate-pulse-subtle {
          animation: pulse-subtle 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        .animate-bounce-subtle {
            animation: bounce 1s infinite;
        }
      `}</style>
        </div>
    );
};
