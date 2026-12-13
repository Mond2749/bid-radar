from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest

from database.models import (
    Bid,
    Organization,
    BidCategory,
)

import backend.services.statistics_service as statistics_service

from backend.services.statistics_service import (
    get_statistics,
    get_collection_statistics,
)


KST = ZoneInfo("Asia/Seoul")

FIXED_NOW = datetime(
    2026, 12, 13, 12, 0, 0,
    tzinfo=KST,
)


class FrozenDateTime(datetime):

    @classmethod
    def now(cls, tz=None):

        if tz is None:
            return FIXED_NOW.replace(tzinfo=None)

        return FIXED_NOW.astimezone(tz)


@pytest.fixture(autouse=True)
def freeze_time(monkeypatch):

    monkeypatch.setattr(
        statistics_service,
        "datetime",
        FrozenDateTime,
    )


def create_bid(db, notice_no, **overrides):

    data = {
        "source": "G2B",
        "notice_no": notice_no,
        "notice_order": "000",
        "notice_type": "등록공고",
        "title": "정보보안 시스템 유지보수",
        "budget": 100_000_000,
        "estimated_price": 90_000_000,
        "announced_at": FIXED_NOW - timedelta(days=1),
        "bid_start_at": FIXED_NOW - timedelta(hours=1),
        "bid_end_at": FIXED_NOW + timedelta(days=10),
        "contract_method": "일반경쟁",
        "bid_method": "전자입찰",
        "service_type": "일반용역",
        "notice_url": "https://www.g2b.go.kr/",
    }

    data.update(overrides)

    bid = Bid(**data)

    db.add(bid)
    db.flush()

    return bid


def create_organization(db, code, name):

    organization = Organization(
        code=code,
        name=name,
    )

    db.add(organization)
    db.flush()

    return organization


def create_category(db, code, name):

    category = BidCategory(
        code=code,
        large_name="정보통신",
        middle_name="정보보호",
        name=name,
    )

    db.add(category)
    db.flush()

    return category


# ==================================================
# 1. 빈 데이터 처리
# ==================================================


def test_empty_database_statistics(db):

    result = get_statistics(db)

    assert result.total_bids == 0
    assert result.open_bids == 0
    assert result.closed_bids == 0
    assert result.upcoming_bids == 0
    assert result.unknown_bids == 0

    assert result.today_bids == 0
    assert result.closing_soon_bids == 0

    assert result.total_budget == 0
    assert result.average_budget == 0

    assert result.total_organizations == 0
    assert result.total_categories == 0

    assert result.top_organizations == []
    assert result.top_categories == []

    assert len(result.daily_trend) == 30

    assert all(
        item.count == 0
        for item in result.daily_trend
    )

    assert result.collection.model_dump() == {
        "total_records": 0,
        "valid_notices": 0,
        "cancelled_notices": 0,
        "superseded_notices": 0,
        "unknown_notices": 0,
    }


# ==================================================
# 2. 최신 유효 공고 집계
# ==================================================


def test_only_latest_valid_notices_are_counted(db):

    create_bid(
        db,
        "STAT001",
        notice_order="000",
        budget=100_000_000,
    )

    create_bid(
        db,
        "STAT001",
        notice_order="001",
        notice_type="변경공고",
        budget=200_000_000,
    )

    create_bid(
        db,
        "STAT002",
        notice_order="000",
    )

    create_bid(
        db,
        "STAT002",
        notice_order="001",
        notice_type="취소공고",
    )

    create_bid(
        db,
        "STAT003",
        notice_type="알수없는공고",
    )

    result = get_statistics(db)

    assert result.total_bids == 1
    assert result.total_budget == 200_000_000
    assert result.average_budget == 200_000_000


def test_active_notice_types_and_source_isolation(db):

    create_bid(
        db,
        "STAT001",
        notice_type="등록공고",
    )

    create_bid(
        db,
        "STAT002",
        notice_type="재공고",
    )

    create_bid(
        db,
        "STAT003",
        notice_type="변경공고",
    )

    create_bid(
        db,
        "STAT001",
        source="OTHER",
        notice_order="001",
        notice_type="취소공고",
    )

    result = get_statistics(db)

    assert result.total_bids == 3

    assert result.collection.total_records == 4
    assert result.collection.valid_notices == 3
    assert result.collection.cancelled_notices == 1
    assert result.collection.superseded_notices == 0


# ==================================================
# 3. 공고 상태 집계
# ==================================================


@pytest.fixture
def status_bids(db):

    # 접수 중
    create_bid(
        db,
        "STATUS001",
        bid_start_at=FIXED_NOW - timedelta(days=1),
        bid_end_at=FIXED_NOW + timedelta(days=1),
    )

    # 현재 시각에 접수 시작
    create_bid(
        db,
        "STATUS002",
        bid_start_at=FIXED_NOW,
        bid_end_at=FIXED_NOW + timedelta(days=2),
    )

    # 마감
    create_bid(
        db,
        "STATUS003",
        bid_start_at=FIXED_NOW - timedelta(days=10),
        bid_end_at=FIXED_NOW - timedelta(days=1),
    )

    # 현재 시각에 마감
    create_bid(
        db,
        "STATUS004",
        bid_end_at=FIXED_NOW,
    )

    # 시작일 미확인, 이미 마감
    create_bid(
        db,
        "STATUS005",
        bid_start_at=None,
        bid_end_at=FIXED_NOW - timedelta(days=1),
    )

    # 접수 예정
    create_bid(
        db,
        "STATUS006",
        bid_start_at=FIXED_NOW + timedelta(days=1),
        bid_end_at=FIXED_NOW + timedelta(days=5),
    )

    # 마감일 미확인
    create_bid(
        db,
        "STATUS007",
        bid_end_at=None,
    )

    # 시작일 미확인
    create_bid(
        db,
        "STATUS008",
        bid_start_at=None,
        bid_end_at=FIXED_NOW + timedelta(days=5),
    )


@pytest.mark.parametrize(
    "field,expected",
    [
        ("open_bids", 2),
        ("closed_bids", 3),
        ("upcoming_bids", 1),
        ("unknown_bids", 2),
    ],
)
def test_bid_status_statistics(
    db,
    status_bids,
    field,
    expected,
):

    result = get_statistics(db)

    assert getattr(result, field) == expected

    assert result.total_bids == 8

    assert (
        result.open_bids
        + result.closed_bids
        + result.upcoming_bids
        + result.unknown_bids
    ) == result.total_bids


# ==================================================
# 4. 오늘 등록 공고 - KST 경계값
# ==================================================


def test_today_statistics_uses_korean_timezone(db):

    today_start = FIXED_NOW.replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    tomorrow = today_start + timedelta(days=1)

    # KST 기준 전날 마지막 시각
    create_bid(
        db,
        "TODAY001",
        announced_at=(
            today_start - timedelta(microseconds=1)
        ).astimezone(timezone.utc),
    )

    # KST 기준 오늘 00:00
    create_bid(
        db,
        "TODAY002",
        announced_at=today_start.astimezone(
            timezone.utc
        ),
    )

    # KST 기준 오늘 마지막 시각
    create_bid(
        db,
        "TODAY003",
        announced_at=(
            tomorrow - timedelta(microseconds=1)
        ).astimezone(timezone.utc),
    )

    # KST 기준 다음 날 00:00
    create_bid(
        db,
        "TODAY004",
        announced_at=tomorrow.astimezone(
            timezone.utc
        ),
    )

    create_bid(
        db,
        "TODAY005",
        announced_at=None,
    )

    result = get_statistics(db)

    assert result.total_bids == 5
    assert result.today_bids == 2

    assert result.daily_trend[-1].date == (
        today_start.date().isoformat()
    )

    assert result.daily_trend[-1].count == 2


# ==================================================
# 5. 마감 임박 공고
# ==================================================


def test_closing_soon_statistics(db):

    # 접수 중, 1일 후 마감
    create_bid(
        db,
        "CLOSE001",
        bid_end_at=FIXED_NOW + timedelta(days=1),
    )

    # 정확히 7일 후 마감
    create_bid(
        db,
        "CLOSE002",
        bid_end_at=FIXED_NOW + timedelta(days=7),
    )

    # 7일 초과
    create_bid(
        db,
        "CLOSE003",
        bid_end_at=FIXED_NOW + timedelta(
            days=7,
            seconds=1,
        ),
    )

    # 접수 예정
    create_bid(
        db,
        "CLOSE004",
        bid_start_at=FIXED_NOW + timedelta(days=1),
        bid_end_at=FIXED_NOW + timedelta(days=3),
    )

    # 이미 마감
    create_bid(
        db,
        "CLOSE005",
        bid_end_at=FIXED_NOW,
    )

    # 마감일 미확인
    create_bid(
        db,
        "CLOSE006",
        bid_end_at=None,
    )

    # 시작일 미확인
    create_bid(
        db,
        "CLOSE007",
        bid_start_at=None,
        bid_end_at=FIXED_NOW + timedelta(days=3),
    )

    result = get_statistics(db)

    assert result.closing_soon_bids == 2
    assert result.open_bids == 3


# ==================================================
# 6. 예산 통계
# ==================================================


def test_budget_statistics_exclude_null_values(db):

    create_bid(
        db,
        "BUDGET001",
        budget=100_000_000,
    )

    create_bid(
        db,
        "BUDGET002",
        budget=300_000_000,
    )

    create_bid(
        db,
        "BUDGET003",
        budget=None,
    )

    create_bid(
        db,
        "BUDGET004",
        budget=0,
    )

    create_bid(
        db,
        "BUDGET005",
        budget=900_000_000,
        notice_type="취소공고",
    )

    result = get_statistics(db)

    assert result.total_bids == 4

    assert result.total_budget == 400_000_000

    # NULL 제외, 0원 포함, 소수점 절삭
    assert result.average_budget == 133_333_333


def test_all_unknown_budgets_return_zero(db):

    create_bid(
        db,
        "BUDGET001",
        budget=None,
    )

    create_bid(
        db,
        "BUDGET002",
        budget=None,
    )

    result = get_statistics(db)

    assert result.total_bids == 2
    assert result.total_budget == 0
    assert result.average_budget == 0


# ==================================================
# 7. 발주기관 TOP 10
# ==================================================


def test_organization_ranking_and_limit(db):

    organizations = [
        create_organization(
            db,
            f"ORG{i:03}",
            f"테스트 발주기관 {i}",
        )
        for i in range(12)
    ]

    unused = create_organization(
        db,
        "UNUSED",
        "미사용 기관",
    )

    for i, organization in enumerate(organizations):

        create_bid(
            db,
            f"ORG-BID-{i}",
            issuing_org_id=organization.id,
        )

    # 마지막 기관은 총 3건
    for i in range(2):

        create_bid(
            db,
            f"EXTRA-{i}",
            issuing_org_id=organizations[-1].id,
        )

    # 취소 공고는 순위에 포함하지 않음
    create_bid(
        db,
        "CANCELLED",
        issuing_org_id=unused.id,
        notice_type="취소공고",
    )

    # 수요기관만 존재하는 공고
    create_bid(
        db,
        "DEMAND",
        demand_org_id=unused.id,
    )

    result = get_statistics(db)

    assert result.total_organizations == 12

    assert len(result.top_organizations) == 10

    first = result.top_organizations[0]

    assert first.organization_id == (
        organizations[-1].id
    )

    assert first.organization_name == (
        organizations[-1].name
    )

    assert first.count == 3

    # 동일 건수일 경우 기관 ID 오름차순
    assert [
        item.organization_id
        for item in result.top_organizations[1:]
    ] == [
        organization.id
        for organization in organizations[:9]
    ]

    assert all(
        item.count == 1
        for item in result.top_organizations[1:]
    )


# ==================================================
# 8. 사업 분류 TOP 10
# ==================================================


def test_category_ranking_and_limit(db):

    categories = [
        create_category(
            db,
            f"CAT{i:03}",
            f"사업 분류 {i}",
        )
        for i in range(12)
    ]

    unnamed = create_category(
        db,
        "UNNAMED",
        None,
    )

    unused = create_category(
        db,
        "UNUSED",
        "미사용 분류",
    )

    for i, category in enumerate(categories):

        create_bid(
            db,
            f"CAT-BID-{i}",
            category_id=category.id,
        )

    # 이름이 없는 분류가 최다 공고 보유
    for i in range(3):

        create_bid(
            db,
            f"UNNAMED-{i}",
            category_id=unnamed.id,
        )

    create_bid(
        db,
        "CANCELLED",
        category_id=unused.id,
        notice_type="취소공고",
    )

    create_bid(
        db,
        "NO-CATEGORY",
        category_id=None,
    )

    result = get_statistics(db)

    assert result.total_categories == 13

    assert len(result.top_categories) == 10

    first = result.top_categories[0]

    assert first.category_id == unnamed.id
    assert first.category_name is None
    assert first.count == 3

    assert [
        item.category_id
        for item in result.top_categories[1:]
    ] == [
        category.id
        for category in categories[:9]
    ]

    assert all(
        item.count == 1
        for item in result.top_categories[1:]
    )


# ==================================================
# 9. 최근 30일 등록 추이
# ==================================================


def test_daily_trend_boundaries_and_zero_filling(db):

    today_start = FIXED_NOW.replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    trend_start = today_start - timedelta(days=29)
    tomorrow = today_start + timedelta(days=1)

    # 집계 기간 이전
    create_bid(
        db,
        "TREND001",
        announced_at=(
            trend_start - timedelta(microseconds=1)
        ),
    )

    # 집계 시작 경계
    create_bid(
        db,
        "TREND002",
        announced_at=trend_start,
    )

    # 중간 날짜에 2건
    for i in range(2):

        create_bid(
            db,
            f"MIDDLE-{i}",
            announced_at=(
                trend_start + timedelta(days=10)
            ),
        )

    # 오늘 등록
    create_bid(
        db,
        "TREND003",
        announced_at=FIXED_NOW,
    )

    # 다음 날 등록
    create_bid(
        db,
        "TREND004",
        announced_at=tomorrow,
    )

    # 취소 공고
    create_bid(
        db,
        "TREND005",
        announced_at=FIXED_NOW,
        notice_type="취소공고",
    )

    # 등록일 미확인
    create_bid(
        db,
        "TREND006",
        announced_at=None,
    )

    result = get_statistics(db)

    trend = result.daily_trend

    assert len(trend) == 30

    assert [
        item.date for item in trend
    ] == [
        (
            trend_start + timedelta(days=i)
        ).date().isoformat()
        for i in range(30)
    ]

    expected_counts = [0] * 30

    expected_counts[0] = 1
    expected_counts[10] = 2
    expected_counts[29] = 1

    assert [
        item.count for item in trend
    ] == expected_counts

    assert sum(
        item.count for item in trend
    ) == 4


# ==================================================
# 10. 수집 데이터 상태 집계
# ==================================================


def test_collection_statistics_partition(db):

    # 최신 유효 공고 1건, 이전 차수 1건
    create_bid(
        db,
        "COL001",
        notice_order="000",
    )

    create_bid(
        db,
        "COL001",
        notice_order="001",
        notice_type="변경공고",
    )

    # 최신 취소 공고 1건, 이전 차수 1건
    create_bid(
        db,
        "COL002",
        notice_order="000",
    )

    create_bid(
        db,
        "COL002",
        notice_order="001",
        notice_type="취소공고",
    )

    # 독립적인 유효 공고
    create_bid(
        db,
        "COL003",
        notice_type="재공고",
    )

    # 알 수 없는 공고 유형
    create_bid(
        db,
        "COL004",
        notice_type="알수없는공고",
    )

    # 공고 유형 미확인
    create_bid(
        db,
        "COL005",
        notice_type=None,
    )

    result = get_collection_statistics(db)

    assert result.total_records == 7
    assert result.valid_notices == 2
    assert result.cancelled_notices == 1
    assert result.superseded_notices == 2
    assert result.unknown_notices == 2

    assert (
        result.valid_notices
        + result.cancelled_notices
        + result.superseded_notices
        + result.unknown_notices
    ) == result.total_records

    statistics = get_statistics(db)

    assert statistics.total_bids == 2
    assert statistics.collection == result