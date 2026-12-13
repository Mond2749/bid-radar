from datetime import datetime, timedelta
from unittest.mock import Mock
from contextlib import nullcontext

import pytest

from scheduler import main as scheduler


NOW = datetime(
    2026, 12, 13, 10, 0,
    tzinfo=scheduler.KST,
)


@pytest.fixture(autouse=True)
def configure_scheduler(monkeypatch):
    clock = Mock()
    clock.now.return_value = NOW

    monkeypatch.setattr(scheduler, "datetime", clock)
    monkeypatch.setattr(scheduler, "INTERVAL_MINUTES", 60)
    monkeypatch.setattr(scheduler, "OVERLAP_MINUTES", 10)
    monkeypatch.setattr(scheduler, "INITIAL_LOOKBACK_HOURS", 24)
    monkeypatch.setattr(scheduler, "MAX_WINDOW_HOURS", 24)
    monkeypatch.setattr(scheduler, "MAX_WINDOWS_PER_RUN", 10)
    monkeypatch.setattr(
        scheduler,
        "get_or_create_initial_start",
        Mock(side_effect=lambda value: value),
    )
    monkeypatch.setattr(
        scheduler,
        "collection_lock",
        lambda: nullcontext(True),
    )


def mock_pipeline(monkeypatch, checkpoint, status="success"):
    monkeypatch.setattr(
        scheduler,
        "get_checkpoint",
        lambda: checkpoint,
    )

    pipeline = Mock(
        return_value={"status": status}
    )

    monkeypatch.setattr(
        scheduler,
        "run_pipeline",
        pipeline,
    )

    return pipeline


def test_initial_collection(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=None,
    )

    scheduler.collect_job()

    pipeline.assert_called_once_with(
        "202612121000",
        "202612131000",
        update_checkpoint=True,
    )


def test_incremental_collection(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=NOW - timedelta(hours=1),
    )

    scheduler.collect_job()

    pipeline.assert_called_once_with(
        "202612130850",
        "202612131000",
        update_checkpoint=True,
    )


def test_partial_success_stops_collection(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=NOW - timedelta(days=3),
        status="partial_success",
    )

    scheduler.collect_job()

    assert pipeline.call_count == 1


def test_collection_exception_stops_job(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=NOW - timedelta(days=3),
    )

    pipeline.side_effect = RuntimeError(
        "API unavailable"
    )

    scheduler.collect_job()

    assert pipeline.call_count == 1


def test_long_outage_recovery(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=NOW - timedelta(days=3),
    )

    scheduler.collect_job()

    assert pipeline.call_count == 4

    calls = pipeline.call_args_list

    assert calls[0].args == (
        "202612100950",
        "202612110950",
    )

    assert calls[-1].args[1] == "202612131000"

    for call in calls:
        assert call.kwargs["update_checkpoint"] is True


def test_maximum_windows(monkeypatch):
    monkeypatch.setattr(
        scheduler,
        "MAX_WINDOWS_PER_RUN",
        2,
    )

    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=NOW - timedelta(days=5),
    )

    scheduler.collect_job()

    assert pipeline.call_count == 2


@pytest.mark.parametrize(
    "setting,value",
    [
        ("INTERVAL_MINUTES", 0),
        ("INITIAL_LOOKBACK_HOURS", 0),
        ("MAX_WINDOW_HOURS", 0),
        ("MAX_WINDOW_HOURS", 25),
        ("OVERLAP_MINUTES", 0),
        ("OVERLAP_MINUTES", 1440),
        ("MAX_WINDOWS_PER_RUN", 0),
    ],
)
def test_invalid_configuration(
    monkeypatch,
    setting,
    value,
):
    monkeypatch.setattr(
        scheduler,
        setting,
        value,
    )

    with pytest.raises(ValueError):
        scheduler.validate_config()

def test_initial_anchor_created(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=None,
    )

    scheduler.collect_job()

    scheduler.get_or_create_initial_start.assert_called_once_with(
        NOW - timedelta(hours=24)
    )

    pipeline.assert_called_once_with(
        "202612121000",
        "202612131000",
        update_checkpoint=True,
    )


def test_initial_failure_recovery(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=None,
    )

    anchor = NOW - timedelta(hours=24)

    anchor_store = Mock(return_value=anchor)

    monkeypatch.setattr(
        scheduler,
        "get_or_create_initial_start",
        anchor_store,
    )

    pipeline.side_effect = RuntimeError(
        "API unavailable"
    )

    scheduler.collect_job()

    pipeline.assert_called_once_with(
        "202612121000",
        "202612131000",
        update_checkpoint=True,
    )

    scheduler.datetime.now.return_value = (
        NOW + timedelta(hours=1)
    )

    pipeline.reset_mock()
    pipeline.side_effect = None
    pipeline.return_value = {"status": "success"}

    scheduler.collect_job()

    assert anchor_store.call_count == 2
    assert pipeline.call_count == 2

    assert pipeline.call_args_list[0].args == (
        "202612121000",
        "202612131000",
    )

    assert pipeline.call_args_list[1].args == (
        "202612130950",
        "202612131100",
    )


def test_existing_anchor_reused(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=None,
    )

    anchor = NOW - timedelta(hours=25)

    monkeypatch.setattr(
        scheduler,
        "get_or_create_initial_start",
        Mock(return_value=anchor),
    )

    scheduler.collect_job()

    assert pipeline.call_count == 2

    assert pipeline.call_args_list[0].args == (
        "202612120900",
        "202612130900",
    )

    assert pipeline.call_args_list[-1].args[1] == (
        "202612131000"
    )


def test_incremental_skips_initial_anchor(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=NOW - timedelta(hours=1),
    )

    scheduler.collect_job()

    scheduler.get_or_create_initial_start.assert_not_called()

    pipeline.assert_called_once_with(
        "202612130850",
        "202612131000",
        update_checkpoint=True,
    )


def test_initial_anchor_failure_stops_job(monkeypatch):
    pipeline = mock_pipeline(
        monkeypatch,
        checkpoint=None,
    )

    monkeypatch.setattr(
        scheduler,
        "get_or_create_initial_start",
        Mock(side_effect=RuntimeError("DB unavailable")),
    )

    scheduler.collect_job()

    pipeline.assert_not_called()

def test_collection_lock_acquired(monkeypatch):

    job = Mock()

    monkeypatch.setattr(
        scheduler,
        "_collect_job",
        job,
    )

    monkeypatch.setattr(
        scheduler,
        "collection_lock",
        lambda: nullcontext(True),
    )

    scheduler.collect_job()

    job.assert_called_once()


def test_collection_lock_unavailable(monkeypatch):

    job = Mock()

    monkeypatch.setattr(
        scheduler,
        "_collect_job",
        job,
    )

    monkeypatch.setattr(
        scheduler,
        "collection_lock",
        lambda: nullcontext(False),
    )

    scheduler.collect_job()

    job.assert_not_called()


def test_collection_lock_error(monkeypatch):

    job = Mock()

    monkeypatch.setattr(
        scheduler,
        "_collect_job",
        job,
    )

    monkeypatch.setattr(
        scheduler,
        "collection_lock",
        Mock(
            side_effect=RuntimeError(
                "Database unavailable"
            )
        ),
    )

    scheduler.collect_job()

    job.assert_not_called()