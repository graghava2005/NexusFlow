import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { NodeExecutionEvent } from '../types';
import {
  BackendNodeExecutionStatus,
  canTransitionPipelineStatus,
  EdgeExecutionState,
  EdgeExecutionStatus,
  NodeExecutionState,
  NodeExecutionStatus,
  PipelineExecutionError,
  PipelineExecutionRunSummary,
  PipelineExecutionState,
  PipelineExecutionStatus,
  UseExecutionStateOptions,
} from '../types/execution';
import { useWebSocket } from '../contexts/WebSocketContext';
import { api } from '../services/api';

const DEFAULT_RECENT_WINDOW_MS = 2200;
const MAX_EXECUTION_HISTORY = 10;

function mapBackendNodeStatus(
  backendStatus: BackendNodeExecutionStatus | undefined,
  isRecent: boolean
): NodeExecutionStatus {
  if (!backendStatus) return 'pending';
  switch (backendStatus) {
    case 'error':
      return 'failed';
    case 'alert':
      return 'alert';
    case 'filtered':
      return 'filtered';
    case 'active':
    case 'success':
      return isRecent ? 'running' : 'success';
    default:
      return 'pending';
  }
}

function mapInitialPipelineStatus(
  status?: 'idle' | 'active' | 'paused'
): PipelineExecutionStatus {
  if (status === 'active') return 'running';
  if (status === 'paused') return 'paused';
  return 'idle';
}

export interface UseExecutionStateResult {
  executionState: PipelineExecutionState;
  pipelineStatus: PipelineExecutionStatus;
  nodeStates: Record<string, NodeExecutionState>;
  edgeStates: Record<string, EdgeExecutionState>;
  executionDurationMs: number | null;
  executionHistory: PipelineExecutionRunSummary[];
  error: PipelineExecutionError | null;
  isConnected: boolean;
  getNodeStatus: (nodeId: string) => NodeExecutionStatus;
  getEdgeState: (edgeId: string) => EdgeExecutionState | undefined;
  transitionStatus: (nextStatus: PipelineExecutionStatus) => boolean;
  setCompiling: () => boolean;
  setRunning: () => boolean;
  setPaused: () => boolean;
  setStopped: () => boolean;
  setCompleted: () => boolean;
  setFailed: (title: string, message: string, details?: string[]) => void;
  clearError: () => void;
  resetExecution: () => void;
}

/**
 * Tracks real-time pipeline and node execution state via WebSocketContext
 * with guarded lifecycle transitions, live duration tracking, and run history.
 */
export function useExecutionState({
  graphId,
  nodes,
  edges,
  initialPipelineStatus = 'idle',
  recentWindowMs = DEFAULT_RECENT_WINDOW_MS,
}: UseExecutionStateOptions): UseExecutionStateResult {
  const {
    isConnected,
    nodeExecutions,
    graphStatuses,
    subscribeNodeExecution,
    subscribeGraphStatus,
  } = useWebSocket();

  const [pipelineStatus, setPipelineStatus] = useState<PipelineExecutionStatus>(() =>
    mapInitialPipelineStatus(initialPipelineStatus)
  );
  const [graphNodeEvents, setGraphNodeEvents] = useState<Record<string, NodeExecutionEvent>>({});
  const [nodeExecutionCounts, setNodeExecutionCounts] = useState<Record<string, number>>({});
  const [processedCount, setProcessedCount] = useState<number>(0);
  const [matchedCount, setMatchedCount] = useState<number>(0);
  const [errorCount, setErrorCount] = useState<number>(0);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [completedAt, setCompletedAt] = useState<string | null>(null);
  const [lastTransitionAt, setLastTransitionAt] = useState<string | null>(null);
  const [lastExecutedAt, setLastExecutedAt] = useState<string | null>(null);
  const [executionHistory, setExecutionHistory] = useState<PipelineExecutionRunSummary[]>([]);
  const [error, setError] = useState<PipelineExecutionError | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const decayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const statusRef = useRef<PipelineExecutionStatus>(pipelineStatus);
  const startedAtRef = useRef<string | null>(startedAt);
  const currentRunIdRef = useRef<string | null>(null);
  const countsRef = useRef({ processedCount: 0, matchedCount: 0, errorCount: 0 });

  statusRef.current = pipelineStatus;
  startedAtRef.current = startedAt;
  countsRef.current = { processedCount, matchedCount, errorCount };

  const clearDecayTimer = useCallback(() => {
    if (decayTimerRef.current !== null) {
      clearTimeout(decayTimerRef.current);
      decayTimerRef.current = null;
    }
  }, []);

  const scheduleDecayTick = useCallback(() => {
    clearDecayTimer();
    decayTimerRef.current = setTimeout(() => {
      decayTimerRef.current = null;
      if (isMountedRef.current) {
        setNowTick(Date.now());
      }
    }, recentWindowMs + 100);
  }, [clearDecayTimer, recentWindowMs]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearDecayTimer();
    };
  }, [clearDecayTimer]);

  // Live duration ticker while pipeline is actively running
  useEffect(() => {
    if (pipelineStatus !== 'running' || !startedAt) return;
    const interval = setInterval(() => {
      if (isMountedRef.current) {
        setNowTick(Date.now());
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [pipelineStatus, startedAt]);

  const archiveCompletedRun = useCallback(
    (finalStatus: 'completed' | 'stopped' | 'failed', endedAtIso: string) => {
      const runStart = startedAtRef.current;
      const runId = currentRunIdRef.current;
      if (!runStart || !runId) return;

      const startMs = Date.parse(runStart);
      const endMs = Date.parse(endedAtIso);
      const durationMs =
        Number.isFinite(startMs) && Number.isFinite(endMs)
          ? Math.max(0, endMs - startMs)
          : 0;

      const summary: PipelineExecutionRunSummary = {
        runId,
        graphId,
        startedAt: runStart,
        endedAt: endedAtIso,
        durationMs,
        finalStatus,
        processedCount: countsRef.current.processedCount,
        matchedCount: countsRef.current.matchedCount,
        errorCount: countsRef.current.errorCount,
      };

      currentRunIdRef.current = null;
      setExecutionHistory((prev) => [summary, ...prev].slice(0, MAX_EXECUTION_HISTORY));
    },
    [graphId]
  );

  const transitionStatus = useCallback(
    (nextStatus: PipelineExecutionStatus): boolean => {
      const current = statusRef.current;
      if (!canTransitionPipelineStatus(current, nextStatus)) {
        return false;
      }
      const nowIso = new Date().toISOString();
      statusRef.current = nextStatus;
      setPipelineStatus(nextStatus);
      setLastTransitionAt(nowIso);
      setNowTick(Date.now());

      if (nextStatus === 'running') {
        if (!startedAtRef.current) {
          startedAtRef.current = nowIso;
          setStartedAt(nowIso);
        }
        if (!currentRunIdRef.current) {
          currentRunIdRef.current = `run-${graphId}-${Date.now()}`;
        }
        setCompletedAt(null);
        setError(null);
      } else if (
        nextStatus === 'completed' ||
        nextStatus === 'stopped' ||
        nextStatus === 'failed'
      ) {
        if (current === 'running' || current === 'paused' || current === 'compiling') {
          archiveCompletedRun(nextStatus, nowIso);
        }
        setCompletedAt(nowIso);
        clearDecayTimer();
      } else if (nextStatus === 'idle') {
        startedAtRef.current = null;
        currentRunIdRef.current = null;
        setStartedAt(null);
        setCompletedAt(null);
        clearDecayTimer();
      }

      return true;
    },
    [archiveCompletedRun, clearDecayTimer, graphId]
  );

  // Reset local execution cache when switching graphs and sync with backend state
  useEffect(() => {
    let active = true;
    clearDecayTimer();
    setGraphNodeEvents({});
    setNodeExecutionCounts({});
    setError(null);
    startedAtRef.current = null;
    currentRunIdRef.current = null;
    setStartedAt(null);
    setCompletedAt(null);

    const existingGraphStatus = graphStatuses[graphId];
    if (existingGraphStatus) {
      const mapped: PipelineExecutionStatus =
        existingGraphStatus.status === 'active'
          ? 'running'
          : existingGraphStatus.status === 'paused'
          ? 'paused'
          : 'stopped';
      statusRef.current = mapped;
      setPipelineStatus(mapped);
      if (mapped === 'running') {
        const ts = existingGraphStatus.timestamp || new Date().toISOString();
        startedAtRef.current = ts;
        currentRunIdRef.current = `run-${graphId}-${Date.now()}`;
        setStartedAt(ts);
      }
    } else {
      statusRef.current = 'idle';
      setPipelineStatus('idle');
    }

    const seeded: Record<string, NodeExecutionEvent> = {};
    const seededCounts: Record<string, number> = {};
    for (const [nodeId, evt] of Object.entries(nodeExecutions)) {
      if (evt.graphId === graphId) {
        seeded[nodeId] = evt;
        seededCounts[nodeId] = 1;
      }
    }
    if (Object.keys(seeded).length > 0) {
      setGraphNodeEvents(seeded);
      setNodeExecutionCounts(seededCounts);
    }

    api
      .getActivePipelines()
      .then((pipelines) => {
        if (!active || !isMountedRef.current || !Array.isArray(pipelines)) return;
        const match = pipelines.find((p) => p.graphId === graphId);
        if (match) {
          const syncedStatus: PipelineExecutionStatus =
            match.status === 'active'
              ? 'running'
              : match.status === 'paused'
              ? 'paused'
              : 'stopped';
          statusRef.current = syncedStatus;
          setPipelineStatus(syncedStatus);
          if (syncedStatus === 'running' && !startedAtRef.current) {
            const nowIso = new Date().toISOString();
            startedAtRef.current = nowIso;
            currentRunIdRef.current = `run-${graphId}-${Date.now()}`;
            setStartedAt(nowIso);
          }
          setProcessedCount(match.stats?.processedCount ?? 0);
          setMatchedCount(match.stats?.matchedCount ?? 0);
          setErrorCount(match.stats?.errorCount ?? 0);
          setLastExecutedAt(match.stats?.lastExecutedAt ?? null);
        } else {
          setProcessedCount(0);
          setMatchedCount(0);
          setErrorCount(0);
          setLastExecutedAt(null);
        }
      })
      .catch(() => {
        // Backend may be offline or unauthenticated; WebSocket events remain authoritative.
      });

    return () => {
      active = false;
    };
  }, [graphId, clearDecayTimer]);

  // Subscribe to live node:execution and graph:status events for this graph
  useEffect(() => {
    const unsubNode = subscribeNodeExecution((evt) => {
      if (evt.graphId !== graphId || !isMountedRef.current) return;

      const eventTs = Date.now();
      setNowTick(eventTs);
      setGraphNodeEvents((prev) => ({
        ...prev,
        [evt.nodeId]: evt,
      }));
      setNodeExecutionCounts((prev) => ({
        ...prev,
        [evt.nodeId]: (prev[evt.nodeId] ?? 0) + 1,
      }));
      setLastExecutedAt(evt.timestamp);
      setProcessedCount((prev) => prev + 1);

      if (evt.status === 'alert') {
        setMatchedCount((prev) => prev + 1);
      } else if (evt.status === 'error') {
        setErrorCount((prev) => prev + 1);
        setError({
          title: `Node Execution Failed (${evt.nodeType})`,
          message: `Execution error reported on node "${evt.nodeId}" for device ${evt.deviceId}.`,
          nodeId: evt.nodeId,
          timestamp: evt.timestamp,
        });
      }

      if (statusRef.current === 'idle' || statusRef.current === 'compiling') {
        transitionStatus('running');
      }
      scheduleDecayTick();
    });

    const unsubGraph = subscribeGraphStatus((evt) => {
      if (evt.graphId !== graphId || !isMountedRef.current) return;
      if (evt.status === 'active') {
        transitionStatus('running');
      } else if (evt.status === 'paused') {
        transitionStatus('paused');
      } else if (evt.status === 'stopped') {
        transitionStatus('stopped');
      }
    });

    return () => {
      unsubNode();
      unsubGraph();
    };
  }, [graphId, subscribeNodeExecution, subscribeGraphStatus, scheduleDecayTick, transitionStatus]);

  const executionDurationMs = useMemo<number | null>(() => {
    if (!startedAt) return null;
    const startMs = Date.parse(startedAt);
    if (!Number.isFinite(startMs)) return null;
    const endMs = completedAt ? Date.parse(completedAt) : nowTick;
    if (!Number.isFinite(endMs)) return null;
    return Math.max(0, endMs - startMs);
  }, [startedAt, completedAt, nowTick]);

  // Build normalized per-node execution map
  const nodeStates = useMemo<Record<string, NodeExecutionState>>(() => {
    const map: Record<string, NodeExecutionState> = {};

    for (const node of nodes) {
      const evt = graphNodeEvents[node.id];
      const execCount = nodeExecutionCounts[node.id] ?? 0;

      if (!evt) {
        map[node.id] = {
          nodeId: node.id,
          graphId,
          nodeType: node.type || 'unknown',
          deviceId: typeof node.data?.deviceId === 'string' ? node.data.deviceId : '',
          status: 'pending',
          backendStatus: null,
          executionTimeMs: 0,
          executionCount: 0,
          timestamp: null,
          isRecent: false,
          hasExecuted: false,
        };
        continue;
      }

      const evtMs = Date.parse(evt.timestamp);
      const isRecent =
        pipelineStatus === 'running' &&
        Number.isFinite(evtMs) &&
        nowTick - evtMs < recentWindowMs;

      const normalizedStatus = mapBackendNodeStatus(evt.status, isRecent);

      map[node.id] = {
        nodeId: node.id,
        graphId: evt.graphId,
        nodeType: evt.nodeType,
        deviceId: evt.deviceId,
        status: normalizedStatus,
        backendStatus: evt.status,
        inputValue: evt.inputValue,
        outputValue: evt.outputValue,
        executionTimeMs: evt.executionTimeMs,
        lastDurationMs: evt.executionTimeMs,
        executionCount: Math.max(1, execCount),
        timestamp: evt.timestamp,
        isRecent,
        hasExecuted: true,
        errorMessage: evt.status === 'error' ? 'Node reported an execution error' : undefined,
      };
    }

    return map;
  }, [nodes, graphNodeEvents, nodeExecutionCounts, graphId, pipelineStatus, nowTick, recentWindowMs]);

  // Build execution-aware edge state map
  const edgeStates = useMemo<Record<string, EdgeExecutionState>>(() => {
    const map: Record<string, EdgeExecutionState> = {};
    const isPipelineRunning = pipelineStatus === 'running';
    const isPipelineCompleted = pipelineStatus === 'completed';

    for (const edge of edges) {
      const sourceState = nodeStates[edge.source];
      const targetState = nodeStates[edge.target];

      let status: EdgeExecutionStatus = 'idle';
      let isAnimated = false;
      const hasTraversed = Boolean(sourceState?.hasExecuted && targetState?.hasExecuted);
      const lastTriggeredAt: string | null =
        targetState?.timestamp ?? sourceState?.timestamp ?? null;

      if (sourceState?.status === 'failed' || targetState?.status === 'failed') {
        status = 'failed';
      } else if (isPipelineRunning || isPipelineCompleted) {
        if (sourceState?.status === 'filtered') {
          status = 'filtered';
        } else if (
          isPipelineRunning &&
          (sourceState?.status === 'alert' || targetState?.status === 'alert') &&
          (sourceState?.isRecent || targetState?.isRecent)
        ) {
          status = 'alert';
          isAnimated = true;
        } else if (isPipelineRunning && (sourceState?.isRecent || targetState?.isRecent)) {
          status = 'active';
          isAnimated = true;
        } else if (hasTraversed) {
          status = 'completed';
          isAnimated = false;
        }
      }

      map[edge.id] = {
        edgeId: edge.id,
        source: edge.source,
        target: edge.target,
        status,
        isAnimated,
        hasTraversed,
        lastTriggeredAt,
      };
    }

    return map;
  }, [edges, nodeStates, pipelineStatus]);

  const executionState = useMemo<PipelineExecutionState>(() => {
    const activeNodeIds: string[] = [];
    const completedNodeIds: string[] = [];
    const executedNodeIds: string[] = [];
    const alertNodeIds: string[] = [];
    const failedNodeIds: string[] = [];

    for (const state of Object.values(nodeStates)) {
      if (state.hasExecuted) executedNodeIds.push(state.nodeId);
      if (state.status === 'running') activeNodeIds.push(state.nodeId);
      if (state.status === 'success' || state.status === 'filtered') {
        completedNodeIds.push(state.nodeId);
      }
      if (state.status === 'alert') alertNodeIds.push(state.nodeId);
      if (state.status === 'failed') failedNodeIds.push(state.nodeId);
    }

    return {
      graphId,
      status: pipelineStatus,
      nodeStates,
      edgeStates,
      activeNodeIds,
      completedNodeIds,
      executedNodeIds,
      alertNodeIds,
      failedNodeIds,
      processedCount,
      matchedCount,
      errorCount,
      startedAt,
      completedAt,
      executionDurationMs,
      lastTransitionAt,
      lastExecutedAt,
      executionHistory,
      error,
    };
  }, [
    graphId,
    pipelineStatus,
    nodeStates,
    edgeStates,
    processedCount,
    matchedCount,
    errorCount,
    startedAt,
    completedAt,
    executionDurationMs,
    lastTransitionAt,
    lastExecutedAt,
    executionHistory,
    error,
  ]);

  const getNodeStatus = useCallback(
    (nodeId: string): NodeExecutionStatus => nodeStates[nodeId]?.status ?? 'pending',
    [nodeStates]
  );

  const getEdgeState = useCallback(
    (edgeId: string): EdgeExecutionState | undefined => edgeStates[edgeId],
    [edgeStates]
  );

  const setCompiling = useCallback(() => transitionStatus('compiling'), [transitionStatus]);
  const setRunning = useCallback(() => transitionStatus('running'), [transitionStatus]);
  const setPaused = useCallback(() => transitionStatus('paused'), [transitionStatus]);
  const setStopped = useCallback(() => transitionStatus('stopped'), [transitionStatus]);
  const setCompleted = useCallback(() => transitionStatus('completed'), [transitionStatus]);

  const setFailed = useCallback(
    (title: string, message: string, details?: string[]) => {
      transitionStatus('failed');
      setError({
        title,
        message,
        details,
        timestamp: new Date().toISOString(),
      });
    },
    [transitionStatus]
  );

  const clearError = useCallback(() => {
    setError(null);
    if (statusRef.current === 'failed') {
      transitionStatus('idle');
    }
  }, [transitionStatus]);

  const resetExecution = useCallback(() => {
    clearDecayTimer();
    setGraphNodeEvents({});
    setNodeExecutionCounts({});
    setProcessedCount(0);
    setMatchedCount(0);
    setErrorCount(0);
    setLastExecutedAt(null);
    setError(null);
    transitionStatus('idle');
  }, [clearDecayTimer, transitionStatus]);

  return {
    executionState,
    pipelineStatus,
    nodeStates,
    edgeStates,
    executionDurationMs,
    executionHistory,
    error,
    isConnected,
    getNodeStatus,
    getEdgeState,
    transitionStatus,
    setCompiling,
    setRunning,
    setPaused,
    setStopped,
    setCompleted,
    setFailed,
    clearError,
    resetExecution,
  };
}
