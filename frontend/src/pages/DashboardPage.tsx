import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  Wifi, 
  WifiOff, 
  AlertTriangle, 
  Activity, 
  Sliders, 
  CheckCircle2, 
  ArrowUpRight, 
  Clock, 
  RefreshCw,
  Flame,
  Droplets,
  Zap,
  Wind
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { DashboardStats, TelemetryReading, Alert, Device } from '../types';
import { api } from '../services/api';
import { useWebSocket } from '../contexts/WebSocketContext';
import { NavigationTab } from '../components/layout/Sidebar';

interface DashboardPageProps {
  onNavigateTab: (tab: NavigationTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigateTab }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryReading[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('1h');
  const [activeMetric, setActiveMetric] = useState<'temperature' | 'humidity' | 'energy_consumption' | 'air_quality'>('temperature');
  
  const { subscribeTelemetry, subscribeAlerts } = useWebSocket();

  const loadData = async () => {
    try {
      const [overview, hist, devs] = await Promise.all([
        api.getDashboardOverview(),
        api.getTelemetryHistory({ time_range: timeRange, limit: 40 }),
        api.getDevices(),
      ]);
      setStats(overview);
      setTelemetryHistory(hist);
      setDevices(devs);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000); // Poll overview every 10s as fallback
    return () => clearInterval(interval);
  }, [timeRange]);

  // Real-time WebSocket subscriptions
  useEffect(() => {
    const unsubTelemetry = subscribeTelemetry((newReading) => {
      setTelemetryHistory((prev) => {
        const next = [...prev, newReading];
        return next.slice(-40); // keep chart smooth
      });
      setStats((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          total_telemetry_readings: prev.total_telemetry_readings + 1,
          latest_telemetry: [newReading, ...prev.latest_telemetry.slice(0, 9)],
        };
      });
    });

    const unsubAlert = subscribeAlerts((newAlert) => {
      setStats((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          active_alerts: prev.active_alerts + 1,
          critical_alerts: newAlert.severity === 'critical' ? prev.critical_alerts + 1 : prev.critical_alerts,
          recent_alerts: [newAlert, ...prev.recent_alerts.slice(0, 9)],
        };
      });
    });

    return () => {
      unsubTelemetry();
      unsubAlert();
    };
  }, [subscribeTelemetry, subscribeAlerts]);

  const handleAcknowledgeAlert = async (id: number | string) => {
    try {
      await api.acknowledgeAlert(id);
      loadData();
    } catch (err) {
      console.error('Failed to acknowledge alert:', err);
    }
  };

  // Pie chart data for Device Health
  const onlineCount = stats?.online_devices ?? 0;
  const offlineCount = stats?.offline_devices ?? 0;
  const pieData = [
    { name: 'Online', value: onlineCount, color: '#22C55E' },
    { name: 'Offline', value: offlineCount, color: '#EF4444' },
  ];

  const formatChartTime = (timeStr: string) => {
    try {
      const d = new Date(timeStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return timeStr;
    }
  };

  const getMetricColor = (metric: string) => {
    switch (metric) {
      case 'temperature': return '#EF4444';
      case 'humidity': return '#3B82F6';
      case 'energy_consumption': return '#F59E0B';
      case 'air_quality': return '#06B6D4';
      default: return '#06B6D4';
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Devices */}
        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5 relative overflow-hidden group hover:border-cyan-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Monitored Devices
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Cpu className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{stats?.total_devices ?? 0}</span>
            <span className="text-xs font-medium text-emerald-400 flex items-center gap-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
              {stats?.online_devices ?? 0} Online
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>{stats?.offline_devices ?? 0} offline</span>
            <button 
              onClick={() => onNavigateTab('devices')}
              className="text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-0.5"
            >
              Inventory <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Active Alerts */}
        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5 relative overflow-hidden group hover:border-red-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Security & Rule Alerts
            </span>
            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{stats?.active_alerts ?? 0}</span>
            {(stats?.critical_alerts ?? 0) > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse">
                {stats?.critical_alerts} Critical
              </span>
            )}
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>Requires operational review</span>
            <button 
              onClick={() => onNavigateTab('alerts')}
              className="text-red-400 hover:text-red-300 font-medium flex items-center gap-0.5"
            >
              Review Alerts <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Telemetry Ingested */}
        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5 relative overflow-hidden group hover:border-cyan-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Telemetry Packets Processed
            </span>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">
              {(stats?.total_telemetry_readings ?? 0).toLocaleString()}
            </span>
            <span className="text-xs text-cyan-400 flex items-center gap-0.5 font-medium">
              Live Streaming
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>Sub-second DB persistence</span>
            <button 
              onClick={() => onNavigateTab('telemetry')}
              className="text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-0.5"
            >
              Monitor <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Active Rules */}
        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5 relative overflow-hidden group hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Automation Rules Running
            </span>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Sliders className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{stats?.active_rules ?? 0}</span>
            <span className="text-xs text-purple-400 font-medium">
              of {stats?.total_rules ?? 0} active
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>{stats?.triggered_rules_24h ?? 0} fired in 24h</span>
            <button 
              onClick={() => onNavigateTab('rules')}
              className="text-purple-400 hover:text-purple-300 font-medium flex items-center gap-0.5"
            >
              Configure <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Visual Telemetry Stream & Device Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 2 Cols: Real-Time Telemetry Stream Chart */}
        <div className="lg:col-span-2 bg-nexus-card border border-nexus-border rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                Live Sensor Telemetry Stream
              </h2>
              <p className="text-xs text-slate-400">
                Continuous reactive time-series sensor ingestion via WebSockets
              </p>
            </div>

            {/* Metric Buttons & Time Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl bg-nexus-secondary p-1 border border-nexus-border text-xs">
                <button
                  onClick={() => setActiveMetric('temperature')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                    activeMetric === 'temperature' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Temp (°C)
                </button>
                <button
                  onClick={() => setActiveMetric('humidity')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                    activeMetric === 'humidity' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Hum (%)
                </button>
                <button
                  onClick={() => setActiveMetric('energy_consumption')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                    activeMetric === 'energy_consumption' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Energy (kWh)
                </button>
                <button
                  onClick={() => setActiveMetric('air_quality')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                    activeMetric === 'air_quality' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  AQI
                </button>
              </div>

              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-2.5 py-1 bg-nexus-secondary border border-nexus-border rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
              >
                <option value="15m">15m Window</option>
                <option value="1h">1h Window</option>
                <option value="6h">6h Window</option>
                <option value="24h">24h Window</option>
              </select>
            </div>
          </div>

          {/* Recharts Area Chart */}
          <div className="h-72 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={telemetryHistory}>
                <defs>
                  <linearGradient id="metricGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={getMetricColor(activeMetric)} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={getMetricColor(activeMetric)} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F293D" vertical={false} />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={formatChartTime}
                  stroke="#64748B" 
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#172033',
                    borderColor: '#1F293D',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
                  }}
                  labelFormatter={formatChartTime}
                />
                <Area 
                  type="monotone" 
                  dataKey={activeMetric} 
                  stroke={getMetricColor(activeMetric)} 
                  strokeWidth={2.5}
                  fillOpacity={1} 
                  fill="url(#metricGradient)" 
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 1 Col: Device Status Distribution & Quick Simulator Control */}
        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400" />
              Device Fleet Connectivity
            </h2>
            <p className="text-xs text-slate-400 mb-3">
              Operational availability & health status
            </p>

            {/* Donut Chart */}
            <div className="h-44 w-full relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute text-center pointer-events-none">
                <span className="text-2xl font-extrabold text-white">{stats?.total_devices ?? 0}</span>
                <span className="text-[10px] block text-slate-400 uppercase font-semibold">Devices</span>
              </div>
            </div>

            {/* Status Legend */}
            <div className="flex justify-around mt-1 pt-3 border-t border-nexus-border">
              <div className="text-center">
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span>Online</span>
                </div>
                <span className="text-lg font-bold text-white">{onlineCount}</span>
              </div>
              <div className="text-center">
                <div className="flex items-center gap-1.5 text-xs text-red-400 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  <span>Offline</span>
                </div>
                <span className="text-lg font-bold text-white">{offlineCount}</span>
              </div>
            </div>
          </div>

          {/* Quick Shortcuts to Device Management */}
          <div className="mt-4 pt-3 border-t border-nexus-border flex justify-between items-center text-xs">
            <span className="text-slate-400">Industrial telemetry engine</span>
            <button
              onClick={() => onNavigateTab('devices')}
              className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
            >
              Manage Fleet &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Alerts Table & Live Device Values */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 2 Cols: Recent Alerts Feed */}
        <div className="lg:col-span-2 bg-nexus-card border border-nexus-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Recent Automation Rule Triggers
              </h2>
              <p className="text-xs text-slate-400">
                Latest alerts evaluated and recorded by the rule engine
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('alerts')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
            >
              All Alerts ({stats?.active_alerts ?? 0}) &rarr;
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-nexus-border pb-2">
                <tr>
                  <th className="py-2.5 font-semibold">Severity</th>
                  <th className="py-2.5 font-semibold">Device</th>
                  <th className="py-2.5 font-semibold">Condition Message</th>
                  <th className="py-2.5 font-semibold">Timestamp</th>
                  <th className="py-2.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nexus-border/60">
                {stats?.recent_alerts && stats.recent_alerts.length > 0 ? (
                  stats.recent_alerts.slice(0, 5).map((alert) => (
                    <tr key={alert.id} className="hover:bg-nexus-secondary/50 transition-colors">
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            alert.severity === 'critical'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : alert.severity === 'warning'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                          }`}
                        >
                          {alert.severity}
                        </span>
                      </td>
                      <td className="py-3 font-semibold text-slate-200">
                        {alert.device_name || alert.device_id}
                      </td>
                      <td className="py-3 text-slate-300 max-w-xs truncate">
                        {alert.message}
                      </td>
                      <td className="py-3 text-slate-400 whitespace-nowrap">
                        {new Date(alert.created_at).toLocaleTimeString()}
                      </td>
                      <td className="py-3 text-right">
                        {alert.status === 'active' ? (
                          <button
                            onClick={() => handleAcknowledgeAlert(alert.id)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700 transition-colors"
                          >
                            Acknowledge
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 capitalize font-medium">
                            {alert.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No active alerts. All IoT systems are operating within safe baseline parameters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 1 Col: Live Device Telemetry Snapshots */}
        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Wifi className="w-4 h-4 text-cyan-400" />
                Live Fleet Snapshot
              </h2>
              <p className="text-xs text-slate-400">
                Latest broadcast packets from devices
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('telemetry')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold"
            >
              View Studio &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {devices.slice(0, 4).map((dev) => (
              <div 
                key={dev.id} 
                className="p-3 rounded-xl bg-nexus-secondary/70 border border-nexus-border hover:border-slate-700 transition-all"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-xs text-slate-200">{dev.name}</span>
                  <span className={`w-2 h-2 rounded-full ${dev.status === 'online' ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
                </div>
                <div className="text-[11px] text-slate-400 flex items-center justify-between">
                  <span>ID: {dev.id}</span>
                  <span className="text-slate-400">{dev.location}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
