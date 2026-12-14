import React, { useState, useEffect } from 'react';
import { 
  GitBranch, 
  Layers, 
  Activity, 
  Play, 
  Pause, 
  Square, 
  Sparkles, 
  History, 
  CheckCircle, 
  AlertTriangle,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { VisualGraphBuilder } from '../canvas/VisualGraphBuilder';
import { api } from '../services/api';
import { ActivePipeline, VisualGraphDefinition } from '../types';

export const RulesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'canvas' | 'pipelines' | 'audit'>('canvas');
  const [pipelines, setPipelines] = useState<ActivePipeline[]>([]);
  const [graphs, setGraphs] = useState<VisualGraphDefinition[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadPipelineData = async () => {
    setIsLoading(true);
    try {
      const [pipeList, graphList, logs] = await Promise.all([
        api.getActivePipelines(),
        api.getGraphs(),
        api.getRuleLogs(undefined, 40),
      ]);
      setPipelines(pipeList);
      setGraphs(graphList);
      setAuditLogs(logs);
    } catch (err) {
      console.error('Failed to load pipelines:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'canvas') {
      loadPipelineData();
      const interval = setInterval(loadPipelineData, 3000);
      return () => clearInterval(interval);
    }
  }, [activeTab]);

  const handlePause = async (id: string) => {
    await api.pauseGraph(id);
    loadPipelineData();
  };

  const handleResume = async (id: string) => {
    await api.resumeGraph(id);
    loadPipelineData();
  };

  const handleStop = async (id: string) => {
    await api.stopGraph(id);
    loadPipelineData();
  };

  return (
    <div className="space-y-4">
      {/* Studio Header & Sub-Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-cyan-400" />
            <span>Visual Flow Studio & Rule Engine</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Construct dynamic RxJS dataflow graphs and compile them into live reactive telemetry streams.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('canvas')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'canvas'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md glow-cyan'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Visual Graph Canvas</span>
          </button>

          <button
            onClick={() => setActiveTab('pipelines')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'pipelines'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md glow-cyan'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Active Pipelines ({pipelines.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'audit'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md glow-cyan'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Execution Audit Trail</span>
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'canvas' && (
        <VisualGraphBuilder />
      )}

      {activeTab === 'pipelines' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wide">
              Registered Reactive Stream Pipelines
            </h2>
            <button
              onClick={loadPipelineData}
              className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800 rounded-lg"
            >
              <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pipelines.length === 0 ? (
              <div className="col-span-full p-8 rounded-2xl border border-slate-800 bg-nexus-card/50 text-center">
                <p className="text-sm text-slate-400">No active pipelines compiled yet.</p>
                <p className="text-xs text-slate-500 mt-1">
                  Open the <span className="text-cyan-400 font-semibold cursor-pointer" onClick={() => setActiveTab('canvas')}>Visual Graph Canvas</span> and click "Activate Live Pipeline".
                </p>
              </div>
            ) : (
              pipelines.map((pipe) => (
                <div
                  key={pipe.graphId}
                  className="p-4 rounded-xl border border-slate-800 bg-nexus-card/90 backdrop-blur-md shadow-lg space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-100">{pipe.graphName}</h3>
                      <p className="text-[10px] font-mono text-cyan-400">{pipe.graphId}</p>
                    </div>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                      pipe.status === 'active'
                        ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                        : 'bg-amber-950 text-amber-400 border-amber-800'
                    }`}>
                      {pipe.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 py-2 border-y border-slate-800 text-center">
                    <div>
                      <p className="text-[10px] text-slate-500">Processed</p>
                      <p className="text-sm font-bold font-mono text-slate-200">{pipe.stats.processedCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Matches</p>
                      <p className="text-sm font-bold font-mono text-amber-400">{pipe.stats.matchedCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Errors</p>
                      <p className="text-sm font-bold font-mono text-rose-400">{pipe.stats.errorCount}</p>
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-400">
                    Last execution: {pipe.stats.lastExecutedAt ? new Date(pipe.stats.lastExecutedAt).toLocaleTimeString() : 'Awaiting data'}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {pipe.status === 'active' ? (
                      <button
                        onClick={() => handlePause(pipe.graphId)}
                        className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-amber-950/60 hover:bg-amber-900/70 text-amber-300 text-xs border border-amber-800/60"
                      >
                        <Pause className="w-3 h-3" />
                        <span>Pause</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleResume(pipe.graphId)}
                        className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-300 text-xs border border-emerald-800/60"
                      >
                        <Play className="w-3 h-3" />
                        <span>Resume</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleStop(pipe.graphId)}
                      className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 text-xs border border-rose-800/60"
                    >
                      <Square className="w-3 h-3" />
                      <span>Stop</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="p-4 rounded-xl border border-slate-800 bg-nexus-card/90 backdrop-blur-md">
          <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-400" />
            <span>Server-Side RxJS Pipeline Execution Audit Trail</span>
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400 text-[10px] uppercase tracking-wider">
                <tr>
                  <th className="py-2 px-3">Timestamp</th>
                  <th className="py-2 px-3">Graph / Pipeline</th>
                  <th className="py-2 px-3">Target Device</th>
                  <th className="py-2 px-3">Observed Value</th>
                  <th className="py-2 px-3">Condition Status</th>
                  <th className="py-2 px-3">Execution Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      No rule executions logged yet. Telemetry will trigger audit logs automatically.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/30">
                      <td className="py-2 px-3 font-mono text-[10px] text-slate-400">
                        {new Date(log.evaluated_at).toLocaleTimeString()}
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-200">{log.rule_name}</td>
                      <td className="py-2 px-3 font-mono text-cyan-400">{log.device_id}</td>
                      <td className="py-2 px-3 font-mono font-bold text-slate-100">{log.observed_value}</td>
                      <td className="py-2 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          log.condition_met ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {log.condition_met ? 'MATCH' : 'NORMAL'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-400">{log.details}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
