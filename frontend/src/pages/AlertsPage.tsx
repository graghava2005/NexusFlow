import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  Check, 
  CheckCheck, 
  Search, 
  Filter, 
  Clock, 
  Cpu, 
  Sliders, 
  X,
  ShieldAlert
} from 'lucide-react';
import { Alert, Device } from '../types';
import { api } from '../services/api';
import { useWebSocket } from '../contexts/WebSocketContext';

export const AlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Selected Alert for Details Modal
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

  const { subscribeAlerts } = useWebSocket();

  const loadAlerts = async () => {
    try {
      const [alertsData, devs] = await Promise.all([
        api.getAlerts({
          severity: severityFilter,
          status: statusFilter,
          device_id: deviceFilter,
          search: search.trim() || undefined,
          limit: 150,
        }),
        api.getDevices(),
      ]);
      setAlerts(alertsData);
      setDevices(devs);
    } catch (err) {
      console.error('Failed to load alerts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [severityFilter, statusFilter, deviceFilter, search]);

  // Real-time WebSocket push alert subscriber
  useEffect(() => {
    const unsub = subscribeAlerts((newAlert) => {
      setAlerts((prev) => [newAlert, ...prev]);
    });
    return () => unsub();
  }, [subscribeAlerts]);

  const handleAcknowledge = async (id: number | string) => {
    try {
      await api.acknowledgeAlert(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'acknowledged' as const } : a)));
      if (selectedAlert?.id === id) setSelectedAlert((prev) => prev ? { ...prev, status: 'acknowledged' as const } : null);
    } catch (err) {
      console.error('Failed to acknowledge alert:', err);
    }
  };

  const handleResolve = async (id: number | string) => {
    try {
      await api.resolveAlert(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'resolved' as const } : a)));
      if (selectedAlert?.id === id) setSelectedAlert((prev) => prev ? { ...prev, status: 'resolved' as const } : null);
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  const handleAcknowledgeAll = async () => {
    try {
      await api.acknowledgeAllAlerts();
      loadAlerts();
    } catch (err) {
      console.error('Failed to acknowledge all alerts:', err);
    }
  };

  const handleResolveAll = async () => {
    try {
      await api.resolveAllAlerts();
      loadAlerts();
    } catch (err) {
      console.error('Failed to resolve all alerts:', err);
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse">
            <AlertCircle className="w-3 h-3" /> Critical
          </span>
        );
      case 'warning':
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/40">
            <AlertTriangle className="w-3 h-3" /> Warning
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/40">
            <Info className="w-3 h-3" /> Info
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-red-500/10 text-red-300 border border-red-500/30">
            Active
          </span>
        );
      case 'acknowledged':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/30">
            Acknowledged
          </span>
        );
      case 'resolved':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
            Resolved
          </span>
        );
      default:
        return null;
    }
  };

  const activeCount = alerts.filter(a => a.status === 'active').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Bell className="w-5 h-5 text-cyan-400" />
            Centralized Alert & Incident Center
          </h2>
          <p className="text-xs text-slate-400">
            Real-time incident response, threshold breach notifications, and operator acknowledgments
          </p>
        </div>

        {/* Global Batch Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleAcknowledgeAll}
            disabled={activeCount === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 transition-colors"
          >
            <Check className="w-3.5 h-3.5 text-amber-400" />
            <span>Acknowledge All</span>
          </button>

          <button
            onClick={handleResolveAll}
            disabled={alerts.filter(a => a.status !== 'resolved').length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-950/60 hover:bg-emerald-900/60 disabled:opacity-50 text-emerald-300 border border-emerald-700/50 transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Resolve All Incidents</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by message, device ID, parameter..."
            className="w-full pl-10 pr-4 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Severity */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>

          {/* Status */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="acknowledged">Acknowledged Only</option>
            <option value="resolved">Resolved Only</option>
          </select>

          {/* Device */}
          <select
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className="px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Devices</option>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.id} - {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] uppercase tracking-wider text-slate-400 bg-nexus-secondary/80 border-b border-nexus-border">
              <tr>
                <th className="py-3 px-4 font-semibold">Severity</th>
                <th className="py-3 px-4 font-semibold">Incident Details</th>
                <th className="py-3 px-4 font-semibold">Target Node</th>
                <th className="py-3 px-4 font-semibold">Observed vs Threshold</th>
                <th className="py-3 px-4 font-semibold">Timestamp</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-nexus-border/60">
              {alerts.length > 0 ? (
                alerts.map((alert) => (
                  <tr
                    key={alert.id}
                    className={`hover:bg-nexus-secondary/40 transition-colors ${
                      alert.status === 'active' && alert.severity === 'critical'
                        ? 'bg-red-950/15'
                        : ''
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      {getSeverityBadge(alert.severity)}
                    </td>
                    <td className="py-3.5 px-4 max-w-sm">
                      <div 
                        onClick={() => setSelectedAlert(alert)}
                        className="font-semibold text-slate-100 hover:text-cyan-400 cursor-pointer"
                      >
                        {alert.message}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Rule: {alert.rule_name || 'Custom System Rule'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-300">
                      <span className="font-mono text-cyan-400 bg-cyan-950/50 px-1.5 py-0.5 rounded border border-cyan-800/40 text-[11px]">
                        {alert.device_id}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className="text-red-400 font-bold">{alert.observed_value}</span>
                      <span className="text-slate-500 mx-1">/</span>
                      <span className="text-slate-400">{alert.threshold_value}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                      {new Date(alert.created_at).toLocaleTimeString()}
                    </td>
                    <td className="py-3.5 px-4">
                      {getStatusBadge(alert.status)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {alert.status === 'active' && (
                          <button
                            onClick={() => handleAcknowledge(alert.id)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition-colors"
                          >
                            Acknowledge
                          </button>
                        )}
                        {alert.status !== 'resolved' && (
                          <button
                            onClick={() => handleResolve(alert.id)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-colors"
                          >
                            Resolve
                          </button>
                        )}
                        {alert.status === 'resolved' && (
                          <span className="text-[11px] text-slate-400 font-medium">Completed</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <ShieldAlert className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="font-semibold text-slate-300">No alerts matching filter criteria</p>
                    <p className="text-xs text-slate-500 mt-1">All telemetry parameters remain within normal operating thresholds.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alert Details Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-nexus-card border border-nexus-border rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-nexus-border">
              <div className="flex items-center gap-2">
                {getSeverityBadge(selectedAlert.severity)}
                <span className="text-xs font-mono text-slate-400">Incident #{selectedAlert.id}</span>
              </div>
              <button onClick={() => setSelectedAlert(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <h3 className="font-bold text-sm text-white">{selectedAlert.message}</h3>
                <p className="text-xs text-slate-400 mt-1">Rule: {selectedAlert.rule_name || 'System Baseline'}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-nexus-secondary/70 p-3.5 rounded-xl border border-nexus-border">
                <div>
                  <span className="text-slate-500 block">Device Node:</span>
                  <span className="font-mono text-cyan-400 font-bold">{selectedAlert.device_id}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Parameter:</span>
                  <span className="text-slate-200 capitalize font-medium">{selectedAlert.parameter.replace('_', ' ')}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Observed Value:</span>
                  <span className="text-red-400 font-bold font-mono text-sm">{selectedAlert.observed_value}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Configured Threshold:</span>
                  <span className="text-slate-200 font-bold font-mono text-sm">{selectedAlert.threshold_value}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Current Status:</span>
                  <span className="text-slate-200 font-medium capitalize">{selectedAlert.status}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Triggered At:</span>
                  <span className="text-slate-400 font-mono">{new Date(selectedAlert.created_at).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-6 pt-3 border-t border-nexus-border">
              {selectedAlert.status === 'active' && (
                <button
                  onClick={() => handleAcknowledge(selectedAlert.id)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white"
                >
                  Acknowledge Incident
                </button>
              )}
              {selectedAlert.status !== 'resolved' && (
                <button
                  onClick={() => handleResolve(selectedAlert.id)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  Resolve Incident
                </button>
              )}
              <button
                onClick={() => setSelectedAlert(null)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
