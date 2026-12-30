import { 
  User, AuthResponse, Device, TelemetryReading, Rule, 
  Alert, RuleExecutionLog, DashboardStats, SimulatorStatus,
  VisualGraphDefinition, ActivePipeline
} from '../types';

import { API_BASE } from './endpoints';

class ApiService {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('nexusflow_token');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('nexusflow_token', token);
    } else {
      localStorage.removeItem('nexusflow_token');
    }
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 204) {
      return {} as T;
    }

    if (!response.headers.get('content-type')?.includes('application/json')) {
      throw new Error('The API is unavailable or starting up. Please retry shortly.');
    }
    const data = await response.json();

    if (!response.ok) {
      const errorMsg = data.detail || data.error || response.statusText || 'Request failed';
      throw new Error(typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
    }

    return data as T;
  }

  // --- Auth ---
  async login(email: string, password: string): Promise<AuthResponse> {
    const data = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(data.access_token);
    return data;
  }

  async demoLogin(): Promise<AuthResponse> {
    const data = await this.request<AuthResponse>('/auth/demo-login', {
      method: 'POST',
    });
    this.setToken(data.access_token);
    return data;
  }

  async register(full_name: string, email: string, password: string, role = 'operator'): Promise<AuthResponse> {
    const data = await this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name, email, password, role }),
    });
    this.setToken(data.access_token);
    return data;
  }

  async getProfile(): Promise<User> {
    return this.request<User>('/auth/me');
  }

  logout() {
    this.setToken(null);
  }

  // --- Devices ---
  async getDevices(params?: { type?: string; status?: string; search?: string }): Promise<Device[]> {
    const q = new URLSearchParams();
    if (params?.type) q.append('type', params.type);
    if (params?.status) q.append('status', params.status);
    if (params?.search) q.append('search', params.search);
    return this.request<Device[]>(`/devices?${q.toString()}`);
  }

  async createDevice(device: Partial<Device>): Promise<Device> {
    return this.request<Device>('/devices', {
      method: 'POST',
      body: JSON.stringify(device),
    });
  }

  async updateDevice(id: string, updates: Partial<Device>): Promise<Device> {
    return this.request<Device>(`/devices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async toggleDeviceStatus(id: string): Promise<Device> {
    const devices = await this.getDevices();
    const current = devices.find(d => d.id === id || d.deviceId === id);
    const newStatus = current?.status === 'online' ? 'offline' : 'online';
    return this.updateDevice(id, { status: newStatus });
  }

  async deleteDevice(id: string): Promise<void> {
    await this.request(`/devices/${id}`, { method: 'DELETE' });
  }

  // --- Telemetry ---
  async getLatestTelemetry(deviceId?: string): Promise<TelemetryReading[]> {
    const q = deviceId ? `?deviceId=${deviceId}` : '';
    return this.request<TelemetryReading[]>(`/telemetry/latest${q}`);
  }

  async getTelemetryHistory(
    deviceIdOrParams?: string | { device_id?: string; deviceId?: string; time_range?: string; limit?: number },
    limit = 50
  ): Promise<TelemetryReading[]> {
    const q = new URLSearchParams();
    if (typeof deviceIdOrParams === 'string') {
      if (deviceIdOrParams) q.append('deviceId', deviceIdOrParams);
      q.append('limit', limit.toString());
    } else if (deviceIdOrParams) {
      const dev = deviceIdOrParams.deviceId || deviceIdOrParams.device_id;
      if (dev) q.append('deviceId', dev);
      if (deviceIdOrParams.limit) q.append('limit', deviceIdOrParams.limit.toString());
    }
    return this.request<TelemetryReading[]>(`/telemetry/history?${q.toString()}`);
  }

  async getTelemetryStats(_deviceId?: string): Promise<any> {
    return this.request('/telemetry/stats');
  }

  async ingestTelemetry(reading: Partial<TelemetryReading>): Promise<any> {
    return this.request('/telemetry/ingest', {
      method: 'POST',
      body: JSON.stringify(reading),
    });
  }

  async ingestBatch(readings: any[]): Promise<any> {
    return this.request('/telemetry/batch', {
      method: 'POST',
      body: JSON.stringify(readings),
    });
  }

  // --- Visual Graphs & Pipelines ---
  async getGraphs(): Promise<VisualGraphDefinition[]> {
    return this.request<VisualGraphDefinition[]>('/graphs');
  }

  async getGraph(id: string): Promise<VisualGraphDefinition> {
    return this.request<VisualGraphDefinition>(`/graphs/${id}`);
  }

  async createGraph(graph: Partial<VisualGraphDefinition>): Promise<{ success: boolean; graph: VisualGraphDefinition; validation: any }> {
    return this.request('/graphs', {
      method: 'POST',
      body: JSON.stringify(graph),
    });
  }

  async updateGraph(id: string, graph: Partial<VisualGraphDefinition>): Promise<{ success: boolean; graph: VisualGraphDefinition; validation: any }> {
    return this.request(`/graphs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(graph),
    });
  }

  async deleteGraph(id: string): Promise<void> {
    await this.request(`/graphs/${id}`, { method: 'DELETE' });
  }

  async compileGraph(id: string, payload?: any): Promise<{ success: boolean; message: string; validation: any }> {
    return this.request(`/graphs/${id}/compile`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  }

  async activateGraph(id: string): Promise<{ success: boolean; message: string; status: string }> {
    return this.request(`/graphs/${id}/activate`, {
      method: 'POST',
    });
  }

  async pauseGraph(id: string): Promise<void> {
    await this.request(`/graphs/${id}/pause`, { method: 'POST' });
  }

  async resumeGraph(id: string): Promise<void> {
    await this.request(`/graphs/${id}/resume`, { method: 'POST' });
  }

  async stopGraph(id: string): Promise<void> {
    await this.request(`/graphs/${id}/stop`, { method: 'POST' });
  }

  async getActivePipelines(): Promise<ActivePipeline[]> {
    return this.request<ActivePipeline[]>('/graphs/pipelines/active');
  }

  // --- Rules (Compatibility Layer) ---
  async getRules(): Promise<Rule[]> {
    return this.request<Rule[]>('/rules');
  }

  async getRuleLogs(_ruleId?: number, _limit = 50): Promise<RuleExecutionLog[]> {
    return this.request<RuleExecutionLog[]>('/rules/logs');
  }

  // --- Alerts ---
  async getAlerts(params?: { status?: string; severity?: string; deviceId?: string; device_id?: string; search?: string; limit?: number }): Promise<Alert[]> {
    const q = new URLSearchParams();
    if (params?.status) q.append('status', params.status);
    if (params?.severity) q.append('severity', params.severity);
    if (params?.search) q.append('search', params.search);
    const dev = params?.deviceId || params?.device_id;
    if (dev) q.append('deviceId', dev);
    if (params?.limit) q.append('limit', params.limit.toString());
    return this.request<Alert[]>(`/alerts?${q.toString()}`);
  }

  async getAlertStats(): Promise<{ active_total: number; critical: number; warning: number; info: number }> {
    return this.request('/alerts/stats');
  }

  async acknowledgeAlert(id: number | string): Promise<Alert> {
    await this.request(`/alerts/${id}/acknowledge`, { method: 'POST' });
    return { id, status: 'acknowledged' } as Alert;
  }

  async resolveAlert(id: number | string): Promise<Alert> {
    await this.request(`/alerts/${id}/resolve`, { method: 'POST' });
    return { id, status: 'resolved' } as Alert;
  }

  async acknowledgeAllAlerts(): Promise<void> {
    await this.request('/alerts/acknowledge-all', { method: 'POST' });
  }

  async resolveAllAlerts(): Promise<void> {
    await this.request('/alerts/resolve-all', { method: 'POST' });
  }

  // --- Webhooks & SMS Integrations ---
  async getWebhookHistory(): Promise<any[]> {
    return this.request('/webhooks/history');
  }

  async getSmsHistory(): Promise<any[]> {
    return this.request('/sms/history');
  }

  async testWebhook(payload: any): Promise<any> {
    return this.request('/webhooks/test', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async testSms(payload: any): Promise<any> {
    return this.request('/sms/test', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Analytics & Dashboard ---
  async getDashboardStats(): Promise<DashboardStats> {
    return this.request<DashboardStats>('/analytics/dashboard-stats');
  }

  async getDashboardOverview(): Promise<DashboardStats> {
    return this.getDashboardStats();
  }

  async getAnalyticsReport(): Promise<any> {
    return this.request('/analytics/report');
  }

  async downloadCsv(type: 'telemetry' | 'alerts', deviceId?: string) {
    const params = new URLSearchParams({ type });
    if (deviceId && deviceId !== 'all') params.set('deviceId', deviceId);
    const response = await fetch(API_BASE + '/analytics/export/csv?' + params, {
      headers: { Authorization: 'Bearer ' + this.token },
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('text/csv')) {
      throw new Error('Could not download the report. Please sign in and try again.');
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await response.blob());
    link.download = 'nexusflow_' + type + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  // --- Simulator ---
  async getSimulatorStatus(): Promise<SimulatorStatus> {
    const data = await this.request<any>('/simulator/status');
    return {
      ...data,
      total_generated: data.generatedCount || data.generated_count || 0,
    };
  }

  async startSimulator(): Promise<void> {
    await this.request('/simulator/start', { method: 'POST' });
  }

  async stopSimulator(): Promise<void> {
    await this.request('/simulator/stop', { method: 'POST' });
  }

  async pauseSimulator(): Promise<void> {
    await this.request('/simulator/pause', { method: 'POST' });
  }

  async resumeSimulator(): Promise<void> {
    await this.request('/simulator/resume', { method: 'POST' });
  }

  async configureSimulator(config: { interval_seconds?: number; active_device_ids?: string[] }): Promise<void> {
    await this.request('/simulator/config', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  async setSimulatorInterval(seconds: number): Promise<void> {
    return this.configureSimulator({ interval_seconds: seconds });
  }

  async injectAnomaly(scenario: string, deviceId = 'TURBINE-001'): Promise<any> {
    return this.request('/simulator/inject', {
      method: 'POST',
      body: JSON.stringify({ scenario, device_id: deviceId }),
    });
  }
}

export const api = new ApiService();
