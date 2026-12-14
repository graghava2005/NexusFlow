from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database.session import Base

class Rule(Base):
    __tablename__ = "rules"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(String(255), default="")
    # Null device_id means applies to ALL devices
    device_id = Column(String(50), ForeignKey("devices.id", ondelete="SET NULL"), nullable=True)
    parameter = Column(String(50), nullable=False)  # temperature, humidity, energy_consumption, air_quality
    operator = Column(String(10), nullable=False)   # >, <, ==, >=, <=, !=
    threshold = Column(Float, nullable=False)
    severity = Column(String(20), default="warning") # critical, warning, info
    action_payload = Column(String(255), default="")
    is_active = Column(Boolean, default=True)
    cooldown_seconds = Column(Integer, default=60)   # Seconds before re-triggering for same device
    last_triggered = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Relationships
    alerts = relationship("Alert", back_populates="rule", cascade="all, delete-orphan")
    execution_logs = relationship("RuleExecutionLog", back_populates="rule", cascade="all, delete-orphan")
