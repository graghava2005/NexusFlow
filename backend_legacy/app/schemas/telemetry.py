from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime

class TelemetryCreate(BaseModel):
    device_id: str
    temperature: float = Field(..., description="Temperature in °C")
    humidity: float = Field(..., description="Humidity in %")
    energy_consumption: float = Field(..., description="Energy consumption in kWh")
    air_quality: float = Field(..., description="Air Quality Index (AQI)")
    is_abnormal: Optional[bool] = False
    timestamp: Optional[datetime] = None

class TelemetryOut(BaseModel):
    id: int
    device_id: str
    device_name: Optional[str] = None
    temperature: float
    humidity: float
    energy_consumption: float
    air_quality: float
    is_abnormal: bool
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)

class TelemetryStats(BaseModel):
    parameter: str
    current: float
    min: float
    max: float
    avg: float
    count: int
