from datetime import datetime

from pydantic import BaseModel, ConfigDict


class BidSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    source: str
    notice_no: str
    notice_order: str
    title: str

    notice_type: str | None = None
    contract_method: str | None = None
    service_type: str | None = None

    budget: int | None = None
    estimated_price: int | None = None

    announced_at: datetime | None = None
    bid_end_at: datetime | None = None

    issuing_org_name: str | None = None
    demand_org_name: str | None = None
    category_name: str | None = None

    notice_url: str | None = None


class BidAttachmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    file_sequence: int
    file_name: str | None = None
    file_url: str


class BidHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    notice_order: str
    notice_type: str | None = None
    title: str
    budget: int | None = None
    announced_at: datetime | None = None
    bid_end_at: datetime | None = None


class BidDetail(BidSummary):
    bid_method: str | None = None

    bid_start_at: datetime | None = None
    opening_at: datetime | None = None
    source_updated_at: datetime | None = None

    created_at: datetime
    updated_at: datetime

    attachments: list[BidAttachmentResponse]

    is_latest: bool
    is_cancelled: bool
    is_valid: bool

    latest_bid_id: int
    latest_notice_order: str
    latest_notice_type: str | None = None

    history: list[BidHistoryItem]


class BidListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    total_pages: int

    items: list[BidSummary]