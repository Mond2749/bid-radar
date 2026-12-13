from datetime import datetime, timedelta, timezone

import pytest

from database.models import (
    Bid,
    Organization,
    BidCategory,
)

from backend.schemas.recommendation import (
    RecommendationRequest,
)

from backend.services.recommendation_service import (
    recommend_bids,
)


def create_bid(db, notice_no, **overrides):

    now = datetime.now(timezone.utc)

    data = {
        "source": "G2B",
        "notice_no": notice_no,
        "notice_order": "000",
        "notice_type": "등록공고",
        "title": "정보보안 SIEM 유지보수",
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


def create_profile(**overrides):

    data = {
        "company_name": "테스트 정보보안 기업",
        "business_keywords": [
            "정보보안",
            "유지보수",
            "보안관제",
        ],
        "technology_keywords": [
            "SIEM",
            "Splunk",
            "QRadar",
        ],
        "min_budget": 10_000_000,
        "max_budget": 500_000_000,
        "preparation_days": 3,
        "min_score": 0,
        "limit": 20,
    }

    data.update(overrides)

    return RecommendationRequest(**data)


def get_item(result, bid_id):

    return next(
        item
        for item in result.items
        if item.bid.id == bid_id
    )


# ==================================================
# 1. 사업 분야 적합도
# ==================================================


def test_single_business_keyword_score(db):

    bid = create_bid(
        db,
        "REC001",
        title="정보보안 사업",
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    item = get_item(result, bid.id)

    assert item.breakdown.business_score == 20

    assert item.matched_business_keywords == [
        "정보보안"
    ]

    assert item.breakdown.technology_score == 0

    assert item.score == 50


def test_business_score_is_capped_at_40(db):

    bid = create_bid(
        db,
        "REC001",
        title="정보보안 보안관제 유지보수 사업",
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    item = get_item(result, bid.id)

    assert item.breakdown.business_score == 40

    assert len(
        item.matched_business_keywords
    ) == 3

    assert item.score == 70


# ==================================================
# 2. 보유 기술 적합도
# ==================================================


def test_single_technology_keyword_score(db):

    bid = create_bid(
        db,
        "REC001",
        title="SIEM 시스템 구축",
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    item = get_item(result, bid.id)

    assert item.breakdown.business_score == 0
    assert item.breakdown.technology_score == 15

    assert item.matched_technology_keywords == [
        "siem"
    ]

    assert item.score == 45


def test_technology_score_is_capped_at_30(db):

    bid = create_bid(
        db,
        "REC001",
        title="SIEM Splunk QRadar 구축",
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    item = get_item(result, bid.id)

    assert item.breakdown.technology_score == 30

    assert item.matched_technology_keywords == [
        "siem",
        "splunk",
        "qradar",
    ]

    assert item.score == 60


# ==================================================
# 3. 사업 예산 적합도
# ==================================================


def test_budget_score_includes_boundary_values(db):

    minimum = create_bid(
        db,
        "REC001",
        budget=10_000_000,
    )

    maximum = create_bid(
        db,
        "REC002",
        budget=500_000_000,
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    for bid in (minimum, maximum):

        item = get_item(result, bid.id)

        assert item.breakdown.budget_score == 20

        assert (
            f"수행 가능 예산: {bid.budget:,}원"
            in item.reasons
        )


def test_budget_outside_range_and_unknown_budget(db):

    below = create_bid(
        db,
        "REC001",
        budget=9_999_999,
    )

    above = create_bid(
        db,
        "REC002",
        budget=500_000_001,
    )

    unknown = create_bid(
        db,
        "REC003",
        budget=None,
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    assert result.total_recommended == 3

    for bid in (below, above):

        item = get_item(result, bid.id)

        assert item.breakdown.budget_score == 0

        assert (
            "수행 가능 예산 범위 초과"
            in item.reasons
        )

    unknown_item = get_item(
        result,
        unknown.id,
    )

    assert unknown_item.breakdown.budget_score == 0

    assert (
        "사업 예산 미확인"
        in unknown_item.reasons
    )


# ==================================================
# 4. 입찰 준비 기간
# ==================================================


def test_sufficient_preparation_days(db):

    now = datetime.now(timezone.utc)

    bid = create_bid(
        db,
        "REC001",
        bid_end_at=now + timedelta(days=5),
    )

    result = recommend_bids(
        db,
        create_profile(preparation_days=3),
    )

    item = get_item(result, bid.id)

    assert item.breakdown.deadline_score == 10

    assert any(
        reason.startswith("입찰 준비 기간 충분:")
        for reason in item.reasons
    )


def test_insufficient_preparation_days(db):

    now = datetime.now(timezone.utc)

    bid = create_bid(
        db,
        "REC001",
        bid_end_at=now + timedelta(hours=12),
    )

    result = recommend_bids(
        db,
        create_profile(preparation_days=3),
    )

    item = get_item(result, bid.id)

    assert item.breakdown.deadline_score == 0

    assert any(
        reason.startswith("입찰 준비 기간 부족:")
        for reason in item.reasons
    )


# ==================================================
# 5. 추천 대상 공고 필터링
# ==================================================


def test_only_latest_valid_notices_are_recommended(db):

    create_bid(
        db,
        "REC001",
        notice_order="000",
    )

    latest = create_bid(
        db,
        "REC001",
        notice_order="001",
        notice_type="변경공고",
    )

    create_bid(
        db,
        "REC002",
        notice_order="000",
    )

    create_bid(
        db,
        "REC002",
        notice_order="001",
        notice_type="취소공고",
    )

    create_bid(
        db,
        "REC003",
        notice_type="알수없는공고",
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    assert result.evaluated_count == 1
    assert result.total_recommended == 1

    assert [
        item.bid.id
        for item in result.items
    ] == [latest.id]


def test_closed_and_unknown_deadlines_are_excluded(db):

    now = datetime.now(timezone.utc)

    valid = create_bid(
        db,
        "REC001",
        bid_end_at=now + timedelta(days=5),
    )

    create_bid(
        db,
        "REC002",
        bid_end_at=now - timedelta(days=1),
    )

    create_bid(
        db,
        "REC003",
        bid_end_at=None,
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    assert result.evaluated_count == 1
    assert result.total_recommended == 1

    assert result.items[0].bid.id == valid.id


# ==================================================
# 6. 최소 추천 점수
# ==================================================


def test_minimum_score_filter_is_inclusive(db):

    high = create_bid(
        db,
        "REC001",
        title="정보보안 유지보수 SIEM Splunk",
    )

    boundary = create_bid(
        db,
        "REC002",
        title="정보보안 유지보수",
    )

    create_bid(
        db,
        "REC003",
        title="정보보안 사업",
    )

    result = recommend_bids(
        db,
        create_profile(min_score=70),
    )

    assert result.evaluated_count == 3
    assert result.total_recommended == 2

    assert [
        item.bid.id
        for item in result.items
    ] == [
        high.id,
        boundary.id,
    ]

    assert [
        item.score
        for item in result.items
    ] == [100, 70]


# ==================================================
# 7. 추천 순위 및 결과 개수
# ==================================================


def test_recommendation_sort_order(db):

    now = datetime.now(timezone.utc)

    low_score = create_bid(
        db,
        "REC001",
        title="정보보안 사업",
        bid_end_at=now + timedelta(days=4),
    )

    later = create_bid(
        db,
        "REC002",
        title="정보보안 유지보수 SIEM Splunk",
        bid_end_at=now + timedelta(days=10),
    )

    early_deadline = now + timedelta(days=5)

    earlier = create_bid(
        db,
        "REC003",
        title="정보보안 유지보수 SIEM Splunk",
        bid_end_at=early_deadline,
    )

    same_deadline = create_bid(
        db,
        "REC004",
        title="정보보안 유지보수 SIEM Splunk",
        bid_end_at=early_deadline,
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    assert [
        item.bid.id
        for item in result.items
    ] == [
        earlier.id,
        same_deadline.id,
        later.id,
        low_score.id,
    ]


def test_recommendation_limit_preserves_total_count(db):

    now = datetime.now(timezone.utc)

    bids = [
        create_bid(
            db,
            f"REC{i:03}",
            title="정보보안 유지보수 SIEM Splunk",
            bid_end_at=now + timedelta(days=10),
        )
        for i in range(5)
    ]

    result = recommend_bids(
        db,
        create_profile(limit=2),
    )

    assert result.evaluated_count == 5
    assert result.total_recommended == 5

    assert len(result.items) == 2

    assert [
        item.bid.id
        for item in result.items
    ] == [
        bids[0].id,
        bids[1].id,
    ]


# ==================================================
# 8. 추천 응답 및 추천 사유
# ==================================================


def test_complete_recommendation_response(db):

    organization = Organization(
        code="ORG001",
        name="테스트 발주기관",
    )

    category = BidCategory(
        code="CAT001",
        large_name="정보통신",
        middle_name="정보보호",
        name="정보보안",
    )

    db.add_all([
        organization,
        category,
    ])

    db.flush()

    bid = create_bid(
        db,
        "REC001",
        title="정보보안 유지보수 SIEM Splunk",
        issuing_org_id=organization.id,
        category_id=category.id,
    )

    profile = create_profile()

    result = recommend_bids(
        db,
        profile,
    )

    assert result.company_name == profile.company_name
    assert result.evaluated_count == 1
    assert result.total_recommended == 1

    item = result.items[0]

    assert item.bid.id == bid.id
    assert item.bid.title == bid.title

    assert item.bid.issuing_org_name == (
        "테스트 발주기관"
    )

    assert item.bid.category_name == "정보보안"

    assert item.score == 100
    assert item.grade == "적극 추천"

    assert item.breakdown.model_dump() == {
        "business_score": 40,
        "technology_score": 30,
        "budget_score": 20,
        "deadline_score": 10,
    }

    assert item.score == sum(
        item.breakdown.model_dump().values()
    )

    assert item.matched_business_keywords == [
        "정보보안",
        "유지보수",
    ]

    assert item.matched_technology_keywords == [
        "siem",
        "splunk",
    ]

    assert len(item.reasons) == 4

    assert (
        "사업 분야 일치: 정보보안, 유지보수"
        in item.reasons
    )

    assert (
        "보유 기술 일치: siem, splunk"
        in item.reasons
    )

    assert (
        "수행 가능 예산: 100,000,000원"
        in item.reasons
    )

    assert any(
        reason.startswith("입찰 준비 기간 충분:")
        for reason in item.reasons
    )


# ==================================================
# 9. 추천 대상 없음
# ==================================================


def test_no_matching_recommendations(db):

    create_bid(
        db,
        "REC001",
        title="도로 정비 사업",
    )

    create_bid(
        db,
        "REC002",
        title="사무용 가구 구매",
    )

    result = recommend_bids(
        db,
        create_profile(),
    )

    assert result.evaluated_count == 0
    assert result.total_recommended == 0
    assert result.items == []