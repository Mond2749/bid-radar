from pydantic import BaseModel


class OrganizationStatistics(BaseModel):
    organization_id: int
    organization_name: str
    count: int


class CategoryStatistics(BaseModel):
    category_id: int
    category_name: str | None
    count: int


class DailyStatistics(BaseModel):
    date: str
    count: int


class CollectionStatistics(BaseModel):
    total_records: int
    valid_notices: int
    cancelled_notices: int
    superseded_notices: int
    unknown_notices: int


class StatisticsResponse(BaseModel):
    total_bids: int
    open_bids: int
    closed_bids: int
    upcoming_bids: int
    unknown_bids: int

    today_bids: int
    closing_soon_bids: int

    total_budget: int
    average_budget: int

    total_organizations: int
    total_categories: int

    top_organizations: list[OrganizationStatistics]
    top_categories: list[CategoryStatistics]
    daily_trend: list[DailyStatistics]

    collection: CollectionStatistics