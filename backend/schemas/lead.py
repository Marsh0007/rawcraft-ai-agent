from datetime import datetime

from pydantic import BaseModel, ConfigDict


class LeadBase(BaseModel):
    business_name: str
    category: str | None = None
    phone: str | None = None
    email: str | None = None
    website: str | None = None
    location: str | None = None
    notes: str | None = None
    status: str = "New"


class LeadCreate(LeadBase):
    pass


class LeadUpdate(BaseModel):
    business_name: str | None = None
    category: str | None = None
    phone: str | None = None
    email: str | None = None
    website: str | None = None
    location: str | None = None
    notes: str | None = None
    status: str | None = None


class LeadResponse(LeadBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class LeadImportRow(LeadBase):
    row_number: int


class LeadImportIssue(BaseModel):
    row_number: int
    business_name: str | None = None
    reason: str


class LeadImportPreview(BaseModel):
    total_rows: int
    valid_rows: list[LeadImportRow]
    invalid_rows: list[LeadImportIssue]
    duplicate_rows: list[LeadImportIssue]


class LeadBulkImportRequest(BaseModel):
    leads: list[LeadCreate]


class LeadBulkImportResponse(BaseModel):
    imported_count: int
    skipped_count: int
    leads: list[LeadResponse]