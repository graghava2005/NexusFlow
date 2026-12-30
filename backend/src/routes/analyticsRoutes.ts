import { Router, Request, Response } from 'express';
import { getDatabase } from '../database/mongo.js';
import { pipelineManager } from '../compiler/pipelineManager.js';
import { telemetryService } from '../ingestion/telemetryService.js';

const router = Router();

// GET /api/analytics/dashboard-stats
router.get('/dashboard-stats', async (_req: Request, res: Response) => {
  try {
    const db = getDatabase();

    const [
      totalDevices,
      onlineDevices,
      activeAlerts,
      criticalAlerts,
      totalTelemetry,
      totalGraphs,
      latestTelemetry,
      recentAlerts,
    ] = await Promise.all([
      db.collection('devices').countDocuments(),
      db.collection('devices').countDocuments({ status: 'online' }),
      db.collection('alerts').countDocuments({ status: 'active' }),
      db.collection('alerts').countDocuments({ status: 'active', severity: 'critical' }),
      db.collection('telemetry').countDocuments(),
      db.collection('graphDefinitions').countDocuments(),
      telemetryService.getLatest(),
      db.collection('alerts').find().sort({ createdAt: -1 }).limit(10).toArray(),
    ]);

    const activePipelines = pipelineManager.getAllPipelines();
    const activePipelinesCount = activePipelines.filter(p => p.status === 'active').length;

    res.json({
      total_devices: totalDevices,
      online_devices: onlineDevices,
      offline_devices: Math.max(0, totalDevices - onlineDevices),
      active_alerts: activeAlerts,
      critical_alerts: criticalAlerts,
      total_telemetry_readings: totalTelemetry,
      total_rules: totalGraphs,
      active_rules: activePipelinesCount,
      triggered_rules_24h: activeAlerts,
      latest_telemetry: latestTelemetry,
      recent_alerts: recentAlerts.map(a => ({
        id: a._id?.toString() || a.id,
        rule_id: 1,
        device_id: a.deviceId,
        parameter: a.parameter,
        observed_value: a.observedValue,
        threshold_value: a.thresholdValue,
        severity: a.severity,
        status: a.status,
        message: a.message,
        created_at: a.createdAt?.toISOString ? a.createdAt.toISOString() : a.createdAt,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// This page needs per-device aggregates in addition to the dashboard counts.
router.get('/report', async (_req, res) => {
  try {
    const db = getDatabase();
    const dayAgo = new Date(Date.now() - 86400000);
    const [devices, readings, recent, incidents, triggers] = await Promise.all([
      db.collection('devices').find({}, { projection: { deviceId: 1, name: 1, status: 1 } }).toArray(),
      db.collection('telemetry').aggregate([{ $group: {
        _id: '$metadata.deviceId', total: { $sum: 1 },
        temperature: { $avg: '$measurements.temperature' }, humidity: { $avg: '$measurements.humidity' },
        energy: { $avg: '$measurements.energy' }, aqi: { $avg: '$measurements.aqi' },
      } }]).toArray(),
      telemetryService.getHistory(undefined, 60),
      db.collection('alerts').aggregate([{ $group: {
        _id: { device: '$deviceId', severity: '$severity' }, count: { $sum: 1 },
      } }]).toArray(),
      db.collection('alerts').countDocuments({ createdAt: { $gte: dayAgo }, graphId: { $ne: null } }),
    ]);
    const counts: Record<string, number> = Object.create(null);
    const frequency: Record<string, number> = Object.create(null);
    for (const { _id, count } of incidents) {
      counts[_id.device] = (counts[_id.device] || 0) + count;
      frequency[_id.severity] = (frequency[_id.severity] || 0) + count;
    }
    const byDevice = new Map(readings.map(row => [row._id, row]));
    const average = (n?: number) => n == null ? '—' : n.toFixed(1);
    res.json({
      overview: {
        total_devices: devices.length, online_devices: devices.filter(d => d.status === 'online').length,
        total_telemetry_readings: readings.reduce((sum, r) => sum + r.total, 0),
        triggered_rules_24h: triggers,
      },
      alert_frequency_by_severity: frequency,
      hourly_trends: recent.reverse().map(r => ({
        ...r, energy: r.energy_consumption, timestamp: r.timestamp.slice(11, 19),
      })),
      device_stats: devices.map(device => {
        const r = byDevice.get(device.deviceId);
        return {
          device_id: device.deviceId, device_name: device.name, status: device.status,
          total_readings: r?.total || 0, alerts_count: counts[device.deviceId] || 0,
          avg_temperature: average(r?.temperature), avg_humidity: average(r?.humidity),
          avg_energy: average(r?.energy), avg_air_quality: average(r?.aqi),
        };
      }),
    });
  } catch {
    res.status(500).json({ error: 'Unable to generate analytics report' });
  }
});

// GET /api/analytics/export/csv
router.get('/export/csv', async (req: Request, res: Response) => {
  try {
    const type = req.query.type || 'telemetry';
    const device = typeof req.query.deviceId === 'string' ? req.query.deviceId : '';
    const db = getDatabase();

    if (type === 'alerts') {
      const alerts = await db.collection('alerts').find(device ? {deviceId: device} : {}).sort({ createdAt: -1 }).limit(1000).toArray();
      let csv = 'AlertId,DeviceId,Parameter,ObservedValue,ThresholdValue,Severity,Status,Message,CreatedAt\n';
      for (const a of alerts) {
        csv += `"${a._id}","${a.deviceId}","${a.parameter}",${a.observedValue},${a.thresholdValue},"${a.severity}","${a.status}","${(a.message || '').replace(/"/g, '""')}","${a.createdAt?.toISOString ? a.createdAt.toISOString() : a.createdAt}"\n`;
      }
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="nexusflow_alerts.csv"');
      return res.send(csv);
    } else {
      const telemetry = await db.collection('telemetry').find(device ? {'metadata.deviceId': device} : {}).sort({ timestamp: -1 }).limit(1000).toArray();
      let csv = 'Timestamp,DeviceId,DeviceType,Location,Temperature,Humidity,Energy,AQI\n';
      for (const t of telemetry) {
        csv += `"${t.timestamp?.toISOString ? t.timestamp.toISOString() : t.timestamp}","${t.metadata?.deviceId}","${t.metadata?.deviceType}","${t.metadata?.location}",${t.measurements?.temperature},${t.measurements?.humidity},${t.measurements?.energy},${t.measurements?.aqi}\n`;
      }
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="nexusflow_telemetry.csv"');
      return res.send(csv);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
