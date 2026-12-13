from datetime import datetime, timezone
from unittest.mock import Mock

import pytest

from sqlalchemy import select, func

from collectors.g2b import pipeline

from database.connection import SessionLocal

from database.checkpoint import (
    get_checkpoint,
    advance_checkpoint,
)

from database.models import (
    Bid,
    RawBid,
    CollectionLog,
)


START = "202612120000"
END = "202612122359"

EXPECTED_CHECKPOINT = (
    pipeline.parse_collection_date(END)
)


def make_bid(order="000"):

    return {
        "bidNtceNo": "TEST-PIPELINE-001",
        "bidNtceOrd": order,
        "bidNtceNm": "정보보안 유지보수",
        "ntceKindNm": "등록공고",
        "asignBdgtAmt": "50000000",
    }


def mock_collector(monkeypatch, records):

    monkeypatch.setattr(
        pipeline,
        "collect_bids",
        Mock(return_value=records),
    )


def count_rows(model):

    with SessionLocal() as session:

        return session.scalar(
            select(func.count()).select_from(model)
        )


def test_pipeline_success(monkeypatch):

    mock_collector(
        monkeypatch,
        [make_bid()],
    )

    result = pipeline.run_pipeline(
        START,
        END,
        update_checkpoint=True,
    )

    assert result["status"] == "success"
    assert result["inserted"] == 1
    assert result["failed"] == 0

    assert count_rows(Bid) == 1
    assert count_rows(RawBid) == 1

    assert get_checkpoint() == EXPECTED_CHECKPOINT


def test_pipeline_partial_success(monkeypatch):

    previous = datetime(
        2026, 12, 11, 14, 0,
        tzinfo=timezone.utc,
    )

    with SessionLocal.begin() as session:
        advance_checkpoint(session, previous)

    mock_collector(
        monkeypatch,
        [
            make_bid(),
            make_bid("INVALID"),
        ],
    )

    result = pipeline.run_pipeline(
        START,
        END,
        update_checkpoint=True,
    )

    assert result["status"] == "partial_success"
    assert result["inserted"] == 1
    assert result["failed"] == 1
    assert result["checkpoint_updated"] is False

    assert count_rows(Bid) == 1
    assert count_rows(RawBid) == 1

    assert get_checkpoint() == previous


def test_pipeline_api_failure(monkeypatch):

    monkeypatch.setattr(
        pipeline,
        "collect_bids",
        Mock(side_effect=RuntimeError("API failure")),
    )

    with pytest.raises(RuntimeError):

        pipeline.run_pipeline(
            START,
            END,
            update_checkpoint=True,
        )

    assert get_checkpoint() is None
    assert count_rows(Bid) == 0

    with SessionLocal() as session:

        log = session.scalars(
            select(CollectionLog)
        ).one()

        assert log.status == "failed"
        assert log.error_message == "RuntimeError"


def test_manual_pipeline_preserves_checkpoint(
    monkeypatch,
):
    mock_collector(
        monkeypatch,
        [make_bid()],
    )

    result = pipeline.run_pipeline(
        START,
        END,
        update_checkpoint=False,
    )

    assert result["status"] == "success"
    assert result["checkpoint_updated"] is False
    assert get_checkpoint() is None
    assert count_rows(Bid) == 1


def test_empty_collection_advances_checkpoint(
    monkeypatch,
):
    mock_collector(monkeypatch, [])

    result = pipeline.run_pipeline(
        START,
        END,
        update_checkpoint=True,
    )

    assert result["status"] == "success"
    assert result["total"] == 0
    assert get_checkpoint() == EXPECTED_CHECKPOINT


def test_pipeline_transaction_failure(monkeypatch):

    mock_collector(
        monkeypatch,
        [make_bid()],
    )

    monkeypatch.setattr(
        pipeline,
        "advance_checkpoint",
        Mock(side_effect=RuntimeError("Checkpoint failure")),
    )

    with pytest.raises(RuntimeError):

        pipeline.run_pipeline(
            START,
            END,
            update_checkpoint=True,
        )

    assert count_rows(Bid) == 0
    assert count_rows(RawBid) == 0
    assert get_checkpoint() is None

    with SessionLocal() as session:

        log = session.scalars(
            select(CollectionLog)
        ).one()

        assert log.status == "failed"
        assert log.inserted_count == 0