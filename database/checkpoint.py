from datetime import datetime

from sqlalchemy import func, or_
from sqlalchemy.dialects.postgresql import insert

from database.connection import SessionLocal
from database.models import CollectionCheckpoint


CHECKPOINT_SOURCE = "G2B_SERVICE"


def get_checkpoint(
    source: str = CHECKPOINT_SOURCE,
) -> datetime | None:

    with SessionLocal() as session:
        checkpoint = session.get(
            CollectionCheckpoint,
            source,
        )

        if checkpoint is None:
            return None

        return checkpoint.last_collected_at


def get_or_create_initial_start(
    initial_start: datetime,
    source: str = CHECKPOINT_SOURCE,
) -> datetime:

    if initial_start.utcoffset() is None:
        raise ValueError(
            "Initial start requires timezone"
        )

    with SessionLocal.begin() as session:

        stmt = insert(CollectionCheckpoint).values(
            source=source,
            initial_start_at=initial_start,
            last_collected_at=None,
        )

        stmt = stmt.on_conflict_do_nothing(
            index_elements=["source"],
        )

        session.execute(stmt)

        checkpoint = session.get(
            CollectionCheckpoint,
            source,
            with_for_update=True,
        )

        if checkpoint.initial_start_at is None:
            checkpoint.initial_start_at = (
                checkpoint.last_collected_at
                or initial_start
            )

        return checkpoint.initial_start_at


def advance_checkpoint(
    session,
    collected_at: datetime,
    source: str = CHECKPOINT_SOURCE,
):

    if collected_at.utcoffset() is None:
        raise ValueError(
            "Checkpoint requires timezone"
        )

    stmt = insert(CollectionCheckpoint).values(
        source=source,
        last_collected_at=collected_at,
    )

    stmt = stmt.on_conflict_do_update(
        index_elements=["source"],
        set_={
            "last_collected_at":
                stmt.excluded.last_collected_at,
            "updated_at": func.now(),
        },
        where=or_(
            CollectionCheckpoint.last_collected_at.is_(None),
            CollectionCheckpoint.last_collected_at
            < stmt.excluded.last_collected_at,
        ),
    )

    session.execute(stmt)