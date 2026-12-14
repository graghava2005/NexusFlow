import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Power, 
  MapPin, 
  Activity, 
  Clock, 
  Check, 
  X,
  AlertCircle
} from 'lucide-react';
import { Device, DeviceType, DeviceStatus, TelemetryReading } from '../types';
import { api } from '../services/api';

export const DevicesPage: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [filteredDevices, setFilteredDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals & Drawers
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [selectedDeviceDetails, setSelectedDeviceDetails] = useState<Device | null>(null);
  const [deviceLatestTelemetry, setDeviceLatestTelemetry] = useState<TelemetryReading | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  // Form states
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<DeviceType>('temperature');
  const [formLocation, setFormLocation] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const loadDevices = async () => {
    try {
      const data = await api.getDevices();
      setDevices(data);
    } catch (err) {
      console.error('Failed to load devices:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
  }, []);

  useEffect(() => {
    let result = devices;
    if (typeFilter !== 'all') {
      result = result.filter(d => d.type === typeFilter);
    }
    if (statusFilter !== 'all') {
      result = result.filter(d => d.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(d => 
        d.name.toLowerCase().includes(q) || 
        d.id.toLowerCase().includes(q) || 
        d.location.toLowerCase().includes(q)
      );
    }
    setFilteredDevices(result);
  }, [devices, typeFilter, statusFilter, search]);

  const handleOpenAdd = () => {
    setFormId('');
    setFormName('');
    setFormType('temperature');
    setFormLocation('Zone A');
    setFormDescription('');
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (dev: Device) => {
    setEditingDevice(dev);
    setFormName(dev.name);
    setFormType(dev.type);
    setFormLocation(dev.location);
    setFormDescription(dev.description);
    setFormError(null);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.createDevice({
        id: formId,
        name: formName,
        type: formType,
        location: formLocation,
        description: formDescription
      });
      setIsAddModalOpen(false);
      loadDevices();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create device');
    }
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDevice) return;
    setFormError(null);
    try {
      await api.updateDevice(editingDevice.id, {
        name: formName,
        type: formType,
        location: formLocation,
        description: formDescription
      });
      setEditingDevice(null);
      loadDevices();
    } catch (err: any) {
      setFormError(err.message || 'Failed to update device');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteDevice(id);
      setIsDeleting(null);
      if (selectedDeviceDetails?.id === id) {
        setSelectedDeviceDetails(null);
      }
      loadDevices();
    } catch (err) {
      console.error('Failed to delete device:', err);
    }
  };

  const handleToggleStatus = async (id: string) => {
    try {
      await api.toggleDeviceStatus(id);
      loadDevices();
    } catch (err) {
      console.error('Failed to toggle device status:', err);
    }
  };

  const handleViewDetails = async (dev: Device) => {
    setSelectedDeviceDetails(dev);
    try {
      const latest = await api.getLatestTelemetry(dev.id);
      setDeviceLatestTelemetry(Array.isArray(latest) ? (latest[0] || null) : latest);
    } catch (err) {
      setDeviceLatestTelemetry(null);
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'temperature': return 'bg-red-500/10 text-red-400 border-red-500/30';
      case 'humidity': return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'energy': return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'air_quality': return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30';
      default: return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Cpu className="w-5 h-5 text-cyan-400" />
            IoT Device Management
          </h2>
          <p className="text-xs text-slate-400">
            Provision, inspect, configure, and monitor edge devices and sensor nodes
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg glow-cyan transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Provision New Device</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, name, or facility location..."
            className="w-full pl-10 pr-4 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Sensor Types</option>
            <option value="temperature">Temperature Sensor</option>
            <option value="humidity">Humidity Sensor</option>
            <option value="energy">Energy Meter</option>
            <option value="air_quality">Air Quality Sensor</option>
            <option value="industrial">Industrial Multi-Sensor</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Statuses</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
          </select>
        </div>
      </div>

      {/* Devices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDevices.map((device) => {
          const isOnline = device.status === 'online';
          return (
            <div
              key={device.id}
              className="bg-nexus-card border border-nexus-border rounded-2xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Card Top: ID, Status Pill, Type */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950/40 border border-cyan-800/40 px-2 py-0.5 rounded-lg">
                    {device.id}
                  </span>

                  <div className="flex items-center gap-2">
                    <span
                      className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                        isOnline
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : 'bg-red-500/10 text-red-400 border-red-500/30'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
                      {device.status}
                    </span>

                    <button
                      onClick={() => handleToggleStatus(device.id)}
                      title={`Toggle ${isOnline ? 'Offline' : 'Online'}`}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        isOnline 
                          ? 'bg-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/40' 
                          : 'bg-emerald-950/40 text-emerald-400 border-emerald-800/50 hover:bg-emerald-900/40'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Device Name & Description */}
                <h3 className="font-bold text-sm text-white mb-1">{device.name}</h3>
                <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                  {device.description || 'No description provided.'}
                </p>

                {/* Meta details */}
                <div className="space-y-1.5 text-xs text-slate-400 bg-nexus-secondary/60 p-3 rounded-xl border border-nexus-border/60">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-slate-500">
                      <MapPin className="w-3.5 h-3.5" /> Location
                    </span>
                    <span className="font-medium text-slate-300">{device.location}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Sensor Class</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${getTypeBadgeColor(device.type)}`}>
                      {device.type}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-slate-500">
                      <Clock className="w-3.5 h-3.5" /> Last Heartbeat
                    </span>
                    <span className="font-mono text-slate-300 text-[11px]">
                      {device.last_seen ? new Date(device.last_seen).toLocaleTimeString() : 'Never'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="mt-4 pt-3 border-t border-nexus-border flex items-center justify-between">
                <button
                  onClick={() => handleViewDetails(device)}
                  className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Inspect Telemetry</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(device)}
                    title="Edit Device"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setIsDeleting(device.id)}
                    title="Delete Device"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredDevices.length === 0 && (
          <div className="col-span-full py-12 text-center bg-nexus-card border border-nexus-border rounded-2xl">
            <Cpu className="w-10 h-10 text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-300">No IoT devices found</p>
            <p className="text-xs text-slate-500 mt-1">Try adjusting your search criteria or register a new device.</p>
          </div>
        )}
      </div>

      {/* Add Device Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-nexus-card border border-nexus-border rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 border-b border-nexus-border pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-400" />
                Provision IoT Node
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Unique Device ID (e.g. SENS-007)
                </label>
                <input
                  type="text"
                  required
                  value={formId}
                  onChange={(e) => setFormId(e.target.value.toUpperCase())}
                  placeholder="e.g. TEMP-006"
                  className="w-full px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 uppercase font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Device Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Assembly Line Chiller Monitor"
                  className="w-full px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Sensor Type
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as DeviceType)}
                  className="w-full px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  <option value="temperature">Temperature Sensor</option>
                  <option value="humidity">Humidity Sensor</option>
                  <option value="energy">Energy Meter</option>
                  <option value="air_quality">Air Quality Sensor</option>
                  <option value="industrial">Industrial Multi-Sensor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Location / Zone
                </label>
                <input
                  type="text"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  placeholder="e.g. Facility Block B"
                  className="w-full px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Technical notes, calibration specifications..."
                  rows={2}
                  className="w-full px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md glow-cyan"
                >
                  Save Device
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Device Modal */}
      {editingDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-nexus-card border border-nexus-border rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 border-b border-nexus-border pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-cyan-400" />
                Update Device: {editingDevice.id}
              </h3>
              <button onClick={() => setEditingDevice(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleUpdateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Device Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Sensor Type
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as DeviceType)}
                  className="w-full px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  <option value="temperature">Temperature Sensor</option>
                  <option value="humidity">Humidity Sensor</option>
                  <option value="energy">Energy Meter</option>
                  <option value="air_quality">Air Quality Sensor</option>
                  <option value="industrial">Industrial Multi-Sensor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Location / Zone
                </label>
                <input
                  type="text"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  className="w-full px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingDevice(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md"
                >
                  Update Configuration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-nexus-card border border-red-500/40 rounded-2xl max-w-sm w-full p-5 shadow-2xl">
            <div className="flex items-center gap-3 text-red-400 mb-3">
              <AlertCircle className="w-6 h-6" />
              <h3 className="font-bold text-base text-white">Decommission Device?</h3>
            </div>
            <p className="text-xs text-slate-300 mb-4">
              Are you sure you want to remove device <span className="font-mono font-bold text-cyan-400">{isDeleting}</span>? 
              This will cascade delete associated telemetry and rule bindings.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setIsDeleting(null)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(isDeleting)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white shadow-md glow-critical"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Device Inspector Drawer */}
      {selectedDeviceDetails && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-nexus-card/95 border-l border-nexus-border p-6 shadow-2xl backdrop-blur-2xl flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-nexus-border">
              <div>
                <span className="font-mono text-xs text-cyan-400 font-bold bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/50">
                  {selectedDeviceDetails.id}
                </span>
                <h3 className="font-bold text-lg text-white mt-1">{selectedDeviceDetails.name}</h3>
              </div>
              <button 
                onClick={() => setSelectedDeviceDetails(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Reading Metrics */}
            <div className="mt-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Latest Telemetry Packet
              </h4>

              {deviceLatestTelemetry ? (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-nexus-secondary border border-nexus-border">
                    <span className="text-[11px] text-slate-400">Temperature</span>
                    <p className="text-xl font-bold text-red-400 mt-1">
                      {deviceLatestTelemetry.temperature}°C
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-nexus-secondary border border-nexus-border">
                    <span className="text-[11px] text-slate-400">Humidity</span>
                    <p className="text-xl font-bold text-blue-400 mt-1">
                      {deviceLatestTelemetry.humidity}%
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-nexus-secondary border border-nexus-border">
                    <span className="text-[11px] text-slate-400">Energy Consumption</span>
                    <p className="text-xl font-bold text-amber-400 mt-1">
                      {deviceLatestTelemetry.energy_consumption} kWh
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-nexus-secondary border border-nexus-border">
                    <span className="text-[11px] text-slate-400">Air Quality</span>
                    <p className="text-xl font-bold text-cyan-400 mt-1">
                      AQI {deviceLatestTelemetry.air_quality}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-nexus-secondary text-center text-xs text-slate-400">
                  No telemetry recorded yet for this device.
                </div>
              )}
            </div>

            {/* Spec breakdown */}
            <div className="mt-6 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Hardware Specifications
              </h4>
              <div className="text-xs space-y-2 bg-nexus-secondary/70 p-4 rounded-xl border border-nexus-border">
                <div className="flex justify-between">
                  <span className="text-slate-500">Location:</span>
                  <span className="text-slate-200 font-medium">{selectedDeviceDetails.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Device Type:</span>
                  <span className="text-slate-200 font-medium capitalize">{selectedDeviceDetails.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Connection State:</span>
                  <span className="text-emerald-400 font-medium capitalize">{selectedDeviceDetails.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Created Date:</span>
                  <span className="text-slate-200 font-medium">
                    {new Date(selectedDeviceDetails.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => setSelectedDeviceDetails(null)}
            className="w-full mt-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
          >
            Close Inspector
          </button>
        </div>
      )}
    </div>
  );
};
