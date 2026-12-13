from datetime import datetime, timezone
from unittest.mock import MagicMock

import pytest

from database import checkpoint


def test_get_checkpoint_missing(monkeypatch):
    session = MagicMock()
    session.get.return_value = None

    factory = MagicMock()
    factory.return_value.__enter__.return_value = session

    monkeypatch.setattr(
        checkpoint,
        "SessionLocal",
        factory,
    )

    assert checkpoint.get_checkpoint() is None


def test_get_checkpoint_existing(monkeypatch):
    expected = datetime(
        2026, 12, 13, 1, 0,
        tzinfo=timezone.utc,
    )

    session = MagicMock()

    session.get.return_value.last_collected_at = (
        expected
    )

    factory = MagicMock()
    factory.return_value.__enter__.return_value = session

    monkeypatch.setattr(
        checkpoint,
        "SessionLocal",
        factory,
    )

    assert checkpoint.get_checkpoint() == expected


def test_checkpoint_rejects_naive_datetime():
    session = MagicMock()

    value = datetime(2026, 12, 13, 10, 0)

    with pytest.raises(ValueError):
        checkpoint.advance_checkpoint(
            session,
            value,
        )

    session.execute.assert_not_called()


def test_checkpoint_executes_upsert():
    session = MagicMock()

    value = datetime(
        2026, 12, 13, 1, 0,
        tzinfo=timezone.utc,
    )

    checkpoint.advance_checkpoint(
        session,
        value,
    )

    session.execute.assert_called_once()