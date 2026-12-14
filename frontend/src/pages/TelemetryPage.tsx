import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Flame, 
  Droplets, 
  Zap, 
  Wind, 
  Clock, 
  Filter, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle,
  RefreshCw,
  LineChart as LineChartIcon,
  Layers,
  Send
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend,
  ReferenceLine
} from 'recharts';
import { Device, TelemetryReading } from '../types';
import { api } from '../services/api';
import { useWebSocket } from '../contexts/WebSocketContext';

export const TelemetryPage: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('all');
  const [selectedMetric, setSelectedMetric] = useState<string>('all'); // 'all', 'temperature', 'humidity', 'energy_consumption', 'air_quality'
  const [chartType, setChartType] = useState<'area' | 'line'>('area');
  const [timeRange, setTimeRange] = useState<string>('1h');
  const [readings, setReadings] = useState<TelemetryReading[]>([]);
  const [stats, setStats] = useState<Record<string, { current: number; min: number; max: number; avg: number; count: number }>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Manual ingestion test modal/form
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTemp, setManualTemp] = useState(26.5);
  const [manualHum, setManualHum] = useState(48.0);
  const [manualEnergy, setManualEnergy] = useState(38.0);
  const [manualAqi, setManualAqi] = useState(55.0);
  const [manualAbnormal, setManualAbnormal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { subscribeTelemetry } = useWebSocket();

  const loadData = async () => {
    try {
      const [devList, histData, statsData] = await Promise.all([
        api.getDevices(),
        api.getTelemetryHistory({
          device_id: selectedDeviceId,
          time_range: timeRange,
          limit: 100,
        }),
        api.getTelemetryStats(selectedDeviceId === 'all' ? undefined : selectedDeviceId),
      ]);
      setDevices(devList);
      setReadings(histData);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to load telemetry studio data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDeviceId, timeRange]);

  // Real-time WebSocket packet stream
  useEffect(() => {
    const unsub = subscribeTelemetry((packet) => {
      if (selectedDeviceId === 'all' || packet.device_id === selectedDeviceId) {
        setReadings((prev) => {
          const next = [...prev, packet];
          return next.slice(-80); // keep chart fast & responsive
        });
        // Update stats live
        setStats((prev) => {
          const t = prev.temperature || { current: 0, min: 0, max: 0, avg: 0, count: 0 };
          const h = prev.humidity || { current: 0, min: 0, max: 0, avg: 0, count: 0 };
          const e = prev.energy_consumption || { current: 0, min: 0, max: 0, avg: 0, count: 0 };
          const a = prev.air_quality || { current: 0, min: 0, max: 0, avg: 0, count: 0 };

          return {
            temperature: {
              ...t,
              current: packet.temperature,
              min: Math.min(t.min || packet.temperature, packet.temperature),
              max: Math.max(t.max || packet.temperature, packet.temperature),
            },
            humidity: {
              ...h,
              current: packet.humidity,
              min: Math.min(h.min || packet.humidity, packet.humidity),
              max: Math.max(h.max || packet.humidity, packet.humidity),
            },
            energy_consumption: {
              ...e,
              current: packet.energy_consumption,
              min: Math.min(e.min || packet.energy_consumption, packet.energy_consumption),
              max: Math.max(e.max || packet.energy_consumption, packet.energy_consumption),
            },
            air_quality: {
              ...a,
              current: packet.air_quality,
              min: Math.min(a.min || packet.air_quality, packet.air_quality),
              max: Math.max(a.max || packet.air_quality, packet.air_quality),
            },
          };
        });
      }
    });

    return () => unsub();
  }, [selectedDeviceId, subscribeTelemetry]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const targetDev = selectedDeviceId === 'all' ? (devices[0]?.id || 'TEMP-001') : selectedDeviceId;
      await api.ingestTelemetry({
        device_id: targetDev,
        temperature: manualTemp,
        humidity: manualHum,
        energy_consumption: manualEnergy,
        air_quality: manualAqi,
        is_abnormal: manualAbnormal,
      });
      setShowManualForm(false);
    } catch (err) {
      console.error('Failed to post manual telemetry reading:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatChartTime = (timeStr: string) => {
    try {
      const d = new Date(timeStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return timeStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Header & Selector Controls */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            Visual Telemetry Monitoring Studio
          </h2>
          <p className="text-xs text-slate-400">
            Real-time multi-dimensional sensor telemetry visualization with sub-second WebSocket synchronization
          </p>
        </div>

        {/* Global Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Device Selector */}
          <select
            value={selectedDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">🌐 All Devices (Aggregated Fleet)</option>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.id} - {d.name}
              </option>
            ))}
          </select>

          {/* Time Range Filter */}
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="15m">Last 15 Minutes</option>
            <option value="1h">Last 1 Hour</option>
            <option value="6h">Last 6 Hours</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
          </select>

          {/* Chart Type Toggle */}
          <div className="flex rounded-xl bg-nexus-secondary p-1 border border-nexus-border">
            <button
              onClick={() => setChartType('area')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-colors ${
                chartType === 'area' ? 'bg-nexus-card text-cyan-400 shadow' : 'text-slate-400 hover:text-white'
              }`}
              title="Area Chart"
            >
              <Layers className="w-4 h-4" />
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-colors ${
                chartType === 'line' ? 'bg-nexus-card text-cyan-400 shadow' : 'text-slate-400 hover:text-white'
              }`}
              title="Line Chart"
            >
              <LineChartIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Manual Telemetry Injection Test */}
          <button
            onClick={() => setShowManualForm(!showManualForm)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            <Send className="w-3.5 h-3.5 text-cyan-400" />
            <span>Manual Packet</span>
          </button>
        </div>
      </div>

      {/* Manual Ingestion Form Drawer/Banner */}
      {showManualForm && (
        <form 
          onSubmit={handleManualSubmit}
          className="bg-nexus-card/90 border border-cyan-500/40 rounded-2xl p-5 shadow-2xl backdrop-blur-xl animate-fadeIn space-y-4"
        >
          <div className="flex items-center justify-between border-b border-nexus-border pb-2">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">Manual Telemetry Ingestion (API Simulation)</h3>
            </div>
            <span className="text-xs text-slate-400">Target: {selectedDeviceId === 'all' ? (devices[0]?.id || 'TEMP-001') : selectedDeviceId}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Temperature (°C)</label>
              <input
                type="number"
                step="0.1"
                value={manualTemp}
                onChange={(e) => setManualTemp(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 bg-nexus-secondary border border-nexus-border rounded-lg text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Humidity (%)</label>
              <input
                type="number"
                step="0.1"
                value={manualHum}
                onChange={(e) => setManualHum(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 bg-nexus-secondary border border-nexus-border rounded-lg text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Energy (kWh)</label>
              <input
                type="number"
                step="0.1"
                value={manualEnergy}
                onChange={(e) => setManualEnergy(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 bg-nexus-secondary border border-nexus-border rounded-lg text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Air Quality (AQI)</label>
              <input
                type="number"
                step="0.1"
                value={manualAqi}
                onChange={(e) => setManualAqi(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 bg-nexus-secondary border border-nexus-border rounded-lg text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-xs text-amber-300 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={manualAbnormal}
                onChange={(e) => setManualAbnormal(e.target.checked)}
                className="rounded border-slate-700 text-amber-500 focus:ring-0"
              />
              <span>Tag as Abnormal Reading</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowManualForm(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md glow-cyan"
              >
                {isSubmitting ? 'Posting...' : 'Emit Packet'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 4 Stat Badges (Temperature, Humidity, Energy, Air Quality) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Temperature Stat */}
        <div 
          onClick={() => setSelectedMetric(selectedMetric === 'temperature' ? 'all' : 'temperature')}
          className={`cursor-pointer bg-nexus-card border rounded-2xl p-4 transition-all ${
            selectedMetric === 'temperature' 
              ? 'border-red-500/60 ring-1 ring-red-500/30' 
              : 'border-nexus-border hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Temperature
                </span>
                <span className="text-xl font-extrabold text-red-400">
                  {stats.temperature?.current?.toFixed(1) ?? '--'} °C
                </span>
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 text-[11px] bg-nexus-secondary/60 p-2 rounded-xl text-center border border-nexus-border/40">
            <div>
              <span className="text-slate-500 block text-[10px]">MIN</span>
              <span className="font-semibold text-slate-300">{stats.temperature?.min?.toFixed(1) ?? '--'}°</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">AVG</span>
              <span className="font-semibold text-slate-300">{stats.temperature?.avg?.toFixed(1) ?? '--'}°</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">MAX</span>
              <span className="font-semibold text-slate-300">{stats.temperature?.max?.toFixed(1) ?? '--'}°</span>
            </div>
          </div>
        </div>

        {/* Humidity Stat */}
        <div 
          onClick={() => setSelectedMetric(selectedMetric === 'humidity' ? 'all' : 'humidity')}
          className={`cursor-pointer bg-nexus-card border rounded-2xl p-4 transition-all ${
            selectedMetric === 'humidity' 
              ? 'border-blue-500/60 ring-1 ring-blue-500/30' 
              : 'border-nexus-border hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <Droplets className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Humidity
                </span>
                <span className="text-xl font-extrabold text-blue-400">
                  {stats.humidity?.current?.toFixed(1) ?? '--'} %
                </span>
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 text-[11px] bg-nexus-secondary/60 p-2 rounded-xl text-center border border-nexus-border/40">
            <div>
              <span className="text-slate-500 block text-[10px]">MIN</span>
              <span className="font-semibold text-slate-300">{stats.humidity?.min?.toFixed(1) ?? '--'}%</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">AVG</span>
              <span className="font-semibold text-slate-300">{stats.humidity?.avg?.toFixed(1) ?? '--'}%</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">MAX</span>
              <span className="font-semibold text-slate-300">{stats.humidity?.max?.toFixed(1) ?? '--'}%</span>
            </div>
          </div>
        </div>

        {/* Energy Consumption Stat */}
        <div 
          onClick={() => setSelectedMetric(selectedMetric === 'energy_consumption' ? 'all' : 'energy_consumption')}
          className={`cursor-pointer bg-nexus-card border rounded-2xl p-4 transition-all ${
            selectedMetric === 'energy_consumption' 
              ? 'border-amber-500/60 ring-1 ring-amber-500/30' 
              : 'border-nexus-border hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Energy Draw
                </span>
                <span className="text-xl font-extrabold text-amber-400">
                  {stats.energy_consumption?.current?.toFixed(1) ?? '--'} kWh
                </span>
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 text-[11px] bg-nexus-secondary/60 p-2 rounded-xl text-center border border-nexus-border/40">
            <div>
              <span className="text-slate-500 block text-[10px]">MIN</span>
              <span className="font-semibold text-slate-300">{stats.energy_consumption?.min?.toFixed(1) ?? '--'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">AVG</span>
              <span className="font-semibold text-slate-300">{stats.energy_consumption?.avg?.toFixed(1) ?? '--'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">MAX</span>
              <span className="font-semibold text-slate-300">{stats.energy_consumption?.max?.toFixed(1) ?? '--'}</span>
            </div>
          </div>
        </div>

        {/* Air Quality AQI Stat */}
        <div 
          onClick={() => setSelectedMetric(selectedMetric === 'air_quality' ? 'all' : 'air_quality')}
          className={`cursor-pointer bg-nexus-card border rounded-2xl p-4 transition-all ${
            selectedMetric === 'air_quality' 
              ? 'border-cyan-500/60 ring-1 ring-cyan-500/30' 
              : 'border-nexus-border hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Wind className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Air Quality Index
                </span>
                <span className="text-xl font-extrabold text-cyan-400">
                  {stats.air_quality?.current?.toFixed(1) ?? '--'} AQI
                </span>
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 text-[11px] bg-nexus-secondary/60 p-2 rounded-xl text-center border border-nexus-border/40">
            <div>
              <span className="text-slate-500 block text-[10px]">MIN</span>
              <span className="font-semibold text-slate-300">{stats.air_quality?.min?.toFixed(1) ?? '--'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">AVG</span>
              <span className="font-semibold text-slate-300">{stats.air_quality?.avg?.toFixed(1) ?? '--'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">MAX</span>
              <span className="font-semibold text-slate-300">{stats.air_quality?.max?.toFixed(1) ?? '--'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Interactive Recharts Visualization */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <h3 className="font-bold text-sm text-white">
              {selectedDeviceId === 'all' ? 'All Devices Fleet Telemetry' : `Telemetry Stream: ${selectedDeviceId}`}
            </h3>
            <span className="text-xs text-slate-400">
              Showing {readings.length} data points
            </span>
          </div>

          {/* Metric Selector Pills */}
          <div className="flex rounded-xl bg-nexus-secondary p-1 border border-nexus-border text-xs">
            <button
              onClick={() => setSelectedMetric('all')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                selectedMetric === 'all' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              All Metrics
            </button>
            <button
              onClick={() => setSelectedMetric('temperature')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                selectedMetric === 'temperature' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              Temp (°C)
            </button>
            <button
              onClick={() => setSelectedMetric('humidity')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                selectedMetric === 'humidity' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              Humidity (%)
            </button>
            <button
              onClick={() => setSelectedMetric('energy_consumption')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                selectedMetric === 'energy_consumption' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              Energy (kWh)
            </button>
            <button
              onClick={() => setSelectedMetric('air_quality')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                selectedMetric === 'air_quality' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              Air Quality
            </button>
          </div>
        </div>

        {/* Visual Chart Canvas */}
        <div className="h-96 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart data={readings}>
                <defs>
                  <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorHum" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorEnergy" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorAqi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F293D" vertical={false} />
                <XAxis dataKey="timestamp" tickFormatter={formatChartTime} stroke="#64748B" fontSize={11} tickLine={false} />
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
                <Legend />
                {/* Reference line for Critical Temp threshold (40°C) */}
                {(selectedMetric === 'all' || selectedMetric === 'temperature') && (
                  <ReferenceLine y={40} stroke="#EF4444" strokeDasharray="4 4" label={{ value: 'Critical Temp (40°C)', fill: '#EF4444', fontSize: 10 }} />
                )}

                {(selectedMetric === 'all' || selectedMetric === 'temperature') && (
                  <Area type="monotone" name="Temperature (°C)" dataKey="temperature" stroke="#EF4444" strokeWidth={2} fillOpacity={1} fill="url(#colorTemp)" isAnimationActive={false} />
                )}
                {(selectedMetric === 'all' || selectedMetric === 'humidity') && (
                  <Area type="monotone" name="Humidity (%)" dataKey="humidity" stroke="#3B82F6" strokeWidth={2} fillOpacity={1} fill="url(#colorHum)" isAnimationActive={false} />
                )}
                {(selectedMetric === 'all' || selectedMetric === 'energy_consumption') && (
                  <Area type="monotone" name="Energy (kWh)" dataKey="energy_consumption" stroke="#F59E0B" strokeWidth={2} fillOpacity={1} fill="url(#colorEnergy)" isAnimationActive={false} />
                )}
                {(selectedMetric === 'all' || selectedMetric === 'air_quality') && (
                  <Area type="monotone" name="Air Quality (AQI)" dataKey="air_quality" stroke="#06B6D4" strokeWidth={2} fillOpacity={1} fill="url(#colorAqi)" isAnimationActive={false} />
                )}
              </AreaChart>
            ) : (
              <LineChart data={readings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F293D" vertical={false} />
                <XAxis dataKey="timestamp" tickFormatter={formatChartTime} stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#172033',
                    borderColor: '#1F293D',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  labelFormatter={formatChartTime}
                />
                <Legend />
                {(selectedMetric === 'all' || selectedMetric === 'temperature') && (
                  <Line type="monotone" name="Temperature (°C)" dataKey="temperature" stroke="#EF4444" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                )}
                {(selectedMetric === 'all' || selectedMetric === 'humidity') && (
                  <Line type="monotone" name="Humidity (%)" dataKey="humidity" stroke="#3B82F6" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                )}
                {(selectedMetric === 'all' || selectedMetric === 'energy_consumption') && (
                  <Line type="monotone" name="Energy (kWh)" dataKey="energy_consumption" stroke="#F59E0B" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                )}
                {(selectedMetric === 'all' || selectedMetric === 'air_quality') && (
                  <Line type="monotone" name="Air Quality (AQI)" dataKey="air_quality" stroke="#06B6D4" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                )}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Historical Telemetry Stream Table with Abnormal Indicators */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              Recorded Telemetry Log Stream
            </h3>
            <p className="text-xs text-slate-400">
              Granular time-stamped sensor packets persisted in SQLite / PostgreSQL
            </p>
          </div>
          <span className="text-xs text-slate-400">
            Auto-refreshing via WebSockets
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-nexus-border pb-2">
              <tr>
                <th className="py-2.5 font-semibold">Timestamp</th>
                <th className="py-2.5 font-semibold">Device</th>
                <th className="py-2.5 font-semibold">Temperature</th>
                <th className="py-2.5 font-semibold">Humidity</th>
                <th className="py-2.5 font-semibold">Energy Draw</th>
                <th className="py-2.5 font-semibold">Air Quality</th>
                <th className="py-2.5 font-semibold text-right">Condition Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-nexus-border/60">
              {readings.slice(-15).reverse().map((r, idx) => (
                <tr 
                  key={r.id || idx} 
                  className={`hover:bg-nexus-secondary/50 transition-colors ${
                    r.is_abnormal ? 'bg-red-950/20' : ''
                  }`}
                >
                  <td className="py-2.5 font-mono text-slate-300 whitespace-nowrap">
                    {new Date(r.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-2.5 font-semibold text-white">
                    {r.device_name || r.device_id}
                  </td>
                  <td className="py-2.5">
                    <span className={`font-mono font-semibold ${r.temperature > 40 ? 'text-red-400 font-bold' : 'text-slate-200'}`}>
                      {r.temperature.toFixed(1)} °C
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span className={`font-mono font-semibold ${r.humidity < 30 ? 'text-amber-400 font-bold' : 'text-slate-200'}`}>
                      {r.humidity.toFixed(1)} %
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span className={`font-mono font-semibold ${r.energy_consumption > 80 ? 'text-amber-400 font-bold' : 'text-slate-200'}`}>
                      {r.energy_consumption.toFixed(1)} kWh
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span className={`font-mono font-semibold ${r.air_quality > 150 ? 'text-red-400 font-bold' : 'text-slate-200'}`}>
                      AQI {r.air_quality.toFixed(1)}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    {r.is_abnormal ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse">
                        <AlertTriangle className="w-3 h-3" />
                        Abnormal
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        Normal
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
