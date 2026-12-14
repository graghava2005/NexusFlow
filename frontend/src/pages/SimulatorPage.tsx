import React, { useState, useEffect } from 'react';
import { 
  PlayCircle, 
  PauseCircle, 
  Play, 
  Pause, 
  Zap, 
  Flame, 
  Droplets, 
  Wind, 
  Clock, 
  Cpu, 
  Activity, 
  Sliders, 
  CheckCircle2, 
  AlertTriangle,
  Info
} from 'lucide-react';
import { api } from '../services/api';
import { SimulatorStatus } from '../types';
import { useWebSocket } from '../contexts/WebSocketContext';

export const SimulatorPage: React.FC = () => {
  const [status, setStatus] = useState<SimulatorStatus | null>(null);
  const [intervalSec, setIntervalSec] = useState<number>(3.0);
  const [isUpdating, setIsUpdating] = useState(false);
  const [lastInjected, setLastInjected] = useState<string | null>(null);

  const { latestReadings } = useWebSocket();

  const loadStatus = async () => {
    try {
      const s = await api.getSimulatorStatus();
      setStatus(s);
      setIntervalSec(s.interval_seconds);
    } catch (err) {
      console.error('Failed to get simulator status:', err);
    }
  };

  useEffect(() => {
    loadStatus();
    const timer = setInterval(loadStatus, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleToggle = async () => {
    if (!status) return;
    setIsUpdating(true);
    try {
      if (status.is_running) {
        await api.stopSimulator();
      } else {
        await api.startSimulator();
      }
      await loadStatus();
    } catch (err) {
      console.error('Failed to toggle simulator:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpdateInterval = async (val: number) => {
    setIntervalSec(val);
    try {
      await api.setSimulatorInterval(val);
      await loadStatus();
    } catch (err) {
      console.error('Failed to set interval:', err);
    }
  };

  const handleInjectAnomaly = async (scenario: string, name: string) => {
    setLastInjected(name);
    try {
      await api.injectAnomaly(scenario);
      await loadStatus();
    } catch (err) {
      console.error('Failed to inject anomaly:', err);
    } finally {
      setTimeout(() => setLastInjected(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Simulator Status Banner */}
      <div className="bg-gradient-to-r from-nexus-card via-nexus-card to-nexus-secondary border border-nexus-border rounded-2xl p-6 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Autonomous Physics Simulation Engine
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  status?.is_running
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {status?.is_running ? 'Simulation Active' : 'Simulation Paused'}
              </span>
            </div>

            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              Virtual IoT Hardware & Sensor Generator
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              Generates independent continuous sensor readings with natural Brownian noise drift,
              periodically persists to the database, evaluates against active rules, and broadcasts via WebSockets.
            </p>
          </div>

          {/* Big Start / Stop Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleToggle}
              disabled={isUpdating}
              className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-sm font-bold shadow-xl transition-all ${
                status?.is_running
                  ? 'bg-amber-600 hover:bg-amber-500 text-white glow-warning'
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white glow-cyan'
              }`}
            >
              {status?.is_running ? (
                <>
                  <Pause className="w-5 h-5 fill-white" />
                  <span>Pause Engine</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-white" />
                  <span>Start Engine</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Status Metrics Strip */}
        <div className="mt-6 pt-4 border-t border-nexus-border/60 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Tick Frequency</span>
            <span className="text-lg font-bold text-white font-mono">{status?.interval_seconds ?? 3.0}s</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Packets Synthesized</span>
            <span className="text-lg font-bold text-cyan-400 font-mono">
              {(status?.total_generated ?? 0).toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Active Virtual Nodes</span>
            <span className="text-lg font-bold text-emerald-400 font-mono">5 Devices</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Evaluation Pipeline</span>
            <span className="text-lg font-bold text-purple-400 font-mono">Real-time Rule Sync</span>
          </div>
        </div>
      </div>

      {/* Interval Selector */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            Configurable Generation Interval
          </h3>
          <p className="text-xs text-slate-400">
            Control the frequency at which virtual sensor packets are generated and published
          </p>
        </div>

        <div className="flex rounded-xl bg-nexus-secondary p-1 border border-nexus-border text-xs">
          {[1.0, 2.0, 3.0, 5.0, 10.0].map((sec) => (
            <button
              key={sec}
              onClick={() => handleUpdateInterval(sec)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                intervalSec === sec
                  ? 'bg-cyan-600 text-white shadow-md glow-cyan'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {sec}s
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Anomaly Injection Test Lab */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl p-6">
        <div className="mb-4">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-base text-white">Deliberate Anomaly Injection Lab</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Demonstrate real-world abnormal hardware conditions. Clicking a scenario immediately injects an abnormal reading into the pipeline, triggering corresponding rules and alerts automatically.
          </p>
        </div>

        {lastInjected && (
          <div className="mb-4 p-3 rounded-xl bg-cyan-950/60 border border-cyan-500/50 text-cyan-300 text-xs flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-cyan-400" />
            <span>Successfully scheduled scenario: <strong>{lastInjected}</strong> for next execution tick!</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Heat Spike */}
          <div className="p-4 rounded-xl bg-nexus-secondary/80 border border-red-500/30 flex flex-col justify-between hover:border-red-500/60 transition-all">
            <div>
              <div className="w-9 h-9 rounded-lg bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 mb-2">
                <Flame className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-xs text-white">Thermal Safety Breach</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Injects <strong className="text-red-400">45.8°C</strong> on <span className="font-mono text-cyan-400">TEMP-001</span>.
              </p>
              <div className="mt-2 text-[10px] text-slate-500">
                Expectation: Triggers Critical Temperature Alert (&gt; 40°C rule).
              </div>
            </div>

            <button
              onClick={() => handleInjectAnomaly('heat_spike', 'Thermal Safety Breach (45.8°C)')}
              className="mt-4 w-full py-2 rounded-lg text-xs font-bold bg-red-600/30 hover:bg-red-600/50 text-red-200 border border-red-500/50 transition-colors"
            >
              🔥 Trigger Heat Spike
            </button>
          </div>

          {/* Humidity Drop */}
          <div className="p-4 rounded-xl bg-nexus-secondary/80 border border-blue-500/30 flex flex-col justify-between hover:border-blue-500/60 transition-all">
            <div>
              <div className="w-9 h-9 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-2">
                <Droplets className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-xs text-white">Cleanroom Desiccation</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Drops humidity to <strong className="text-amber-400">18.2%</strong> on <span className="font-mono text-cyan-400">HUM-002</span>.
              </p>
              <div className="mt-2 text-[10px] text-slate-500">
                Expectation: Triggers Warning Dehydration Alert (&lt; 30% rule).
              </div>
            </div>

            <button
              onClick={() => handleInjectAnomaly('humidity_drop', 'Cleanroom Desiccation (18.2%)')}
              className="mt-4 w-full py-2 rounded-lg text-xs font-bold bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-500/50 transition-colors"
            >
              💧 Trigger Low Humidity
            </button>
          </div>

          {/* Energy Surge */}
          <div className="p-4 rounded-xl bg-nexus-secondary/80 border border-amber-500/30 flex flex-col justify-between hover:border-amber-500/60 transition-all">
            <div>
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-2">
                <Zap className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-xs text-white">Substation Power Surge</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Spikes power to <strong className="text-amber-400">96.4 kWh</strong> on <span className="font-mono text-cyan-400">ENG-003</span>.
              </p>
              <div className="mt-2 text-[10px] text-slate-500">
                Expectation: Triggers Peak Energy Alert (&gt; 80 kWh rule).
              </div>
            </div>

            <button
              onClick={() => handleInjectAnomaly('energy_surge', 'Substation Power Surge (96.4 kWh)')}
              className="mt-4 w-full py-2 rounded-lg text-xs font-bold bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/50 transition-colors"
            >
              ⚡ Trigger Power Surge
            </button>
          </div>

          {/* Toxic Air Quality */}
          <div className="p-4 rounded-xl bg-nexus-secondary/80 border border-purple-500/30 flex flex-col justify-between hover:border-purple-500/60 transition-all">
            <div>
              <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-2">
                <Wind className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-xs text-white">Hazardous Air Incident</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Breaches AQI to <strong className="text-purple-400">218 AQI</strong> on <span className="font-mono text-cyan-400">AQI-004</span>.
              </p>
              <div className="mt-2 text-[10px] text-slate-500">
                Expectation: Triggers Critical Air Quality Alert (&gt; 150 AQI rule).
              </div>
            </div>

            <button
              onClick={() => handleInjectAnomaly('toxic_air', 'Hazardous Air Incident (218 AQI)')}
              className="mt-4 w-full py-2 rounded-lg text-xs font-bold bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/50 transition-colors"
            >
              ☣️ Trigger Toxic AQI
            </button>
          </div>
        </div>
      </div>

      {/* Virtual Device Fleet Status */}
      <div className="bg-nexus-card border border-nexus-border rounded-2xl p-5">
        <h3 className="font-bold text-sm text-white mb-1 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-emerald-400" />
          Active Virtual Node Instances
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Independent sensor threads currently emitting telemetry
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { id: 'TEMP-001', name: 'Cleanroom Temp Sensor', type: 'temperature', baseline: '24°C - 32°C' },
            { id: 'HUM-002', name: 'Warehouse Humidity Monitor', type: 'humidity', baseline: '40% - 65%' },
            { id: 'ENG-003', name: 'Smart Substation Energy Meter', type: 'energy', baseline: '45 - 75 kWh' },
            { id: 'AQI-004', name: 'Factory Air Quality Sentinel', type: 'air_quality', baseline: '35 - 90 AQI' },
            { id: 'IND-005', name: 'Turbine Industrial Multi-Sensor', type: 'industrial', baseline: 'Multi-parametric' },
          ].map((dev) => {
            const reading = latestReadings[dev.id];
            return (
              <div key={dev.id} className="p-3.5 rounded-xl bg-nexus-secondary/70 border border-nexus-border">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-xs font-bold text-cyan-400">{dev.id}</span>
                  <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Simulated
                  </span>
                </div>
                <div className="font-semibold text-xs text-white mb-2">{dev.name}</div>
                <div className="text-[11px] text-slate-400 space-y-0.5 font-mono">
                  <div>Baseline: {dev.baseline}</div>
                  {reading && (
                    <div className="text-slate-200 font-semibold pt-1 border-t border-slate-800">
                      Live: {reading.temperature}°C &bull; {reading.humidity}% &bull; {reading.energy_consumption}kWh
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
