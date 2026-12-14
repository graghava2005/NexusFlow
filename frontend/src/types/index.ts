export type DeviceType = 
  | 'temperature' 
  | 'humidity' 
  | 'energy' 
  | 'air_quality' 
  | 'industrial'
  | 'multisensor';

export type DeviceStatus = 'online' | 'offline' | 'degraded';

export interface Device {
  id: string;
  deviceId?: string;
  name: string;
  type: DeviceType;
  location: string;
  description: string;
  status: DeviceStatus;
  last_seen: string | null;
  created_at: string;
}

export interface TelemetryReading {
  id?: number | string;
  deviceId?: string;
  device_id: string;
  device_name?: string;
  temperature: number;
  humidity: number;
  energy_consumption: number;
  energy?: number;
  air_quality: number;
  aqi?: number;
  is_abnormal: boolean;
  timestamp: string;
}

export type ComparisonOperator = '>' | '<' | '==' | '>=' | '<=' | '!=';

export type AlertSeverity = 'critical' | 'warning' | 'info';

export type AlertStatus = 'active' | 'acknowledged' | 'resolved';

export interface Rule {
  id: number | string;
  name: string;
  description: string;
  device_id: string | null; // null means applies to all devices
  parameter: 'temperature' | 'humidity' | 'energy_consumption' | 'air_quality';
  operator: ComparisonOperator;
  threshold: number;
  severity: AlertSeverity;
  action_payload?: string;
  is_active: boolean;
  cooldown_seconds: number;
  last_triggered: string | null;
  created_at: string;
}

export interface Alert {
  id: number | string;
  rule_id: number | null;
  graphId?: string | null;
  nodeId?: string | null;
  device_id: string;
  deviceId?: string;
  device_name?: string;
  rule_name?: string;
  parameter: string;
  observed_value: number;
  threshold_value: number;
  severity: AlertSeverity;
  status: AlertStatus;
  message: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface RuleExecutionLog {
  id: number | string;
  rule_id: number | string;
  rule_name?: string;
  device_id: string;
  device_name?: string;
  condition_met: boolean;
  observed_value: number;
  details: string;
  evaluated_at: string;
}

export interface User {
  id: number | string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DashboardStats {
  total_devices: number;
  online_devices: number;
  offline_devices: number;
  active_alerts: number;
  critical_alerts: number;
  total_telemetry_readings: number;
  total_rules: number;
  active_rules: number;
  triggered_rules_24h: number;
  latest_telemetry: TelemetryReading[];
  recent_alerts: Alert[];
}

export interface SimulatorStatus {
  is_running: boolean;
  isRunning?: boolean;
  interval_seconds: number;
  intervalMs?: number;
  generated_count: number;
  total_generated?: number;
  active_device_ids: string[];
}

// --- Visual Graph & Reactive Pipeline Types ---

export type NodeCategory = 'source' | 'math' | 'action';

export interface VisualNodeData {
  label?: string;
  deviceId?: string;
  metric?: string;
  operand?: number;
  windowSize?: number;
  operator?: ComparisonOperator;
  threshold?: number;
  recipient?: string;
  severity?: AlertSeverity;
  url?: string;
  cooldownSeconds?: number;
  message?: string;
  logLevel?: string;
  // Dynamic runtime status injected via WebSockets
  lastExecution?: {
    status: 'active' | 'success' | 'filtered' | 'alert' | 'error';
    inputValue?: any;
    outputValue?: any;
    executionTimeMs?: number;
    timestamp: string;
  };
}

export interface VisualGraphDefinition {
  id: string;
  name: string;
  description: string;
  version: number;
  nodes: any[];
  edges: any[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface NodeExecutionEvent {
  graphId: string;
  nodeId: string;
  nodeType: string;
  deviceId: string;
  status: 'active' | 'success' | 'filtered' | 'alert' | 'error';
  inputValue?: any;
  outputValue?: any;
  executionTimeMs: number;
  timestamp: string;
}

export interface ActivePipeline {
  graphId: string;
  graphName: string;
  status: 'active' | 'paused' | 'stopped';
  stats: {
    processedCount: number;
    lastExecutedAt: string | null;
    errorCount: number;
    matchedCount: number;
  };
}
