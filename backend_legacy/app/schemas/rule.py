from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime

OperatorType = Literal['>', '<', '==', '>=', '<=', '!=']
SeverityType = Literal['critical', 'warning', 'info']
ParameterType = Literal['temperature', 'humidity', 'energy_consumption', 'air_quality']

class RuleBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = ""
    device_id: Optional[str] = None  # None = Global rule for all devices
    parameter: ParameterType
    operator: OperatorType
    threshold: float
    severity: SeverityType = "warning"
    action_payload: Optional[str] = ""
    is_active: Optional[bool] = True
    cooldown_seconds: Optional[int] = Field(default=60, ge=5, le=3600)

class RuleCreate(RuleBase):
    pass

class RuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    device_id: Optional[str] = None
    parameter: Optional[ParameterType] = None
    operator: Optional[OperatorType] = None
    threshold: Optional[float] = None
    severity: Optional[SeverityType] = None
    action_payload: Optional[str] = None
    is_active: Optional[bool] = None
    cooldown_seconds: Optional[int] = None

class RuleOut(RuleBase):
    id: int
    last_triggered: Optional[datetime] = None
    created_at: datetime
    user_id: Optional[int] = None
    device_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class RuleExecutionLogOut(BaseModel):
    id: int
    rule_id: int
    rule_name: Optional[str] = None
    device_id: str
    condition_met: bool
    observed_value: float
    details: str
    evaluated_at: datetime

    model_config = ConfigDict(from_attributes=True)
