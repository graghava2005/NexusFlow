import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Device, TelemetryReading } from '../types';
import { api } from '../services/api';
import { useWebSocket, ConnectionState } from '../contexts/WebSocketContext';

const DEFAULT_STALE_THRESHOLD_MS = 15000;
const STALE_CHECK_INTERVAL_MS = 5000;

export interface UseTelemetryOptions {
  deviceId?: string;
  fetchInitial?: boolean;
  staleThresholdMs?: number;
}

export interface TelemetryFleetSummary {
  reportingCount: number;
  abnormalCount: number;
  staleCount: number;
  avgTemperature: number | null;
  avgHumidity: number | null;
  totalEnergy: number | null;
  maxAqi: number | null;
}

export interface UseTelemetryResult {
  readingsByDevice: Record<string, TelemetryReading>;
  readingsList: TelemetryReading[];
  latestReading: TelemetryReading | null;
  stream: TelemetryReading[];
  devices: Device[];
  staleByDevice: Record<string, boolean>;
  staleDeviceIds: string[];
  isDataStale: boolean;
  invalidPacketsDropped: number;
  summary: TelemetryFleetSummary;
  isLoading: boolean;
  isRefreshing: boolean;
  hasData: boolean;
  error: string | null;
  isConnected: boolean;
  connectionStatus: ConnectionState;
  lastError: string | null;
  reconnectAttempt: number;
  lastUpdated: string | null;
  getDeviceHistory: (targetDeviceId: string) => TelemetryReading[];
  reconnect: () => void;
  refresh: () => Promise<void>;
}

export function isValidTelemetryReading(
  reading: Partial<TelemetryReading> | null | undefined
): reading is TelemetryReading {
  if (!reading || typeof reading !== 'object') return false;
  const devId = reading.deviceId || reading.device_id;
  if (!devId || typeof devId !== 'string') return false;

  const temp = Number(reading.temperature);
  const hum = Number(reading.humidity);
  const eng = Number(reading.energy_consumption ?? reading.energy ?? 0);
  const aqi = Number(reading.air_quality ?? reading.aqi ?? 0);

  return (
    Number.isFinite(temp) &&
    Number.isFinite(hum) &&
    Number.isFinite(eng) &&
    Number.isFinite(aqi)
  );
}

/**
 * Reusable live telemetry hook backed by the shared WebSocketContext.
 * Validates readings, detects stale telemetry, computes fleet summaries,
 * and never opens a duplicate WebSocket connection.
 */
export function useTelemetry(options: UseTelemetryOptions = {}): UseTelemetryResult {
  const {
    deviceId,
    fetchInitial = true,
    staleThresholdMs = DEFAULT_STALE_THRESHOLD_MS,
  } = options;

  const {
    isConnected,
    connectionStatus,
    lastError,
    reconnectAttempt,
    lastMessageTimestamp,
    reconnect,
    latestReadings: wsLatestReadings,
    recentTelemetryStream,
  } = useWebSocket();

  const [initialReadings, setInitialReadings] = useState<Record<string, TelemetryReading>>({});
  const [devices, setDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(fetchInitial);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidPacketsDropped, setInvalidPacketsDropped] = useState<number>(0);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;
    const staleTimer = setInterval(() => {
      if (isMountedRef.current) {
        setNowTick(Date.now());
      }
    }, STALE_CHECK_INTERVAL_MS);

    return () => {
      isMountedRef.current = false;
      clearInterval(staleTimer);
    };
  }, []);

  const loadInitialData = useCallback(
    async (isManualRefresh = false) => {
      if (!fetchInitial) {
        if (isMountedRef.current) setIsLoading(false);
        return;
      }

      if (isMountedRef.current) {
        if (isManualRefresh) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
      }

      try {
        const [latestRes, devicesRes] = await Promise.allSettled([
          api.getLatestTelemetry(deviceId && deviceId !== 'all' ? deviceId : undefined),
          api.getDevices(),
        ]);

        if (!isMountedRef.current) return;

        let fetchErr: string | null = null;
        let dropped = 0;

        if (latestRes.status === 'fulfilled' && Array.isArray(latestRes.value)) {
          const mapped: Record<string, TelemetryReading> = {};
          for (const item of latestRes.value) {
            const devId = item.deviceId || item.device_id;
            const normalized: TelemetryReading = {
              ...item,
              deviceId: devId,
              device_id: devId,
              device_name: item.device_name || devId,
              temperature: Number(item.temperature),
              humidity: Number(item.humidity),
              energy_consumption: Number(item.energy_consumption ?? item.energy ?? 0),
              energy: Number(item.energy ?? item.energy_consumption ?? 0),
              air_quality: Number(item.air_quality ?? item.aqi ?? 0),
              aqi: Number(item.aqi ?? item.air_quality ?? 0),
              is_abnormal:
                typeof item.is_abnormal === 'boolean'
                  ? item.is_abnormal
                  : Number(item.temperature) > 80 ||
                    Number(item.air_quality ?? item.aqi ?? 0) > 150,
            };

            if (isValidTelemetryReading(normalized) && devId) {
              mapped[devId] = normalized;
            } else {
              dropped += 1;
            }
          }
          setInitialReadings(mapped);
          if (dropped > 0) {
            setInvalidPacketsDropped((prev) => prev + dropped);
          }
        } else if (latestRes.status === 'rejected') {
          fetchErr =
            latestRes.reason instanceof Error
              ? latestRes.reason.message
              : 'Unable to fetch initial telemetry';
        }

        if (devicesRes.status === 'fulfilled' && Array.isArray(devicesRes.value)) {
          setDevices(devicesRes.value);
        }

        setError(fetchErr);
      } catch (err) {
        if (isMountedRef.current) {
          setError(err instanceof Error ? err.message : 'Unable to load telemetry');
        }
      } finally {
        if (isMountedRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [deviceId, fetchInitial]
  );

  useEffect(() => {
    loadInitialData(false);
  }, [loadInitialData]);

  // Live WebSocket readings always take precedence over initial API snapshot
  const readingsByDevice = useMemo(() => {
    const merged: Record<string, TelemetryReading> = { ...initialReadings };
    for (const [devId, wsReading] of Object.entries(wsLatestReadings)) {
      if (!devId) continue;
      if (deviceId && deviceId !== 'all' && devId !== deviceId) continue;
      if (!isValidTelemetryReading(wsReading)) continue;
      merged[devId] = wsReading;
    }
    return merged;
  }, [initialReadings, wsLatestReadings, deviceId]);

  const readingsList = useMemo(() => {
    return Object.values(readingsByDevice).sort((a, b) => {
      const timeA = Date.parse(a.timestamp || '') || 0;
      const timeB = Date.parse(b.timestamp || '') || 0;
      return timeB - timeA;
    });
  }, [readingsByDevice]);

  const stream = useMemo(() => {
    const valid = recentTelemetryStream.filter(isValidTelemetryReading);
    if (!deviceId || deviceId === 'all') {
      return valid;
    }
    return valid.filter((item) => (item.deviceId || item.device_id) === deviceId);
  }, [recentTelemetryStream, deviceId]);

  const staleByDevice = useMemo<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const [devId, reading] of Object.entries(readingsByDevice)) {
      const ts = Date.parse(reading.timestamp || '');
      map[devId] = !Number.isFinite(ts) || nowTick - ts > staleThresholdMs;
    }
    return map;
  }, [readingsByDevice, nowTick, staleThresholdMs]);

  const staleDeviceIds = useMemo(
    () => Object.keys(staleByDevice).filter((id) => staleByDevice[id]),
    [staleByDevice]
  );

  const latestReading = useMemo(() => {
    if (deviceId && deviceId !== 'all') {
      return readingsByDevice[deviceId] ?? null;
    }
    if (stream.length > 0) {
      return stream[stream.length - 1];
    }
    return readingsList[0] ?? null;
  }, [deviceId, readingsByDevice, stream, readingsList]);

  const lastUpdated = useMemo(() => {
    return latestReading?.timestamp ?? lastMessageTimestamp ?? null;
  }, [latestReading, lastMessageTimestamp]);

  const isDataStale = useMemo(() => {
    if (!lastUpdated) return false;
    const ts = Date.parse(lastUpdated);
    return !Number.isFinite(ts) || nowTick - ts > staleThresholdMs;
  }, [lastUpdated, nowTick, staleThresholdMs]);

  const summary = useMemo<TelemetryFleetSummary>(() => {
    const count = readingsList.length;
    if (count === 0) {
      return {
        reportingCount: 0,
        abnormalCount: 0,
        staleCount: 0,
        avgTemperature: null,
        avgHumidity: null,
        totalEnergy: null,
        maxAqi: null,
      };
    }

    let sumTemp = 0;
    let sumHum = 0;
    let sumEnergy = 0;
    let maxAqi = 0;
    let abnormalCount = 0;

    for (const r of readingsList) {
      sumTemp += r.temperature;
      sumHum += r.humidity;
      sumEnergy += r.energy_consumption ?? r.energy ?? 0;
      maxAqi = Math.max(maxAqi, r.air_quality ?? r.aqi ?? 0);
      if (r.is_abnormal) abnormalCount += 1;
    }

    return {
      reportingCount: count,
      abnormalCount,
      staleCount: staleDeviceIds.length,
      avgTemperature: Number((sumTemp / count).toFixed(1)),
      avgHumidity: Number((sumHum / count).toFixed(1)),
      totalEnergy: Number(sumEnergy.toFixed(1)),
      maxAqi: Number(maxAqi.toFixed(1)),
    };
  }, [readingsList, staleDeviceIds.length]);

  const getDeviceHistory = useCallback(
    (targetDeviceId: string): TelemetryReading[] =>
      stream.filter((r) => (r.deviceId || r.device_id) === targetDeviceId),
    [stream]
  );

  const hasData = readingsList.length > 0 || stream.length > 0;

  const effectiveLoading = isLoading && !hasData && connectionStatus === 'connecting';

  const refresh = useCallback(async () => {
    await loadInitialData(true);
  }, [loadInitialData]);

  return {
    readingsByDevice,
    readingsList,
    latestReading,
    stream,
    devices,
    staleByDevice,
    staleDeviceIds,
    isDataStale,
    invalidPacketsDropped,
    summary,
    isLoading: effectiveLoading,
    isRefreshing,
    hasData,
    error,
    isConnected,
    connectionStatus,
    lastError,
    reconnectAttempt,
    lastUpdated,
    getDeviceHistory,
    reconnect,
    refresh,
  };
}
