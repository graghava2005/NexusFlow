from pydantic import BaseModel
from typing import List, Dict, Any
from app.schemas.telemetry import TelemetryOut
from app.schemas.alert import AlertOut

class DashboardOverview(BaseModel):
    total_devices: int
    online_devices: int
    offline_devices: int
    active_alerts: int
    critical_alerts: int
    total_telemetry_readings: int
    total_rules: int
    active_rules: int
    triggered_rules_24h: int
    latest_telemetry: List[TelemetryOut]
    recent_alerts: List[AlertOut]

class DeviceAnalytics(BaseModel):
    device_id: str
    device_name: str
    uptime_percentage: float
    total_readings: int
    alerts_count: int
    avg_temperature: float
    avg_humidity: float
    avg_energy: float
    avg_air_quality: float

class AnalyticsReport(BaseModel):
    overview: DashboardOverview
    device_stats: List[DeviceAnalytics]
    alert_frequency_by_severity: Dict[str, int]
    hourly_trends: List[Dict[str, Any]]
