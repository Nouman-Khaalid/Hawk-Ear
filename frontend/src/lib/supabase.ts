// Backend API Configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3002';

// Debug log
console.log('🔧 API_BASE_URL:', API_BASE_URL);
console.log('🔧 VITE_API_URL:', import.meta.env.VITE_API_URL);

// API endpoints
export const API_ENDPOINTS = {
  // Authentication
  auth: {
    login: '/api/v2/auth/login',
    sendVerification: '/api/auth/send-login-verification',
    register: '/api/auth/register',
    logout: '/api/auth/logout',
    refresh: '/api/auth/refresh',
    profile: '/api/auth/profile',
    passwordReset: {
      request: '/api/password-reset/request',
      verify: (token: string) => `/api/password-reset/verify/${token}`,
      reset: '/api/password-reset/reset'
    }
  },
  // Users
  users: {
    list: '/api/users',
    create: '/api/users',
    update: (id: string) => `/api/users/${id}`,
    delete: (id: string) => `/api/users/${id}`,
    profile: '/api/users/profile'
  },
  // Alerts
  alerts: {
    list: '/api/alerts',
    create: '/api/alerts',
    update: (id: string) => `/api/alerts/${id}`,
    delete: (id: string) => `/api/alerts/${id}`,
    acknowledge: (id: string) => `/api/alerts/${id}/acknowledge`
  },
  // Keywords
  keywords: {
    list: '/api/keywords',
    create: '/api/keywords',
    update: (id: string) => `/api/keywords/${id}`,
    delete: (id: string) => `/api/keywords/${id}`
  },
  // Audio Streams
  streams: {
    list: '/api/streams',
    create: '/api/streams',
    update: (id: string) => `/api/streams/${id}`,
    delete: (id: string) => `/api/streams/${id}`,
    start: (id: string) => `/api/streams/${id}/start`,
    stop: (id: string) => `/api/streams/${id}/stop`,
    status: (id: string) => `/api/streams/${id}/status`
  },
  // Settings
  settings: {
    get: '/api/settings',
    update: '/api/settings'
  },
  // Dashboard
  dashboard: {
    stats: '/api/dashboard/stats',
    activity: '/api/dashboard/activity',
    systemStatus: '/api/dashboard/system-status'
  },
  // AI Pipeline
  ai: {
    analyze: '/api/ai/analyze',
    models: '/api/ai/models',
    pipeline: '/api/pipeline'
  }
};

// WebSocket endpoint
export const WS_ENDPOINT = `ws://localhost:3002/audio/stream`;

// API response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Authentication types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface User {
  userId: string;
  email: string;
  username: string;
  fullName?: string;
  avatarUrl?: string;
  role: 'Admin' | 'Analyst' | 'Viewer';
  status: 'Active' | 'Inactive' | 'Suspended' | 'Locked';
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

// Alert types
export interface SecurityAlert {
  id: string;
  type: 'audio_keyword' | 'system_error' | 'security_breach' | 'maintenance';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  source: string;
  timestamp: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolved: boolean;
  resolvedAt?: string;
  metadata?: Record<string, any>;
}

// Keyword types
export interface SecurityKeyword {
  id: string;
  keyword: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  isActive: boolean;
  description?: string;
  category: string;
  createdAt: string;
  updatedAt: string;
}

// Audio Stream types
export interface AudioStream {
  id: string;
  name: string;
  type: 'websocket' | 'rtsp' | 'file';
  url?: string;
  isActive: boolean;
  status: 'idle' | 'starting' | 'running' | 'stopping' | 'error';
  metadata?: {
    sampleRate?: number;
    bitRate?: number;
    format?: string;
    duration?: number;
  };
  healthStatus: {
    lastHeartbeat: string;
    errorCount: number;
    uptime: number;
    performance: {
      avgLatency: number;
      throughput: number;
    };
  };
  createdAt: string;
  updatedAt: string;
}

// System Settings types
export interface SystemSettings {
  id: string;
  audioProcessing: {
    sampleRate: number;
    bufferSize: number;
    noiseReduction: boolean;
    gainControl: boolean;
  };
  alertSettings: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    webhookUrl?: string;
    retryAttempts: number;
  };
  securitySettings: {
    sessionTimeout: number;
    maxLoginAttempts: number;
    passwordPolicy: {
      minLength: number;
      requireSpecialChars: boolean;
      requireNumbers: boolean;
      requireUppercase: boolean;
    };
  };
  systemSettings: {
    logLevel: 'debug' | 'info' | 'warn' | 'error';
    logRetention: number;
    backupFrequency: 'hourly' | 'daily' | 'weekly';
    maintenanceMode: boolean;
  };
}

// Dashboard Stats types
export interface DashboardStats {
  activeStreams: number;
  totalAlerts: number;
  pendingAlerts: number;
  systemUptime: string;
  totalKeywords: number;
  activeUsers: number;
  processingQueue: {
    pending: number;
    processing: number;
    completed: number;
    failed: number;
  };
}
