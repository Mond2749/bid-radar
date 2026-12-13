import os
import logging

from datetime import datetime, timedelta, timezone

from apscheduler.schedulers.blocking import (
    BlockingScheduler,
)

from database.checkpoint import (
    get_checkpoint,
    get_or_create_initial_start,
)
from collectors.g2b.pipeline import run_pipeline

from database.collection_lock import collection_lock


KST = timezone(timedelta(hours=9))

INTERVAL_MINUTES = int(
    os.getenv(
        "COLLECTION_INTERVAL_MINUTES",
        "60",
    )
)

OVERLAP_MINUTES = int(
    os.getenv(
        "COLLECTION_OVERLAP_MINUTES",
        "10",
    )
)

INITIAL_LOOKBACK_HOURS = int(
    os.getenv(
        "INITIAL_LOOKBACK_HOURS",
        "24",
    )
)

MAX_WINDOW_HOURS = int(
    os.getenv(
        "COLLECTION_MAX_WINDOW_HOURS",
        "24",
    )
)

MAX_WINDOWS_PER_RUN = int(
    os.getenv(
        "COLLECTION_MAX_WINDOWS_PER_RUN",
        "10",
    )
)


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)

logger = logging.getLogger(
    "bid-radar.scheduler"
)


def validate_config():
    if INTERVAL_MINUTES <= 0:
        raise ValueError("Invalid interval")

    if INITIAL_LOOKBACK_HOURS <= 0:
        raise ValueError("Invalid lookback")

    if not 1 <= MAX_WINDOW_HOURS <= 24:
        raise ValueError("Invalid window size")

    if not 1 <= OVERLAP_MINUTES < MAX_WINDOW_HOURS * 60:
        raise ValueError("Invalid overlap")

    if MAX_WINDOWS_PER_RUN <= 0:
        raise ValueError("Invalid window limit")


def _collect_job():
    target_end = datetime.now(KST).replace(
        second=0,
        microsecond=0,
    )

    try:
        validate_config()

        checkpoint = get_checkpoint()

        if checkpoint is None:
            initial_start = target_end - timedelta(
                hours=INITIAL_LOOKBACK_HOURS
            )

            cursor = get_or_create_initial_start(
                initial_start
            ).astimezone(KST)

            logger.info(
                "Initial collection anchor: %s",
                cursor.isoformat(),
            )

        else:
            cursor = (
                checkpoint.astimezone(KST)
                - timedelta(
                    minutes=OVERLAP_MINUTES
                )
            )

        windows = 0

        while (
            cursor < target_end
            and windows < MAX_WINDOWS_PER_RUN
        ):
            window_end = min(
                cursor + timedelta(
                    hours=MAX_WINDOW_HOURS
                ),
                target_end,
            )

            start_date = cursor.strftime(
                "%Y%m%d%H%M"
            )

            end_date = window_end.strftime(
                "%Y%m%d%H%M"
            )

            logger.info(
                "Collecting: %s ~ %s",
                start_date,
                end_date,
            )

            result = run_pipeline(
                start_date,
                end_date,
                update_checkpoint=True,
            )

            windows += 1

            if result["status"] != "success":
                logger.warning(
                    "Collection incomplete. "
                    "Checkpoint preserved."
                )

                return

            logger.info(
                "Checkpoint advanced: %s",
                end_date,
            )

            if window_end >= target_end:
                break

            cursor = window_end - timedelta(
                minutes=OVERLAP_MINUTES
            )

        logger.info(
            "Collection job finished. "
            "Windows processed: %s",
            windows,
        )

        if windows >= MAX_WINDOWS_PER_RUN:
            logger.info(
                "Window limit reached. "
                "Remaining backlog will be "
                "checked next run."
            )

    except Exception as exc:
        logger.error(
            "Collection job failed: %s",
            type(exc).__name__,
        )

def collect_job():

    try:
        with collection_lock() as acquired:

            if not acquired:
                logger.info(
                    "Collection already running. "
                    "Skipping this job."
                )

                return

            logger.info(
                "Collection lock acquired"
            )

            _collect_job()

        logger.info(
            "Collection lock released"
        )

    except Exception as exc:
        logger.error(
            "Collection lock operation failed: %s",
            type(exc).__name__,
        )

def main():
    validate_config()

    scheduler = BlockingScheduler(
        timezone=KST
    )

    scheduler.add_job(
        collect_job,
        trigger="interval",
        minutes=INTERVAL_MINUTES,
        id="g2b_collection",
        max_instances=1,
        coalesce=True,
        misfire_grace_time=300,
        next_run_time=datetime.now(KST),
    )

    logger.info(
        "Bid Radar Scheduler started"
    )

    logger.info(
        "Collection interval: %s minutes",
        INTERVAL_MINUTES,
    )

    try:
        scheduler.start()

    except (KeyboardInterrupt, SystemExit):
        logger.info("Scheduler stopped")


if __name__ == "__main__":
    main()