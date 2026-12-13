from sqlalchemy import select, exists, cast, Integer
from sqlalchemy.orm import aliased

from database.models import Bid


ACTIVE_NOTICE_TYPES = (
    "등록공고",
    "재공고",
    "변경공고",
)

CANCELLED_NOTICE_TYPE = "취소공고"


def latest_notice_condition():
    newer_bid = aliased(Bid)

    return ~exists(
        select(1)
        .select_from(newer_bid)
        .where(
            newer_bid.source == Bid.source,
            newer_bid.notice_no == Bid.notice_no,
            cast(newer_bid.notice_order, Integer)
            > cast(Bid.notice_order, Integer),
        )
        .correlate(Bid)
    )


def valid_notice_condition():
    return (
        latest_notice_condition()
        & Bid.notice_type.in_(ACTIVE_NOTICE_TYPES)
    )


def apply_valid_notice_filter(stmt):
    return stmt.where(
        valid_notice_condition()
    )