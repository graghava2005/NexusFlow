from sqlalchemy import Column, String, DateTime, Integer, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database.session import Base

class Device(Base):
    __tablename__ = "devices"

    id = Column(String(50), primary_key=True, index=True) # e.g. "TEMP-001"
    name = Column(String(100), nullable=False)
    type = Column(String(50), nullable=False) # temperature, humidity, energy, air_quality, industrial, multisensor
    location = Column(String(100), default="Factory Zone A")
    description = Column(String(255), default="")
    status = Column(String(20), default="online") # online, offline, degraded
    last_seen = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Relationships
    readings = relationship("TelemetryReading", back_populates="device", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="device", cascade="all, delete-orphan")
