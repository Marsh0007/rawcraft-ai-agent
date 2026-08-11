from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict


class OutreachRequest(BaseModel):
    language: str = "English"
    message_type: str = "Initial"


class OutreachStatusUpdate(BaseModel):
    status: Literal["Generated", "Sent", "Replied"]
    channel: Literal["WhatsApp", "Email"] | None = None


class OutreachResponse(BaseModel):
    id: int
    lead_id: int
    business_name: str
    language: str
    message_type: str
    status: str
    message: str
    channel: str | None = None
    sent_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OutreachHistoryItem(BaseModel):
    id: int
    lead_id: int
    language: str
    message_type: str
    status: str
    message: str
    channel: str | None = None
    sent_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)