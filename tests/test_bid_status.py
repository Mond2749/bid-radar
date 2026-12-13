from sqlalchemy import select
from sqlalchemy.dialects import postgresql

from database.models import Bid

from backend.services.bid_status import (
    ACTIVE_NOTICE_TYPES,
    CANCELLED_NOTICE_TYPE,
    latest_notice_condition,
    valid_notice_condition,
    apply_valid_notice_filter,
)


def compile_query(stmt):
    return str(
        stmt.compile(
            dialect=postgresql.dialect(),
            compile_kwargs={
                "literal_binds": True
            },
        )
    )


def test_active_notice_types():
    assert ACTIVE_NOTICE_TYPES == (
        "등록공고",
        "재공고",
        "변경공고",
    )


def test_cancelled_notice_type():
    assert CANCELLED_NOTICE_TYPE == "취소공고"


def test_cancelled_notice_not_active():
    assert (
        CANCELLED_NOTICE_TYPE
        not in ACTIVE_NOTICE_TYPES
    )


def test_latest_notice_condition():
    stmt = select(Bid).where(
        latest_notice_condition()
    )

    sql = compile_query(stmt)

    assert "NOT (EXISTS" in sql
    assert "notice_order" in sql
    assert "notice_no" in sql
    assert "CAST" in sql


def test_valid_notice_condition():
    stmt = select(Bid).where(
        valid_notice_condition()
    )

    sql = compile_query(stmt)

    assert "등록공고" in sql
    assert "재공고" in sql
    assert "변경공고" in sql
    assert "취소공고" not in sql


def test_apply_valid_notice_filter():
    stmt = apply_valid_notice_filter(
        select(Bid)
    )

    sql = compile_query(stmt)

    assert "WHERE" in sql
    assert "EXISTS" in sql
    assert "notice_type IN" in sql


def test_filter_preserves_existing_condition():
    stmt = select(Bid).where(
        Bid.budget >= 10000000
    )

    stmt = apply_valid_notice_filter(stmt)

    sql = compile_query(stmt)

    assert "10000000" in sql
    assert "EXISTS" in sql
    assert "notice_type IN" in sql