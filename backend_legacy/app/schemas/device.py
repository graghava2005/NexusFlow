from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime

class DeviceBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    type: str = Field(..., description="temperature, humidity, energy, air_quality, industrial, multisensor")
    location: Optional[str] = "Zone A"
    description: Optional[str] = ""

class DeviceCreate(DeviceBase):
    id: str = Field(..., min_length=2, max_length=50)

class DeviceUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    location: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

class DeviceOut(DeviceBase):
    id: str
    status: str
    last_seen: Optional[datetime] = None
    created_at: datetime
    created_by: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)
