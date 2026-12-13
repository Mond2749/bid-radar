from sqlalchemy import select

from database.models import Bid

from backend.services.bid_status import (
    latest_notice_condition,
    apply_valid_notice_filter,
)


def create_bid(
    db,
    notice_no,
    order,
    notice_type,
    source="G2B",
):
    bid = Bid(
        source=source,
        notice_no=notice_no,
        notice_order=order,
        notice_type=notice_type,
        title=f"테스트 공고 {order}",
    )

    db.add(bid)
    db.flush()

    return bid


def get_valid_bids(db):

    return db.scalars(
        apply_valid_notice_filter(
            select(Bid)
        )
    ).all()


def test_registered_notice_visible(db):

    create_bid(
        db,
        "TEST001",
        "000",
        "등록공고",
    )

    assert len(get_valid_bids(db)) == 1


def test_changed_notice_replaces_previous(db):

    create_bid(
        db,
        "TEST001",
        "000",
        "등록공고",
    )

    latest = create_bid(
        db,
        "TEST001",
        "001",
        "변경공고",
    )

    results = get_valid_bids(db)

    assert len(results) == 1
    assert results[0].id == latest.id


def test_cancelled_notice_excluded(db):

    create_bid(
        db,
        "TEST001",
        "000",
        "등록공고",
    )

    create_bid(
        db,
        "TEST001",
        "001",
        "취소공고",
    )

    assert get_valid_bids(db) == []


def test_reannounced_notice_visible(db):

    create_bid(
        db,
        "TEST001",
        "000",
        "등록공고",
    )

    latest = create_bid(
        db,
        "TEST001",
        "001",
        "재공고",
    )

    results = get_valid_bids(db)

    assert len(results) == 1
    assert results[0].id == latest.id


def test_numeric_notice_order(db):

    create_bid(
        db,
        "TEST001",
        "9",
        "등록공고",
    )

    latest = create_bid(
        db,
        "TEST001",
        "10",
        "변경공고",
    )

    results = get_valid_bids(db)

    assert len(results) == 1
    assert results[0].id == latest.id


def test_different_sources_independent(db):

    create_bid(
        db,
        "TEST001",
        "000",
        "등록공고",
        source="G2B",
    )

    create_bid(
        db,
        "TEST001",
        "001",
        "등록공고",
        source="OTHER",
    )

    assert len(get_valid_bids(db)) == 2


def test_unknown_notice_type_excluded(db):

    create_bid(
        db,
        "TEST001",
        "000",
        "알수없는공고",
    )

    assert get_valid_bids(db) == []


def test_latest_cancelled_notice_retained(db):

    create_bid(
        db,
        "TEST001",
        "000",
        "등록공고",
    )

    cancelled = create_bid(
        db,
        "TEST001",
        "001",
        "취소공고",
    )

    results = db.scalars(
        select(Bid).where(
            latest_notice_condition()
        )
    ).all()

    assert len(results) == 1
    assert results[0].id == cancelled.id
    assert results[0].notice_type == "취소공고"


def test_different_notice_numbers_independent(db):

    create_bid(
        db,
        "TEST001",
        "000",
        "등록공고",
    )

    create_bid(
        db,
        "TEST002",
        "001",
        "변경공고",
    )

    assert len(get_valid_bids(db)) == 2