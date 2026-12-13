from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import Session

from database.models import (
    Bid,
    Organization,
    BidCategory,
)

from backend.schemas.statistics import (
    StatisticsResponse,
    OrganizationStatistics,
    CategoryStatistics,
    DailyStatistics,
)


KST = ZoneInfo("Asia/Seoul")


def get_statistics(db: Session) -> StatisticsResponse:

    now = datetime.now(KST)

    today_start = now.replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    tomorrow = today_start + timedelta(days=1)
    seven_days_later = now + timedelta(days=7)
    trend_start = today_start - timedelta(days=29)

    open_condition = and_(
        Bid.bid_start_at <= now,
        Bid.bid_end_at > now,
    )

    closed_condition = Bid.bid_end_at <= now

    upcoming_condition = and_(
        Bid.bid_start_at > now,
        Bid.bid_end_at > now,
    )

    unknown_condition = or_(
        Bid.bid_end_at.is_(None),
        and_(
            Bid.bid_end_at > now,
            Bid.bid_start_at.is_(None),
        ),
    )

    # 전체 공고 통계
    summary = db.execute(
        select(
            func.count(Bid.id).label("total"),

            func.count(Bid.id).filter(
                open_condition
            ).label("open"),

            func.count(Bid.id).filter(
                closed_condition
            ).label("closed"),

            func.count(Bid.id).filter(
                upcoming_condition
            ).label("upcoming"),

            func.count(Bid.id).filter(
                unknown_condition
            ).label("unknown"),

            func.count(Bid.id).filter(
                Bid.announced_at >= today_start,
                Bid.announced_at < tomorrow,
            ).label("today"),

            func.count(Bid.id).filter(
                open_condition,
                Bid.bid_end_at <= seven_days_later,
            ).label("closing_soon"),

            func.coalesce(
                func.sum(Bid.budget), 0
            ).label("total_budget"),

            func.coalesce(
                func.avg(Bid.budget), 0
            ).label("average_budget"),
        )
    ).one()

    # 기관 및 사업 분류 수
    total_organizations = db.scalar(
        select(func.count(Organization.id))
    ) or 0

    total_categories = db.scalar(
        select(func.count(BidCategory.id))
    ) or 0

    # 발주기관 TOP 10
    organization_count = func.count(Bid.id)

    organization_rows = db.execute(
        select(
            Organization.id,
            Organization.name,
            organization_count,
        )
        .join(
            Bid,
            Bid.issuing_org_id == Organization.id,
        )
        .group_by(
            Organization.id,
            Organization.name,
        )
        .order_by(
            organization_count.desc(),
            Organization.id,
        )
        .limit(10)
    ).all()

    # 사업 분류 TOP 10
    category_count = func.count(Bid.id)

    category_rows = db.execute(
        select(
            BidCategory.id,
            BidCategory.name,
            category_count,
        )
        .join(
            Bid,
            Bid.category_id == BidCategory.id,
        )
        .group_by(
            BidCategory.id,
            BidCategory.name,
        )
        .order_by(
            category_count.desc(),
            BidCategory.id,
        )
        .limit(10)
    ).all()

    # 최근 30일 일별 공고 등록 추이
    day = func.date(
        func.timezone(
            "Asia/Seoul",
            Bid.announced_at,
        )
    )

    daily_rows = db.execute(
        select(
            day.label("date"),
            func.count(Bid.id).label("count"),
        )
        .where(
            Bid.announced_at >= trend_start,
            Bid.announced_at < tomorrow,
        )
        .group_by(day)
        .order_by(day)
    ).all()

    daily_counts = {
        str(row.date): row.count
        for row in daily_rows
    }

    daily_trend = []

    for i in range(30):
        date = (
            trend_start + timedelta(days=i)
        ).date().isoformat()

        daily_trend.append(
            DailyStatistics(
                date=date,
                count=daily_counts.get(date, 0),
            )
        )

    return StatisticsResponse(
        total_bids=summary.total,
        open_bids=summary.open,
        closed_bids=summary.closed,
        upcoming_bids=summary.upcoming,
        unknown_bids=summary.unknown,

        today_bids=summary.today,
        closing_soon_bids=summary.closing_soon,

        total_budget=int(summary.total_budget),
        average_budget=int(summary.average_budget),

        total_organizations=total_organizations,
        total_categories=total_categories,

        top_organizations=[
            OrganizationStatistics(
                organization_id=row[0],
                organization_name=row[1],
                count=row[2],
            )
            for row in organization_rows
        ],

        top_categories=[
            CategoryStatistics(
                category_id=row[0],
                category_name=row[1],
                count=row[2],
            )
            for row in category_rows
        ],

        daily_trend=daily_trend,
    )