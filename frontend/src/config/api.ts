/**
 * API Configuration
 * Centralized configuration for API endpoints and settings
 */

// Determine the base URL based on environment
const getBaseUrl = (): string => {
  // Always prefer the env var set in docker-compose / .env
  if (import.meta.env?.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  if (typeof window === 'undefined') {
    return 'http://localhost:3002';
  }

  const isDevelopment = window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  if (isDevelopment) {
    // Route through the Node.js backend (port 3002) which proxies to Python AI.
    // Calling Python AI (8000) directly causes CORS errors since it doesn't
    // have Access-Control-Allow-Origin configured for browser origins.
    return 'http://localhost:3002';
  } else {
    return window.location.origin;
  }
};

// Determine the WebSocket URL based on environment
const getWsUrl = (): string => {
  if (typeof window === 'undefined') return 'ws://localhost:3002';

  // Check for env var override (Vite style)
  if (import.meta.env?.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }

  const isDevelopment = window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  if (isDevelopment) {
    return 'ws://localhost:3002'; // Default local backend
  } else {
    // Production wss://
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}`;
  }
};

export const API_CONFIG = {
  BASE_URL: getBaseUrl(),
  WS_URL: getWsUrl(),

  // API Endpoints
  ENDPOINTS: {
    // Authentication
    AUTH: {
      LOGIN: '/api/auth/login',
      LOGOUT: '/api/auth/logout',
      REGISTER: '/api/auth/register',
      VERIFY_TOKEN: '/api/auth/verify-token',
    },

    // Alerts
    ALERTS: {
      LIST: '/api/alerts',
      CREATE: '/api/alerts',
      UPDATE: (id: string) => `/api/alerts/${id}`,
      DELETE: (id: string) => `/api/alerts/${id}`,
      ACKNOWLEDGE: (id: string) => `/api/alerts/${id}/acknowledge`,
      RESOLVE: (id: string) => `/api/alerts/${id}/resolve`,
    },

    // AI Services - all routes go through Node.js backend (/api/ai) which proxies to Python AI
    AI: {
      TRANSCRIPTION: '/api/ai/transcription',
      DIARIZATION: '/api/ai/diarization',
      SEGMENTATION: '/api/ai/segmentation',
      AUDIO_PROCESS: '/api/ai/process',
    },

    // User Management
    USERS: {
      LIST: '/api/users',
      CREATE: '/api/users',
      UPDATE: (id: string) => `/api/users/${id}`,
      DELETE: (id: string) => `/api/users/${id}`,
    },

    // Streams
    STREAMS: {
      LIST: '/api/streams',
      CREATE: '/api/streams',
      UPDATE: (id: string) => `/api/streams/${id}`,
      DELETE: (id: string) => `/api/streams/${id}`,
    },
  },

  // Request timeouts (in milliseconds)
  TIMEOUTS: {
    DEFAULT: 30000,      // 30 seconds
    TRANSCRIPTION: 300000, // 5 minutes for transcription
    UPLOAD: 180000,      // 3 minutes for file uploads
  },

  // File upload limits
  UPLOAD_LIMITS: {
    MAX_FILE_SIZE: 100 * 1024 * 1024, // 100MB
    ALLOWED_AUDIO_TYPES: [
      'audio/mp3',
      'audio/mpeg',
      'audio/wav',
      'audio/wave',
      'audio/x-wav',
      'audio/flac',
      'audio/x-flac',
      'audio/m4a',
      'audio/x-m4a',
      'audio/webm',
      'audio/ogg',
      'audio/aac',
    ],
  },

  // Feature flags
  FEATURES: {
    ENABLE_MOCK_FALLBACK: false, // Disabled — real backend errors must surface
    ENABLE_AUDIO_ANALYSIS: false,
    ENABLE_LOGGING: true,
  },
};

/**
 * Create full URL for an API endpoint
 */
export const createApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

/**
 * Get authorization headers
 */
export const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Create standard fetch options
 */
export const createFetchOptions = (options: RequestInit = {}): RequestInit => {
  return {
    headers: {
      ...getAuthHeaders(),
      ...options.headers,
    },
    ...options,
  };
};

/**
 * Check if a file type is supported for transcription
 */
export const isValidAudioFile = (file: File): boolean => {
  return API_CONFIG.UPLOAD_LIMITS.ALLOWED_AUDIO_TYPES.includes(file.type.toLowerCase());
};

/**
 * Check if a file size is within limits
 */
export const isValidFileSize = (file: File): boolean => {
  return file.size <= API_CONFIG.UPLOAD_LIMITS.MAX_FILE_SIZE;
};

/**
 * Validate an audio file for transcription
 */
export const validateAudioFile = (file: File): { valid: boolean; error?: string } => {
  if (!isValidAudioFile(file)) {
    return {
      valid: false,
      error: `Unsupported file type. Please use: ${API_CONFIG.UPLOAD_LIMITS.ALLOWED_AUDIO_TYPES.join(', ')}`,
    };
  }

  if (!isValidFileSize(file)) {
    const maxSizeMB = API_CONFIG.UPLOAD_LIMITS.MAX_FILE_SIZE / (1024 * 1024);
    return {
      valid: false,
      error: `File size too large. Maximum size is ${maxSizeMB}MB.`,
    };
  }

  return { valid: true };
};

export default API_CONFIG;