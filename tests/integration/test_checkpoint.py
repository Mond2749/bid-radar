from datetime import datetime, timedelta, timezone

from database.connection import SessionLocal

from database.checkpoint import (
    get_checkpoint,
    get_or_create_initial_start,
    advance_checkpoint,
)


NOW = datetime(
    2026, 12, 13, 1, 0,
    tzinfo=timezone.utc,
)

SOURCE = "TEST_G2B"


def test_initial_checkpoint_missing():

    assert get_checkpoint(SOURCE) is None


def test_initial_anchor_persisted():

    initial = NOW - timedelta(hours=24)

    result = get_or_create_initial_start(
        initial,
        source=SOURCE,
    )

    assert result == initial
    assert get_checkpoint(SOURCE) is None


def test_initial_anchor_reused():

    initial = NOW - timedelta(hours=24)

    get_or_create_initial_start(
        initial,
        source=SOURCE,
    )

    result = get_or_create_initial_start(
        initial + timedelta(hours=1),
        source=SOURCE,
    )

    assert result == initial


def test_checkpoint_advanced():

    get_or_create_initial_start(
        NOW - timedelta(hours=24),
        source=SOURCE,
    )

    with SessionLocal.begin() as session:

        advance_checkpoint(
            session,
            NOW,
            source=SOURCE,
        )

    assert get_checkpoint(SOURCE) == NOW


def test_checkpoint_cannot_move_backward():

    with SessionLocal.begin() as session:

        advance_checkpoint(
            session,
            NOW,
            source=SOURCE,
        )

    with SessionLocal.begin() as session:

        advance_checkpoint(
            session,
            NOW - timedelta(hours=1),
            source=SOURCE,
        )

    assert get_checkpoint(SOURCE) == NOW


def test_checkpoint_can_move_forward():

    with SessionLocal.begin() as session:

        advance_checkpoint(
            session,
            NOW,
            source=SOURCE,
        )

    future = NOW + timedelta(hours=1)

    with SessionLocal.begin() as session:

        advance_checkpoint(
            session,
            future,
            source=SOURCE,
        )

    assert get_checkpoint(SOURCE) == future


def test_checkpoint_transaction_rollback():

    with SessionLocal() as session:

        advance_checkpoint(
            session,
            NOW,
            source=SOURCE,
        )

        session.rollback()

    assert get_checkpoint(SOURCE) is None


def test_initial_anchor_survives_rollback():

    initial = NOW - timedelta(hours=24)

    get_or_create_initial_start(
        initial,
        source=SOURCE,
    )

    with SessionLocal() as session:

        advance_checkpoint(
            session,
            NOW,
            source=SOURCE,
        )

        session.rollback()

    assert get_checkpoint(SOURCE) is None

    assert get_or_create_initial_start(
        NOW,
        source=SOURCE,
    ) == initial