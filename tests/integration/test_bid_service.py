from datetime import datetime, timedelta, timezone

import pytest

from database.models import (
    Bid,
    Organization,
    BidCategory,
    BidAttachment,
)

from backend.services.bid_service import (
    get_bids,
    get_bid_detail,
    get_bid_history,
)


def create_bid(db, notice_no, **overrides):
    now = datetime.now(timezone.utc)

    data = {
        "source": "G2B",
        "notice_no": notice_no,
        "notice_order": "000",
        "notice_type": "등록공고",
        "title": "정보보안 시스템 유지보수",
        "budget": 100_000_000,
        "estimated_price": 90_000_000,
        "announced_at": now - timedelta(days=1),
        "bid_start_at": now - timedelta(hours=1),
        "bid_end_at": now + timedelta(days=10),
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


def get_ids(result):
    return [item.id for item in result.items]


# ==================================================
# 1. 기본 조회 및 유효 공고 필터
# ==================================================


def test_get_bids_empty_database(db):
    result = get_bids(db)

    assert result.total == 0
    assert result.page == 1
    assert result.page_size == 20
    assert result.total_pages == 0
    assert result.items == []


def test_get_bids_returns_summary(db):
    bid = create_bid(db, "TEST001")

    result = get_bids(db)

    assert result.total == 1
    assert result.total_pages == 1

    item = result.items[0]

    assert item.id == bid.id
    assert item.source == "G2B"
    assert item.notice_no == "TEST001"
    assert item.notice_order == "000"
    assert item.title == bid.title
    assert item.budget == 100_000_000
    assert item.notice_type == "등록공고"
    assert item.issuing_org_name is None
    assert item.category_name is None


def test_get_bids_returns_only_valid_latest_notices(db):
    create_bid(
        db,
        "TEST001",
        notice_order="000",
    )

    latest = create_bid(
        db,
        "TEST001",
        notice_order="001",
        notice_type="변경공고",
    )

    create_bid(
        db,
        "TEST002",
        notice_order="000",
    )

    create_bid(
        db,
        "TEST002",
        notice_order="001",
        notice_type="취소공고",
    )

    create_bid(
        db,
        "TEST003",
        notice_type="알수없는공고",
    )

    result = get_bids(db)

    assert result.total == 1
    assert get_ids(result) == [latest.id]


# ==================================================
# 2. 키워드 검색
# ==================================================


def test_keyword_search_case_insensitive(db):
    target = create_bid(
        db,
        "TEST001",
        title="SIEM 통합 보안관제 구축",
    )

    create_bid(
        db,
        "TEST002",
        title="사무용 가구 구매",
    )

    result = get_bids(
        db,
        keyword="siem",
    )

    assert get_ids(result) == [target.id]


def test_keyword_or_search(db):
    first = create_bid(
        db,
        "TEST001",
        title="SIEM 구축 사업",
    )

    second = create_bid(
        db,
        "TEST002",
        title="DLP 유지보수 사업",
    )

    create_bid(
        db,
        "TEST003",
        title="일반 사무용품 구매",
    )

    result = get_bids(
        db,
        keyword="SIEM,DLP",
        match="or",
    )

    assert result.total == 2

    assert set(get_ids(result)) == {
        first.id,
        second.id,
    }


def test_keyword_and_search(db):
    target = create_bid(
        db,
        "TEST001",
        title="SIEM DLP 통합 구축",
    )

    create_bid(
        db,
        "TEST002",
        title="SIEM 구축",
    )

    create_bid(
        db,
        "TEST003",
        title="DLP 구축",
    )

    result = get_bids(
        db,
        keyword="SIEM,DLP",
        match="and",
    )

    assert get_ids(result) == [target.id]


def test_keyword_normalization(db):
    target = create_bid(
        db,
        "TEST001",
        title="SIEM 유지보수",
    )

    create_bid(
        db,
        "TEST002",
        title="DLP 구축",
    )

    result = get_bids(
        db,
        keyword=" SIEM , SIEM ,, 유지보수 ",
        match="and",
    )

    assert get_ids(result) == [target.id]

    # 서비스에 직접 빈 키워드가 전달되는 경우
    empty_keyword_result = get_bids(
        db,
        keyword=" , , ",
    )

    assert empty_keyword_result.total == 2


def test_keyword_special_characters_are_literal(db):
    percent = create_bid(
        db,
        "TEST001",
        title="100% 보안 점검",
    )

    underscore = create_bid(
        db,
        "TEST002",
        title="SEC_A 구축",
    )

    create_bid(
        db,
        "TEST003",
        title="1000 보안 점검",
    )

    create_bid(
        db,
        "TEST004",
        title="SECXA 구축",
    )

    percent_result = get_bids(
        db,
        keyword="%",
    )

    underscore_result = get_bids(
        db,
        keyword="_",
    )

    assert get_ids(percent_result) == [
        percent.id
    ]

    assert get_ids(underscore_result) == [
        underscore.id
    ]


# ==================================================
# 3. 사업 예산 필터
# ==================================================


@pytest.fixture
def budget_bids(db):
    low = create_bid(
        db,
        "BUDGET001",
        budget=10_000_000,
    )

    middle = create_bid(
        db,
        "BUDGET002",
        budget=100_000_000,
    )

    high = create_bid(
        db,
        "BUDGET003",
        budget=500_000_000,
    )

    unknown = create_bid(
        db,
        "BUDGET004",
        budget=None,
    )

    return low, middle, high, unknown


def test_minimum_budget_filter(db, budget_bids):
    _, middle, high, _ = budget_bids

    result = get_bids(
        db,
        min_budget=100_000_000,
    )

    assert set(get_ids(result)) == {
        middle.id,
        high.id,
    }


def test_maximum_budget_filter(db, budget_bids):
    low, middle, _, _ = budget_bids

    result = get_bids(
        db,
        max_budget=100_000_000,
    )

    assert set(get_ids(result)) == {
        low.id,
        middle.id,
    }


def test_budget_range_filter(db, budget_bids):
    _, middle, _, _ = budget_bids

    result = get_bids(
        db,
        min_budget=100_000_000,
        max_budget=100_000_000,
    )

    assert get_ids(result) == [middle.id]


# ==================================================
# 4. 발주기관 및 사업 분류
# ==================================================


def test_issuing_organization_filter(db):
    issuing = create_organization(
        db,
        "ORG001",
        "한국정보보호기관",
    )

    demand = create_organization(
        db,
        "ORG002",
        "한국정보통신기관",
    )

    target = create_bid(
        db,
        "TEST001",
        issuing_org_id=issuing.id,
        demand_org_id=demand.id,
    )

    create_bid(
        db,
        "TEST002",
        issuing_org_id=demand.id,
        demand_org_id=issuing.id,
    )

    result = get_bids(
        db,
        organization="정보보호",
    )

    assert get_ids(result) == [target.id]

    item = result.items[0]

    assert item.issuing_org_name == issuing.name
    assert item.demand_org_name == demand.name


def test_category_filter(db):
    security = create_category(
        db,
        "CAT001",
        "정보보안",
    )

    network = create_category(
        db,
        "CAT002",
        "네트워크",
    )

    target = create_bid(
        db,
        "TEST001",
        category_id=security.id,
    )

    create_bid(
        db,
        "TEST002",
        category_id=network.id,
    )

    create_bid(
        db,
        "TEST003",
        category_id=None,
    )

    result = get_bids(
        db,
        category_id=security.id,
    )

    assert get_ids(result) == [target.id]
    assert result.items[0].category_name == "정보보안"


# ==================================================
# 5. 입찰 상태 필터
# ==================================================


@pytest.fixture
def status_bids(db):
    now = datetime.now(timezone.utc)

    opened = create_bid(
        db,
        "STATUS001",
        bid_start_at=now - timedelta(days=1),
        bid_end_at=now + timedelta(days=1),
    )

    closed = create_bid(
        db,
        "STATUS002",
        bid_start_at=now - timedelta(days=10),
        bid_end_at=now - timedelta(days=1),
    )

    upcoming = create_bid(
        db,
        "STATUS003",
        bid_start_at=now + timedelta(days=1),
        bid_end_at=now + timedelta(days=5),
    )

    unknown_end = create_bid(
        db,
        "STATUS004",
        bid_end_at=None,
    )

    unknown_start = create_bid(
        db,
        "STATUS005",
        bid_start_at=None,
        bid_end_at=now + timedelta(days=5),
    )

    closed_unknown_start = create_bid(
        db,
        "STATUS006",
        bid_start_at=None,
        bid_end_at=now - timedelta(days=1),
    )

    return {
        "open": [opened.id],
        "closed": [
            closed.id,
            closed_unknown_start.id,
        ],
        "upcoming": [upcoming.id],
        "unknown": [
            unknown_end.id,
            unknown_start.id,
        ],
    }


@pytest.mark.parametrize(
    "status",
    [
        "open",
        "closed",
        "upcoming",
        "unknown",
    ],
)
def test_bid_status_filter(
    db,
    status_bids,
    status,
):
    result = get_bids(
        db,
        status=status,
    )

    expected = status_bids[status]

    assert result.total == len(expected)

    assert set(get_ids(result)) == set(expected)


# ==================================================
# 6. 마감일 필터
# ==================================================


def test_deadline_range_filter(db):
    now = datetime.now(timezone.utc)

    start = now + timedelta(days=3)
    end = now + timedelta(days=7)

    create_bid(
        db,
        "TEST001",
        bid_end_at=start - timedelta(days=1),
    )

    first = create_bid(
        db,
        "TEST002",
        bid_end_at=start,
    )

    second = create_bid(
        db,
        "TEST003",
        bid_end_at=end,
    )

    create_bid(
        db,
        "TEST004",
        bid_end_at=end + timedelta(days=1),
    )

    create_bid(
        db,
        "TEST005",
        bid_end_at=None,
    )

    result = get_bids(
        db,
        deadline_from=start,
        deadline_to=end,
        sort="deadline",
    )

    assert get_ids(result) == [
        first.id,
        second.id,
    ]


# ==================================================
# 7. 정렬 및 페이지네이션
# ==================================================


def test_all_sort_options(db):
    now = datetime.now(timezone.utc)

    first = create_bid(
        db,
        "SORT001",
        announced_at=now - timedelta(days=3),
        budget=300_000_000,
        bid_end_at=now + timedelta(days=5),
    )

    second = create_bid(
        db,
        "SORT002",
        announced_at=now - timedelta(days=2),
        budget=100_000_000,
        bid_end_at=now + timedelta(days=10),
    )

    third = create_bid(
        db,
        "SORT003",
        announced_at=now - timedelta(days=1),
        budget=200_000_000,
        bid_end_at=now + timedelta(days=3),
    )

    unknown = create_bid(
        db,
        "SORT004",
        announced_at=None,
        budget=None,
        bid_end_at=None,
    )

    expected = {
        "latest": [
            third.id,
            second.id,
            first.id,
            unknown.id,
        ],
        "oldest": [
            first.id,
            second.id,
            third.id,
            unknown.id,
        ],
        "budget_desc": [
            first.id,
            third.id,
            second.id,
            unknown.id,
        ],
        "budget_asc": [
            second.id,
            third.id,
            first.id,
            unknown.id,
        ],
        "deadline": [
            third.id,
            first.id,
            second.id,
            unknown.id,
        ],
    }

    for sort, expected_ids in expected.items():
        result = get_bids(
            db,
            sort=sort,
        )

        assert get_ids(result) == expected_ids


def test_pagination_and_stable_sorting(db):
    now = datetime.now(timezone.utc)

    bids = [
        create_bid(
            db,
            f"PAGE{i:03}",
            announced_at=now,
        )
        for i in range(5)
    ]

    expected_ids = [
        bid.id
        for bid in reversed(bids)
    ]

    first = get_bids(
        db,
        page=1,
        page_size=2,
    )

    second = get_bids(
        db,
        page=2,
        page_size=2,
    )

    third = get_bids(
        db,
        page=3,
        page_size=2,
    )

    outside = get_bids(
        db,
        page=4,
        page_size=2,
    )

    assert first.total == 5
    assert first.total_pages == 3
    assert first.page_size == 2

    assert second.page == 2
    assert third.page == 3

    assert get_ids(first) == expected_ids[:2]
    assert get_ids(second) == expected_ids[2:4]
    assert get_ids(third) == expected_ids[4:]

    assert outside.total == 5
    assert outside.items == []


# ==================================================
# 8. 상세 조회 및 변경 이력
# ==================================================


def test_bid_detail_not_found(db):
    assert get_bid_detail(
        db,
        999999,
    ) is None


def test_bid_detail_returns_metadata_and_attachments(db):
    issuing = create_organization(
        db,
        "ORG001",
        "테스트 발주기관",
    )

    demand = create_organization(
        db,
        "ORG002",
        "테스트 수요기관",
    )

    category = create_category(
        db,
        "CAT001",
        "정보보안",
    )

    bid = create_bid(
        db,
        "DETAIL001",
        issuing_org_id=issuing.id,
        demand_org_id=demand.id,
        category_id=category.id,
    )

    db.add_all([
        BidAttachment(
            bid_id=bid.id,
            file_sequence=2,
            file_name="과업지시서.pdf",
            file_url="https://www.g2b.go.kr/2.pdf",
        ),
        BidAttachment(
            bid_id=bid.id,
            file_sequence=1,
            file_name="제안요청서.pdf",
            file_url="https://www.g2b.go.kr/1.pdf",
        ),
    ])

    db.flush()

    detail = get_bid_detail(
        db,
        bid.id,
    )

    assert detail is not None

    assert detail.id == bid.id
    assert detail.title == bid.title
    assert detail.budget == bid.budget

    assert detail.issuing_org_name == issuing.name
    assert detail.demand_org_name == demand.name
    assert detail.category_name == category.name

    assert detail.bid_method == "전자입찰"
    assert detail.created_at is not None
    assert detail.updated_at is not None

    assert detail.is_latest is True
    assert detail.is_valid is True
    assert detail.is_cancelled is False

    assert detail.latest_bid_id == bid.id
    assert detail.latest_notice_order == "000"

    assert len(detail.attachments) == 2

    assert [
        item.file_sequence
        for item in detail.attachments
    ] == [1, 2]

    assert detail.attachments[0].file_name == (
        "제안요청서.pdf"
    )

    assert detail.attachments[0].file_url == (
        "https://www.g2b.go.kr/1.pdf"
    )

    assert len(detail.history) == 1


def test_bid_history_numeric_order_and_source_isolation(db):
    first = create_bid(
        db,
        "HISTORY001",
        notice_order="1",
    )

    second = create_bid(
        db,
        "HISTORY001",
        notice_order="9",
        notice_type="변경공고",
    )

    latest = create_bid(
        db,
        "HISTORY001",
        notice_order="10",
        notice_type="변경공고",
    )

    create_bid(
        db,
        "HISTORY001",
        notice_order="11",
        source="OTHER",
    )

    create_bid(
        db,
        "HISTORY002",
        notice_order="12",
    )

    history = get_bid_history(
        db,
        first,
    )

    assert [
        item.id for item in history
    ] == [
        latest.id,
        second.id,
        first.id,
    ]

    assert [
        item.notice_order
        for item in history
    ] == ["10", "9", "1"]


def test_bid_detail_superseded_notice(db):
    previous = create_bid(
        db,
        "DETAIL001",
        notice_order="000",
    )

    latest = create_bid(
        db,
        "DETAIL001",
        notice_order="001",
        notice_type="변경공고",
    )

    detail = get_bid_detail(
        db,
        previous.id,
    )

    assert detail is not None
    assert detail.is_latest is False
    assert detail.is_valid is False
    assert detail.is_cancelled is False

    assert detail.latest_bid_id == latest.id
    assert detail.latest_notice_order == "001"
    assert detail.latest_notice_type == "변경공고"

    assert len(detail.history) == 2
    assert detail.attachments == []

    latest_detail = get_bid_detail(
        db,
        latest.id,
    )

    assert latest_detail.is_latest is True
    assert latest_detail.is_valid is True


def test_bid_detail_cancelled_notice(db):
    previous = create_bid(
        db,
        "DETAIL001",
        notice_order="000",
    )

    cancelled = create_bid(
        db,
        "DETAIL001",
        notice_order="001",
        notice_type="취소공고",
    )

    previous_detail = get_bid_detail(
        db,
        previous.id,
    )

    cancelled_detail = get_bid_detail(
        db,
        cancelled.id,
    )

    assert previous_detail.is_latest is False
    assert previous_detail.is_cancelled is True
    assert previous_detail.is_valid is False

    assert cancelled_detail.is_latest is True
    assert cancelled_detail.is_cancelled is True
    assert cancelled_detail.is_valid is False

    assert previous_detail.latest_bid_id == (
        cancelled.id
    )

    assert cancelled_detail.latest_notice_type == (
        "취소공고"
    )

    assert get_bids(db).total == 0