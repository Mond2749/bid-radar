import os

import pytest

from sqlalchemy import text

from database.connection import engine, SessionLocal


TEST_DATABASE = "bid_radar_test"


@pytest.fixture(scope="session", autouse=True)
def verify_test_database():

    if os.getenv("RUN_INTEGRATION_TESTS") != "1":
        pytest.skip(
            "Integration tests are disabled"
        )

    if engine.url.database != TEST_DATABASE:
        pytest.fail(
            "Integration tests require bid_radar_test"
        )

    with engine.connect() as connection:

        database_name = connection.execute(
            text("SELECT current_database()")
        ).scalar_one()

        if database_name != TEST_DATABASE:
            pytest.fail(
                "Unsafe database connection"
            )


@pytest.fixture
def db():

    with SessionLocal() as session:

        try:
            yield session

        finally:
            session.rollback()


@pytest.fixture(autouse=True)
def clean_test_database(verify_test_database):

    def cleanup():

        with engine.begin() as connection:

            database_name = connection.execute(
                text("SELECT current_database()")
            ).scalar_one()

            if database_name != TEST_DATABASE:
                raise RuntimeError(
                    "Unsafe database cleanup"
                )

            connection.execute(
                text(
                    """
                    TRUNCATE TABLE
                        raw_bids,
                        bid_attachments,
                        bids,
                        bid_categories,
                        organizations,
                        collection_logs,
                        collection_checkpoints
                    RESTART IDENTITY
                    """
                )
            )

    cleanup()

    try:
        yield

    finally:
        cleanup()