import { API_BASE_URL, API_ENDPOINTS, type ApiResponse } from './supabase';
import { normalizeRole } from '../utils/rolePermissions';

// Token management
class TokenManager {
  private static instance: TokenManager;
  private token: string | null = null;

  private constructor() {
    this.token = localStorage.getItem('token');
  }

  static getInstance(): TokenManager {
    if (!TokenManager.instance) {
      TokenManager.instance = new TokenManager();
    }
    return TokenManager.instance;
  }

  setToken(token: string): void {
    this.token = token;
    localStorage.setItem('token', token);
  }

  getToken(): string | null {
    return this.token;
  }

  clearToken(): void {
    this.token = null;
    localStorage.removeItem('token');
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }
}

// HTTP client with authentication
class ApiClient {
  private tokenManager = TokenManager.getInstance();

  async request<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.tokenManager.getToken();

    const config: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Request failed');
      }

      return data;
    } catch (error) {
      console.error('API Request failed:', error);
      throw error;
    }
  }

  get<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  post<T = any>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  put<T = any>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  delete<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

// Authentication service
export class AuthService {
  private apiClient = new ApiClient();
  private tokenManager = TokenManager.getInstance();

  async sendLoginVerification(credentials: { email: string; password: string }) {
    return await this.apiClient.post(API_ENDPOINTS.auth.sendVerification, {
      email: credentials.email,
      password: credentials.password,
    });
  }

  async login(email: string, password: string, verificationCode?: string) {
    const response = await this.apiClient.post(API_ENDPOINTS.auth.login, {
      email,
      password,
      ...(verificationCode && { verificationCode }),
    });

    if (response.success && response.data) {
      // Handle the backend response structure
      const token = response.data.tokens?.accessToken || response.data.token;
      if (token) {
        this.tokenManager.setToken(token);
      }

      // Transform the backend user structure to match frontend expectations
      if (response.data.user) {
        const rawRole = response.data.user.userType || response.data.user.role?.roleName || response.data.user.role;
        const transformedUser = {
          ...response.data.user,
          role: normalizeRole(rawRole),
          fullName: response.data.user.fullName || `${response.data.user.firstName || ''} ${response.data.user.lastName || ''}`.trim() || response.data.user.username
        };
        
        // Return the response with transformed user data
        return {
          ...response,
          data: {
            ...response.data,
            user: transformedUser,
            token: token
          }
        };
      }
    }

    return response;
  }

  async register(userData: {
    email: string;
    password: string;
    username: string;
    firstName?: string;
    lastName?: string;
  }) {
    return this.apiClient.post(API_ENDPOINTS.auth.register, userData);
  }

  async logout() {
    try {
      await this.apiClient.post(API_ENDPOINTS.auth.logout);
    } catch (error) {
      console.error('Logout API call failed:', error);
    } finally {
      this.tokenManager.clearToken();
    }
  }

  async getProfile() {
    const response = await this.apiClient.get(API_ENDPOINTS.auth.profile);
    
    console.log('🔍 Raw profile response:', response);
    
    if (response.success && response.data) {
      // Transform the backend user structure to match frontend expectations
      const rawProfileRole = response.data.userType || response.data.role?.roleName || response.data.role;
      const transformedUser = {
        ...response.data,
        role: normalizeRole(rawProfileRole),
        fullName: response.data.fullName || `${response.data.firstName || ''} ${response.data.lastName || ''}`.trim() || response.data.username
      };
      
      console.log('👤 Transformed profile data:', transformedUser);
      
      return {
        ...response,
        data: transformedUser
      };
    }
    
    return response;
  }

  async refreshToken() {
    return this.apiClient.post(API_ENDPOINTS.auth.refresh);
  }

  async requestPasswordReset(email: string) {
    return this.apiClient.post(API_ENDPOINTS.auth.passwordReset.request, { email });
  }

  async verifyResetToken(token: string) {
    return this.apiClient.get(API_ENDPOINTS.auth.passwordReset.verify(token));
  }

  async resetPassword(token: string, newPassword: string, confirmPassword: string) {
    return this.apiClient.post(API_ENDPOINTS.auth.passwordReset.reset, {
      token,
      newPassword,
      confirmPassword
    });
  }

  isAuthenticated(): boolean {
    return this.tokenManager.isAuthenticated();
  }

  getToken(): string | null {
    return this.tokenManager.getToken();
  }
}

// Alert service
export class AlertService {
  private apiClient = new ApiClient();

  async getAlerts() {
    return this.apiClient.get(API_ENDPOINTS.alerts.list);
  }

  async createAlert(alert: Partial<SecurityAlert>) {
    return this.apiClient.post(API_ENDPOINTS.alerts.create, alert);
  }

  async updateAlert(id: string, updates: Partial<SecurityAlert>) {
    return this.apiClient.put(API_ENDPOINTS.alerts.update(id), updates);
  }

  async deleteAlert(id: string) {
    return this.apiClient.delete(API_ENDPOINTS.alerts.delete(id));
  }

  async acknowledgeAlert(id: string) {
    return this.apiClient.post(API_ENDPOINTS.alerts.acknowledge(id));
  }
}

// Keyword service
export class KeywordService {
  private apiClient = new ApiClient();

  async getKeywords() {
    return this.apiClient.get(API_ENDPOINTS.keywords.list);
  }

  async createKeyword(keyword: Partial<SecurityKeyword>) {
    return this.apiClient.post(API_ENDPOINTS.keywords.create, keyword);
  }

  async updateKeyword(id: string, updates: Partial<SecurityKeyword>) {
    return this.apiClient.put(API_ENDPOINTS.keywords.update(id), updates);
  }

  async deleteKeyword(id: string) {
    return this.apiClient.delete(API_ENDPOINTS.keywords.delete(id));
  }
}

// Audio Stream service
export class StreamService {
  private apiClient = new ApiClient();

  async getStreams() {
    return this.apiClient.get(API_ENDPOINTS.streams.list);
  }

  async createStream(stream: Partial<AudioStream>) {
    return this.apiClient.post(API_ENDPOINTS.streams.create, stream);
  }

  async updateStream(id: string, updates: Partial<AudioStream>) {
    return this.apiClient.put(API_ENDPOINTS.streams.update(id), updates);
  }

  async deleteStream(id: string) {
    return this.apiClient.delete(API_ENDPOINTS.streams.delete(id));
  }

  async startStream(id: string) {
    return this.apiClient.post(API_ENDPOINTS.streams.start(id));
  }

  async stopStream(id: string) {
    return this.apiClient.post(API_ENDPOINTS.streams.stop(id));
  }

  async getStreamStatus(id: string) {
    return this.apiClient.get(API_ENDPOINTS.streams.status(id));
  }
}

// Dashboard service
export class DashboardService {
  private apiClient = new ApiClient();

  async getStats() {
    return this.apiClient.get(API_ENDPOINTS.dashboard.stats);
  }

  async getActivity() {
    return this.apiClient.get(API_ENDPOINTS.dashboard.activity);
  }

  async getSystemStatus() {
    return this.apiClient.get(API_ENDPOINTS.dashboard.systemStatus);
  }
}

// Settings service
export class SettingsService {
  private apiClient = new ApiClient();

  async getSettings() {
    return this.apiClient.get(API_ENDPOINTS.settings.get);
  }

  async updateSettings(settings: Partial<SystemSettings>) {
    return this.apiClient.put(API_ENDPOINTS.settings.update, settings);
  }
}

// User service
export class UserService {
  private apiClient = new ApiClient();

  async getUsers() {
    return this.apiClient.get(API_ENDPOINTS.users.list);
  }

  async createUser(user: Partial<User>) {
    return this.apiClient.post(API_ENDPOINTS.users.create, user);
  }

  async updateUser(id: string, updates: Partial<User>) {
    return this.apiClient.put(API_ENDPOINTS.users.update(id), updates);
  }

  async deleteUser(id: string) {
    return this.apiClient.delete(API_ENDPOINTS.users.delete(id));
  }

  async getUserProfile() {
    return this.apiClient.get(API_ENDPOINTS.users.profile);
  }
}

// WebSocket service for real-time audio streaming
export class WebSocketService {
  private ws: WebSocket | null = null;
  private eventListeners: Map<string, Set<Function>> = new Map();

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(WS_ENDPOINT);

        this.ws.onopen = () => {
          console.log('WebSocket connected');
          resolve();
        };

        this.ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          this.emit('message', data);
        };

        this.ws.onclose = () => {
          console.log('WebSocket disconnected');
          this.emit('close');
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.emit('error', error);
          reject(error);
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  send(data: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  on(event: string, listener: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(listener);
  }

  off(event: string, listener: Function): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.delete(listener);
    }
  }

  private emit(event: string, data?: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(listener => listener(data));
    }
  }
}

// Export service instances
export const authService = new AuthService();
export const alertService = new AlertService();
export const keywordService = new KeywordService();
export const streamService = new StreamService();
export const dashboardService = new DashboardService();
export const settingsService = new SettingsService();
export const userService = new UserService();
export const wsService = new WebSocketService();

// Export types
export type {
  User,
  SecurityAlert,
  SecurityKeyword,
  AudioStream,
  SystemSettings,
  DashboardStats,
  ApiResponse,
  LoginRequest,
  AuthResponse
} from './supabase';