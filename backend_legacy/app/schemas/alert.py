from pydantic import BaseModel, ConfigDict
from typing import Optional, Literal
from datetime import datetime

SeverityType = Literal['critical', 'warning', 'info']
AlertStatusType = Literal['active', 'acknowledged', 'resolved']

class AlertOut(BaseModel):
    id: int
    rule_id: Optional[int] = None
    device_id: str
    device_name: Optional[str] = None
    rule_name: Optional[str] = None
    parameter: str
    observed_value: float
    threshold_value: float
    severity: SeverityType
    status: AlertStatusType
    message: str
    acknowledged_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class AlertStatusUpdate(BaseModel):
    status: AlertStatusType
