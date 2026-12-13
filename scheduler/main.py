
import os
import logging

from datetime import datetime, timedelta, timezone

from apscheduler.schedulers.blocking import BlockingScheduler
from sqlalchemy import select

from database.connection import SessionLocal
from database.models import CollectionLog
from collectors.g2b.pipeline import run_pipeline


KST = timezone(timedelta(hours=9))

INTERVAL_MINUTES = int(
    os.getenv("COLLECTION_INTERVAL_MINUTES", "60")
)

OVERLAP_MINUTES = int(
    os.getenv("COLLECTION_OVERLAP_MINUTES", "10")
)

INITIAL_LOOKBACK_HOURS = int(
    os.getenv("INITIAL_LOOKBACK_HOURS", "24")
)


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)

logger = logging.getLogger("bid-radar.scheduler")


def get_last_success():
    with SessionLocal() as session:
        stmt = (
            select(CollectionLog.started_at)
            .where(
                CollectionLog.source == "G2B",
                CollectionLog.status == "success",
            )
            .order_by(CollectionLog.started_at.desc())
            .limit(1)
        )

        return session.execute(stmt).scalar_one_or_none()


def collect_job():
    end_time = datetime.now(KST)

    try:
        last_success = get_last_success()

        if last_success is None:
            start_time = end_time - timedelta(
                hours=INITIAL_LOOKBACK_HOURS
            )

        else:
            start_time = (
                last_success.astimezone(KST)
                - timedelta(minutes=OVERLAP_MINUTES)
            )

        if start_time >= end_time:
            logger.warning("Invalid collection window")
            return

        start_date = start_time.strftime("%Y%m%d%H%M")
        end_date = end_time.strftime("%Y%m%d%H%M")

        logger.info(
            "Collection started: %s ~ %s",
            start_date,
            end_date,
        )

        run_pipeline(start_date, end_date)

        logger.info("Collection job finished")

    except Exception as exc:
        logger.error(
            "Collection job failed: %s",
            type(exc).__name__,
        )


def main():
    scheduler = BlockingScheduler(timezone=KST)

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

    logger.info("Bid Radar Scheduler started")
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