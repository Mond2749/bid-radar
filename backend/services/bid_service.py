from datetime import datetime, timezone
from math import ceil

from sqlalchemy import select, func, and_, or_, cast, Integer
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
    BidHistoryItem,
)

from backend.services.bid_status import (
    apply_valid_notice_filter,
    ACTIVE_NOTICE_TYPES,
    CANCELLED_NOTICE_TYPE,
)


def build_bid_query():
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
    return BidSummary.model_validate(row[0]).model_copy(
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
    match: str = "or",
    min_budget: int | None = None,
    max_budget: int | None = None,
    organization: str | None = None,
    category_id: int | None = None,
    status: str = "all",
    sort: str = "latest",
    deadline_from: datetime | None = None,
    deadline_to: datetime | None = None,
) -> BidListResponse:

    query = apply_valid_notice_filter(
        build_bid_query()
    )
    now = datetime.now(timezone.utc)

    # 다중 키워드 검색
    if keyword:
        keywords = list(dict.fromkeys(
            word.strip()
            for word in keyword.split(",")
            if word.strip()
        ))

        conditions = [
            Bid.title.icontains(word, autoescape=True)
            for word in keywords
        ]

        if conditions:
            query = query.where(
                and_(*conditions)
                if match == "and"
                else or_(*conditions)
            )

    # 사업 예산 필터
    if min_budget is not None:
        query = query.where(Bid.budget >= min_budget)

    if max_budget is not None:
        query = query.where(Bid.budget <= max_budget)

    # 발주기관 검색
    if organization:
        org_ids = select(Organization.id).where(
            Organization.name.icontains(
                organization,
                autoescape=True,
            )
        )

        query = query.where(
            Bid.issuing_org_id.in_(org_ids)
        )

    # 사업 분류 필터
    if category_id is not None:
        query = query.where(
            Bid.category_id == category_id
        )

    # 입찰 기간 기준 상태 필터
    if status == "open":
        query = query.where(
            Bid.bid_end_at > now,
            Bid.bid_start_at <= now,
        )

    elif status == "closed":
        query = query.where(
            Bid.bid_end_at <= now
        )

    elif status == "upcoming":
        query = query.where(
            Bid.bid_start_at > now,
            Bid.bid_end_at > now,
        )

    elif status == "unknown":
        query = query.where(
            or_(
                Bid.bid_end_at.is_(None),
                and_(
                    Bid.bid_end_at > now,
                    Bid.bid_start_at.is_(None),
                ),
            )
        )

    # 입찰 마감일 필터
    if deadline_from is not None:
        query = query.where(
            Bid.bid_end_at >= deadline_from
        )

    if deadline_to is not None:
        query = query.where(
            Bid.bid_end_at <= deadline_to
        )

    # 전체 검색 결과 건수
    count_query = select(func.count()).select_from(
        query.subquery()
    )

    total = db.scalar(count_query) or 0

    # 정렬 기준
    sort_options = {
        "latest": Bid.announced_at.desc().nulls_last(),
        "oldest": Bid.announced_at.asc().nulls_last(),
        "budget_desc": Bid.budget.desc().nulls_last(),
        "budget_asc": Bid.budget.asc().nulls_last(),
        "deadline": Bid.bid_end_at.asc().nulls_last(),
    }

    query = (
        query
        .order_by(
            sort_options[sort],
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

def get_bid_history(
    db: Session,
    bid: Bid,
) -> list[BidHistoryItem]:

    rows = db.scalars(
        select(Bid)
        .where(
            Bid.source == bid.source,
            Bid.notice_no == bid.notice_no,
        )
        .order_by(
            cast(Bid.notice_order, Integer).desc(),
            Bid.id.desc(),
        )
    ).all()

    return [
        BidHistoryItem.model_validate(item)
        for item in rows
    ]


def resolve_notice_status(
    bid_id: int,
    latest: BidHistoryItem,
) -> dict:

    is_latest = bid_id == latest.id

    is_cancelled = (
        latest.notice_type == CANCELLED_NOTICE_TYPE
    )

    is_valid = (
        is_latest
        and latest.notice_type in ACTIVE_NOTICE_TYPES
    )

    return {
        "is_latest": is_latest,
        "is_cancelled": is_cancelled,
        "is_valid": is_valid,
        "latest_bid_id": latest.id,
        "latest_notice_order": latest.notice_order,
        "latest_notice_type": latest.notice_type,
    }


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

    history = get_bid_history(db, bid)

    latest = history[0]

    notice_status = resolve_notice_status(
        bid.id,
        latest,
    )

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

        **notice_status,

        history=history,
    )
