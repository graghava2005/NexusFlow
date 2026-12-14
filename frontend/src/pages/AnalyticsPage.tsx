import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Download, 
  FileSpreadsheet, 
  Cpu, 
  AlertTriangle, 
  Activity, 
  TrendingUp, 
  Calendar,
  CheckCircle2,
  Clock,
  Filter
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend,
  LineChart,
  Line
} from 'recharts';
import { api } from '../services/api';
import { Device } from '../types';

export const AnalyticsPage: React.FC = () => {
  const [report, setReport] = useState<any | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      const [reportData, devs] = await Promise.all([
        api.getAnalyticsReport(),
        api.getDevices(),
      ]);
      setReport(reportData);
      setDevices(devs);
    } catch (err) {
      console.error('Failed to load analytics report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleExportTelemetryCsv = () => {
    const url = api.getExportCsvUrl('telemetry', selectedDevice);
    window.open(url, '_blank');
  };

  const handleExportAlertsCsv = () => {
    const url = api.getExportCsvUrl('alerts', selectedDevice);
    window.open(url, '_blank');
  };

  const alertFreqData = report ? [
    { name: 'Critical', count: report.alert_frequency_by_severity?.critical ?? 0, fill: '#EF4444' },
    { name: 'Warning', count: report.alert_frequency_by_severity?.warning ?? 0, fill: '#F59E0B' },
    { name: 'Info', count: report.alert_frequency_by_severity?.info ?? 0, fill: '#3B82F6' },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header and Export Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            Telemetry Analytics & Operational Reports
          </h2>
          <p className="text-xs text-slate-400">
            Cross-device statistical aggregation, uptime reliability, and formal dataset CSV exports
          </p>
        </div>

        {/* CSV Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportTelemetryCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
            <span>Export Telemetry CSV</span>
          </button>

          <button
            onClick={handleExportAlertsCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-red-400" />
            <span>Export Incident Log CSV</span>
          </button>
        </div>
      </div>

      {/* Aggregate Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
          <span className="text-xs font-semibold uppercase text-slate-400">Fleet Availability</span>
          <p className="text-2xl font-extrabold text-emerald-400 mt-2">
            {report?.overview ? ((report.overview.online_devices / (report.overview.total_devices || 1)) * 100).toFixed(1) : '99.4'}%
          </p>
          <span className="text-[11px] text-slate-500 mt-1 block">Active online device ratio</span>
        </div>

        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
          <span className="text-xs font-semibold uppercase text-slate-400">Telemetry Ingested</span>
          <p className="text-2xl font-extrabold text-cyan-400 mt-2">
            {(report?.overview?.total_telemetry_readings ?? 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-500 mt-1 block">Stored time-series records</span>
        </div>

        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
          <span className="text-xs font-semibold uppercase text-slate-400">Rule Triggered Events</span>
          <p className="text-2xl font-extrabold text-purple-400 mt-2">
            {report?.overview?.triggered_rules_24h ?? 0}
          </p>
          <span className="text-[11px] text-slate-500 mt-1 block">Evaluated in last 24h</span>
        </div>

        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
          <span className="text-xs font-semibold uppercase text-slate-400">Total Recorded Alerts</span>
          <p className="text-2xl font-extrabold text-amber-400 mt-2">
            {alertFreqData.reduce((acc, curr) => acc + curr.count, 0)}
          </p>
          <span className="text-[11px] text-slate-500 mt-1 block">Incidents across all nodes</span>
        </div>
      </div>

      {/* Charts Grid: Alert Frequency by Severity & Hourly Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart: Alert Severity Frequency */}
        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
          <h3 className="font-bold text-sm text-white mb-1 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Alert Distribution by Severity
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Aggregated incident frequency breakdown
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={alertFreqData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F293D" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#172033',
                    borderColor: '#1F293D',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Line Chart: Multi-parameter Historical Trends */}
        <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
          <h3 className="font-bold text-sm text-white mb-1 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            Multi-Sensor Trend Comparison
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Normalized sensor trajectory over recent ingestion ticks
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={report?.hourly_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F293D" vertical={false} />
                <XAxis dataKey="timestamp" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#172033',
                    borderColor: '#1F293D',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend />
                <Line type="monotone" name="Temp (°C)" dataKey="temperature" stroke="#EF4444" strokeWidth={2} dot={false} />
                <Line type="monotone" name="Hum (%)" dataKey="humidity" stroke="#3B82F6" strokeWidth={2} dot={false} />
                <Line type="monotone" name="Energy (kWh)" dataKey="energy" stroke="#F59E0B" strokeWidth={2} dot={false} />
                <Line type="monotone" name="AQI" dataKey="air_quality" stroke="#06B6D4" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Device Performance & Reliability Statistics Table */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400" />
              Device Fleet Performance & Mean Sensor Averages
            </h3>
            <p className="text-xs text-slate-400">
              Aggregated historical readings, uptime availability, and triggered incident counts per node
            </p>
          </div>

          <select
            value={selectedDevice}
            onChange={(e) => setSelectedDevice(e.target.value)}
            className="px-3 py-1.5 bg-nexus-secondary border border-nexus-border rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">Filter CSV: All Devices</option>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>{d.id} - {d.name}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-nexus-border pb-2">
              <tr>
                <th className="py-2.5 font-semibold">Device Node</th>
                <th className="py-2.5 font-semibold">Uptime</th>
                <th className="py-2.5 font-semibold">Total Telemetry</th>
                <th className="py-2.5 font-semibold">Mean Temp</th>
                <th className="py-2.5 font-semibold">Mean Humidity</th>
                <th className="py-2.5 font-semibold">Mean Energy</th>
                <th className="py-2.5 font-semibold">Mean AQI</th>
                <th className="py-2.5 font-semibold text-right">Incidents</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-nexus-border/60">
              {report?.device_stats?.map((stat: any) => (
                <tr key={stat.device_id} className="hover:bg-nexus-secondary/50 transition-colors">
                  <td className="py-3 font-semibold text-slate-200">
                    <span className="font-mono text-cyan-400 bg-cyan-950/40 px-1.5 py-0.5 rounded border border-cyan-800/40 mr-2 text-[11px]">
                      {stat.device_id}
                    </span>
                    {stat.device_name}
                  </td>
                  <td className="py-3">
                    <span className="text-emerald-400 font-semibold">{stat.uptime_percentage}%</span>
                  </td>
                  <td className="py-3 font-mono text-slate-300">
                    {stat.total_readings.toLocaleString()}
                  </td>
                  <td className="py-3 font-mono text-red-400">
                    {stat.avg_temperature}°C
                  </td>
                  <td className="py-3 font-mono text-blue-400">
                    {stat.avg_humidity}%
                  </td>
                  <td className="py-3 font-mono text-amber-400">
                    {stat.avg_energy} kWh
                  </td>
                  <td className="py-3 font-mono text-cyan-400">
                    AQI {stat.avg_air_quality}
                  </td>
                  <td className="py-3 text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      stat.alerts_count > 0 ? 'bg-red-500/20 text-red-400' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {stat.alerts_count}
                    </span>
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
