import logging

from contextlib import contextmanager
from typing import Iterator

from sqlalchemy import text

from database.connection import engine


logger = logging.getLogger(
    "bid-radar.collection-lock"
)

G2B_COLLECTION_LOCK_ID = 2026121301


@contextmanager
def collection_lock(
    lock_id: int = G2B_COLLECTION_LOCK_ID,
) -> Iterator[bool]:

    with engine.connect() as connection:

        acquired = connection.execute(
            text(
                "SELECT pg_try_advisory_lock(:lock_id)"
            ),
            {"lock_id": lock_id},
        ).scalar_one()

        try:
            connection.commit()

            yield bool(acquired)

        finally:
            if acquired:
                try:
                    released = connection.execute(
                        text(
                            "SELECT pg_advisory_unlock(:lock_id)"
                        ),
                        {"lock_id": lock_id},
                    ).scalar_one()

                    connection.commit()

                    if not released:
                        logger.warning(
                            "Collection lock was not held"
                        )

                except Exception:
                    connection.invalidate()

                    logger.error(
                        "Collection lock release failed"
                    )

                    raise