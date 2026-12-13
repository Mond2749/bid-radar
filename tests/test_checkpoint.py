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

def mock_transaction(monkeypatch):
    session = MagicMock()
    factory = MagicMock()

    factory.begin.return_value.__enter__.return_value = (
        session
    )

    monkeypatch.setattr(
        checkpoint,
        "SessionLocal",
        factory,
    )

    return session


def test_create_initial_anchor(monkeypatch):
    value = datetime(
        2026, 12, 12, 1, 0,
        tzinfo=timezone.utc,
    )

    session = mock_transaction(monkeypatch)

    session.get.return_value.initial_start_at = value
    session.get.return_value.last_collected_at = None

    result = checkpoint.get_or_create_initial_start(
        value
    )

    assert result == value

    session.execute.assert_called_once()

    session.get.assert_called_once_with(
        checkpoint.CollectionCheckpoint,
        checkpoint.CHECKPOINT_SOURCE,
        with_for_update=True,
    )


def test_reuse_existing_anchor(monkeypatch):
    existing = datetime(
        2026, 12, 12, 1, 0,
        tzinfo=timezone.utc,
    )

    proposed = datetime(
        2026, 12, 12, 2, 0,
        tzinfo=timezone.utc,
    )

    session = mock_transaction(monkeypatch)

    session.get.return_value.initial_start_at = existing
    session.get.return_value.last_collected_at = None

    result = checkpoint.get_or_create_initial_start(
        proposed
    )

    assert result == existing


def test_initialize_missing_anchor(monkeypatch):
    value = datetime(
        2026, 12, 12, 1, 0,
        tzinfo=timezone.utc,
    )

    session = mock_transaction(monkeypatch)

    record = session.get.return_value
    record.initial_start_at = None
    record.last_collected_at = None

    result = checkpoint.get_or_create_initial_start(
        value
    )

    assert result == value
    assert record.initial_start_at == value


def test_anchor_preserves_existing_checkpoint(monkeypatch):
    collected = datetime(
        2026, 12, 13, 1, 0,
        tzinfo=timezone.utc,
    )

    proposed = datetime(
        2026, 12, 12, 1, 0,
        tzinfo=timezone.utc,
    )

    session = mock_transaction(monkeypatch)

    record = session.get.return_value
    record.initial_start_at = None
    record.last_collected_at = collected

    result = checkpoint.get_or_create_initial_start(
        proposed
    )

    assert result == collected
    assert record.last_collected_at == collected


def test_initial_anchor_rejects_naive_datetime(monkeypatch):
    factory = MagicMock()

    monkeypatch.setattr(
        checkpoint,
        "SessionLocal",
        factory,
    )

    with pytest.raises(ValueError):
        checkpoint.get_or_create_initial_start(
            datetime(2026, 12, 12, 10, 0)
        )

    factory.begin.assert_not_called()


def test_checkpoint_without_success(monkeypatch):
    session = MagicMock()
    session.get.return_value.last_collected_at = None

    factory = MagicMock()
    factory.return_value.__enter__.return_value = session

    monkeypatch.setattr(
        checkpoint,
        "SessionLocal",
        factory,
    )

    assert checkpoint.get_checkpoint() is None