import pytest

from sqlalchemy import select, func

from database.models import (
    Bid,
    BidAttachment,
    Organization,
    BidCategory,
    RawBid,
    CollectionLog,
)

from database.repository import save_bid


@pytest.fixture
def raw_bid():
    return {
        "bidNtceNo": "TEST20261213001",
        "bidNtceOrd": "000",
        "bidNtceNm": "정보보안 시스템 유지보수",
        "ntceKindNm": "등록공고",
        "asignBdgtAmt": "50000000",
        "presmptPrce": "45000000",
        "bidNtceDt": "2026-12-13 09:00:00",
        "bidBeginDt": "2026-12-13 10:00:00",
        "bidClseDt": "2026-12-20 18:00:00",
        "ntceInsttCd": "TEST001",
        "ntceInsttNm": "테스트 공고기관",
        "dminsttCd": "TEST002",
        "dminsttNm": "테스트 수요기관",
        "pubPrcrmntClsfcNo": "TEST-IT",
        "pubPrcrmntLrgClsfcNm": "정보통신",
        "pubPrcrmntMidClsfcNm": "정보보안",
        "pubPrcrmntClsfcNm": "보안 유지보수",
        "ntceSpecDocUrl1": "https://www.g2b.go.kr/test1.pdf",
        "ntceSpecFileNm1": "과업지시서.pdf",
        "ntceInsttOfclNm": "TEST_PERSON",
        "ntceInsttOfclTelNo": "TEST_PHONE",
        "ntceInsttOfclEmailAdrs": "test@example.com",
        "dminsttOfclEmailAdrs": "test@example.com",
        "exctvNm": "TEST_EXECUTIVE",
    }


@pytest.fixture
def collection_id(db):
    log = CollectionLog(
        source="G2B",
        status="running",
    )

    db.add(log)
    db.flush()

    return log.id


def count_rows(db, model):
    return db.scalar(
        select(func.count()).select_from(model)
    )


def test_insert_bid(db, raw_bid, collection_id):

    result = save_bid(
        db,
        raw_bid,
        collection_id,
    )

    assert result == "inserted"

    bid = db.scalars(select(Bid)).one()

    assert bid.notice_no == raw_bid["bidNtceNo"]
    assert bid.notice_order == "000"
    assert bid.title == raw_bid["bidNtceNm"]
    assert bid.budget == 50000000
    assert bid.estimated_price == 45000000


def test_update_existing_bid(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)

    raw_bid["bidNtceNm"] = "정보보안 시스템 고도화"
    raw_bid["asignBdgtAmt"] = "80000000"

    result = save_bid(
        db,
        raw_bid,
        collection_id,
    )

    assert result == "updated"
    assert count_rows(db, Bid) == 1

    bid = db.scalars(select(Bid)).one()

    assert bid.title == "정보보안 시스템 고도화"
    assert bid.budget == 80000000


def test_duplicate_bid_not_inserted(
    db,
    raw_bid,
    collection_id,
):
    for _ in range(3):
        save_bid(db, raw_bid, collection_id)

    assert count_rows(db, Bid) == 1


def test_different_notice_orders(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)

    raw_bid["bidNtceOrd"] = "001"
    raw_bid["ntceKindNm"] = "변경공고"

    result = save_bid(
        db,
        raw_bid,
        collection_id,
    )

    assert result == "inserted"
    assert count_rows(db, Bid) == 2


def test_organizations_saved(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)

    assert count_rows(db, Organization) == 2

    bid = db.scalars(select(Bid)).one()

    assert bid.issuing_org_id is not None
    assert bid.demand_org_id is not None

    assert bid.issuing_org_id != bid.demand_org_id


def test_organizations_not_duplicated(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)
    save_bid(db, raw_bid, collection_id)

    assert count_rows(db, Organization) == 2


def test_category_saved(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)

    category = db.scalars(
        select(BidCategory)
    ).one()

    bid = db.scalars(select(Bid)).one()

    assert category.code == "TEST-IT"
    assert category.name == "보안 유지보수"
    assert bid.category_id == category.id


def test_attachments_saved(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)

    attachment = db.scalars(
        select(BidAttachment)
    ).one()

    assert attachment.file_sequence == 1
    assert attachment.file_name == "과업지시서.pdf"


def test_attachments_replaced(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)

    raw_bid["ntceSpecDocUrl1"] = (
        "https://www.g2b.go.kr/updated.pdf"
    )

    raw_bid["ntceSpecFileNm1"] = "수정 과업지시서.pdf"

    save_bid(db, raw_bid, collection_id)

    assert count_rows(db, BidAttachment) == 1

    attachment = db.scalars(
        select(BidAttachment)
    ).one()

    assert attachment.file_name == "수정 과업지시서.pdf"


def test_raw_snapshots_preserved(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)
    save_bid(db, raw_bid, collection_id)

    assert count_rows(db, Bid) == 1
    assert count_rows(db, RawBid) == 2


def test_raw_personal_fields_removed(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)

    snapshot = db.scalars(
        select(RawBid)
    ).one()

    excluded = {
        "ntceInsttOfclNm",
        "ntceInsttOfclTelNo",
        "ntceInsttOfclEmailAdrs",
        "dminsttOfclEmailAdrs",
        "exctvNm",
    }

    assert excluded.isdisjoint(
        snapshot.payload.keys()
    )

    assert snapshot.payload["bidNtceNo"] == (
        raw_bid["bidNtceNo"]
    )


def test_invalid_bid_rollback(
    db,
    raw_bid,
    collection_id,
):
    save_bid(db, raw_bid, collection_id)

    invalid = {
        **raw_bid,
        "bidNtceOrd": "INVALID",
    }

    with pytest.raises(ValueError):

        with db.begin_nested():
            save_bid(
                db,
                invalid,
                collection_id,
            )

    assert count_rows(db, Bid) == 1
    assert count_rows(db, RawBid) == 1