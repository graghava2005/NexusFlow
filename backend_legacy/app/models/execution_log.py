from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database.session import Base

class RuleExecutionLog(Base):
    __tablename__ = "rule_execution_logs"

    id = Column(Integer, primary_key=True, index=True)
    rule_id = Column(Integer, ForeignKey("rules.id", ondelete="CASCADE"), nullable=False, index=True)
    device_id = Column(String(50), nullable=False)
    condition_met = Column(Boolean, nullable=False)
    observed_value = Column(Float, nullable=False)
    details = Column(String(255), default="")
    evaluated_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # Relationships
    rule = relationship("Rule", back_populates="execution_logs")
