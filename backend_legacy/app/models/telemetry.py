from sqlalchemy import Column, Integer, Float, Boolean, DateTime, String, ForeignKey, Index
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database.session import Base

class TelemetryReading(Base):
    __tablename__ = "telemetry_readings"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(String(50), ForeignKey("devices.id", ondelete="CASCADE"), nullable=False, index=True)
    temperature = Column(Float, nullable=False)
    humidity = Column(Float, nullable=False)
    energy_consumption = Column(Float, nullable=False)
    air_quality = Column(Float, nullable=False)
    is_abnormal = Column(Boolean, default=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # Relationships
    device = relationship("Device", back_populates="readings")

# Index for fast time-range querying per device
Index("idx_device_timestamp", TelemetryReading.device_id, TelemetryReading.timestamp)
