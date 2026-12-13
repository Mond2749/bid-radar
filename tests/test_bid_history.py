from unittest.mock import MagicMock

import pytest

from database.models import Bid

from backend.schemas.bid import BidHistoryItem

from backend.services.bid_service import (
    get_bid_history,
    resolve_notice_status,
)


@pytest.mark.parametrize(
    "notice_type,bid_id,is_latest,is_cancelled,is_valid",
    [
        ("등록공고", 2, True, False, True),
        ("재공고", 2, True, False, True),
        ("변경공고", 2, True, False, True),
        ("변경공고", 1, False, False, False),
        ("취소공고", 2, True, True, False),
        ("취소공고", 1, False, True, False),
        (None, 2, True, False, False),
        ("미확인", 2, True, False, False),
    ],
)
def test_notice_status(
    notice_type,
    bid_id,
    is_latest,
    is_cancelled,
    is_valid,
):
    latest = BidHistoryItem(
        id=2,
        notice_order="001",
        notice_type=notice_type,
        title="테스트 입찰공고",
    )

    result = resolve_notice_status(
        bid_id,
        latest,
    )

    assert result["is_latest"] is is_latest
    assert result["is_cancelled"] is is_cancelled
    assert result["is_valid"] is is_valid

    assert result["latest_bid_id"] == 2
    assert result["latest_notice_order"] == "001"
    assert result["latest_notice_type"] == notice_type


def test_get_bid_history():
    db = MagicMock()

    original = Bid(
        id=1,
        source="G2B",
        notice_no="TEST001",
        notice_order="000",
        notice_type="등록공고",
        title="최초 공고",
    )

    cancelled = Bid(
        id=2,
        source="G2B",
        notice_no="TEST001",
        notice_order="001",
        notice_type="취소공고",
        title="취소 공고",
    )

    db.scalars.return_value.all.return_value = [
        cancelled,
        original,
    ]

    result = get_bid_history(db, original)

    assert len(result) == 2

    assert result[0].notice_order == "001"
    assert result[0].notice_type == "취소공고"

    assert result[1].notice_order == "000"
    assert result[1].notice_type == "등록공고"

    db.scalars.assert_called_once()