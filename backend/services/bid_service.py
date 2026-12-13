from math import ceil

from sqlalchemy import select, func
from sqlalchemy.orm import Session, aliased

from database.models import (
    Bid,
    Organization,
    BidCategory,
    BidAttachment,
)

from backend.schemas.bid import (
    BidSummary,
    BidDetail,
    BidListResponse,
    BidAttachmentResponse,
)


def build_bid_query():
    """입찰공고와 기관 및 분류 정보를 조회한다."""

    issuing_org = aliased(Organization)
    demand_org = aliased(Organization)

    return (
        select(
            Bid,
            issuing_org.name.label("issuing_org_name"),
            demand_org.name.label("demand_org_name"),
            BidCategory.name.label("category_name"),
        )
        .outerjoin(
            issuing_org,
            Bid.issuing_org_id == issuing_org.id,
        )
        .outerjoin(
            demand_org,
            Bid.demand_org_id == demand_org.id,
        )
        .outerjoin(
            BidCategory,
            Bid.category_id == BidCategory.id,
        )
    )


def to_summary(row) -> BidSummary:
    """DB 조회 결과를 API 응답 형식으로 변환한다."""

    bid = row[0]

    return BidSummary.model_validate(bid).model_copy(
        update={
            "issuing_org_name": row.issuing_org_name,
            "demand_org_name": row.demand_org_name,
            "category_name": row.category_name,
        }
    )


def get_bids(
    db: Session,
    page: int = 1,
    page_size: int = 20,
    keyword: str | None = None,
) -> BidListResponse:

    query = build_bid_query()

    if keyword:
        query = query.where(
            Bid.title.icontains(
                keyword,
                autoescape=True,
            )
        )

    count_query = select(func.count()).select_from(
        query.subquery()
    )

    total = db.scalar(count_query) or 0

    query = (
        query
        .order_by(
            Bid.announced_at.desc().nulls_last(),
            Bid.id.desc(),
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    rows = db.execute(query).all()

    return BidListResponse(
        total=total,
        page=page,
        page_size=page_size,
        total_pages=ceil(total / page_size),
        items=[to_summary(row) for row in rows],
    )


def get_bid_detail(
    db: Session,
    bid_id: int,
) -> BidDetail | None:

    query = build_bid_query().where(
        Bid.id == bid_id
    )

    row = db.execute(query).one_or_none()

    if row is None:
        return None

    bid = row[0]

    attachments = db.scalars(
        select(BidAttachment)
        .where(BidAttachment.bid_id == bid_id)
        .order_by(BidAttachment.file_sequence)
    ).all()

    summary = to_summary(row)

    return BidDetail(
        **summary.model_dump(),
        bid_method=bid.bid_method,
        bid_start_at=bid.bid_start_at,
        opening_at=bid.opening_at,
        source_updated_at=bid.source_updated_at,
        created_at=bid.created_at,
        updated_at=bid.updated_at,
        attachments=[
            BidAttachmentResponse.model_validate(item)
            for item in attachments
        ],
    )