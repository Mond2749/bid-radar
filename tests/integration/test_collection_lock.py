import pytest

from database.collection_lock import collection_lock


TEST_LOCK_ID = 2026121399


def test_lock_acquired():

    with collection_lock(TEST_LOCK_ID) as acquired:

        assert acquired is True


def test_duplicate_lock_blocked():

    with collection_lock(TEST_LOCK_ID) as first:

        assert first is True

        with collection_lock(TEST_LOCK_ID) as second:

            assert second is False


def test_lock_released():

    with collection_lock(TEST_LOCK_ID) as first:

        assert first is True

    with collection_lock(TEST_LOCK_ID) as second:

        assert second is True


def test_lock_released_after_exception():

    with pytest.raises(RuntimeError):

        with collection_lock(TEST_LOCK_ID) as acquired:

            assert acquired is True

            raise RuntimeError(
                "Simulated collection failure"
            )

    with collection_lock(TEST_LOCK_ID) as acquired:

        assert acquired is True


def test_different_locks_independent():

    with collection_lock(TEST_LOCK_ID) as first:

        assert first is True

        with collection_lock(TEST_LOCK_ID + 1) as second:

            assert second is True