from datetime import datetime, timedelta, timezone

from database.connection import SessionLocal
from database.models import CollectionLog
from database.repository import save_bid
from database.checkpoint import advance_checkpoint

from .collector import collect_bids


KST = timezone(timedelta(hours=9))


def parse_collection_date(value: str) -> datetime:
    if len(value) != 12 or not value.isdigit():
        raise ValueError(
            "Invalid collection date format"
        )

    return datetime.strptime(
        value,
        "%Y%m%d%H%M",
    ).replace(tzinfo=KST)


def run_pipeline(
    start_date,
    end_date,
    *,
    update_checkpoint=False,
):
    window_start = parse_collection_date(start_date)
    window_end = parse_collection_date(end_date)

    if window_start >= window_end:
        raise ValueError(
            "Invalid collection window"
        )

    with SessionLocal.begin() as session:
        log = CollectionLog(
            source="G2B",
            status="running",
            window_start_at=window_start,
            window_end_at=window_end,
        )

        session.add(log)
        session.flush()

        collection_id = log.id

    total = 0
    inserted = 0
    updated = 0
    failed = 0

    try:
        bids = collect_bids(
            start_date,
            end_date,
        )

        total = len(bids)

        print(f"Collected: {total:,}")

        with SessionLocal.begin() as session:

            for index, raw in enumerate(
                bids,
                start=1,
            ):
                try:
                    with session.begin_nested():
                        result = save_bid(
                            session,
                            raw,
                            collection_id,
                        )

                    if result == "inserted":
                        inserted += 1
                    else:
                        updated += 1

                except Exception as exc:
                    failed += 1

                    print(
                        f"Failed record {index}: "
                        f"{type(exc).__name__}"
                    )

                if index % 100 == 0:
                    print(
                        f"Processed: "
                        f"{index:,}/{total:,}"
                    )

            status = (
                "partial_success"
                if failed
                else "success"
            )

            log = session.get(
                CollectionLog,
                collection_id,
            )

            log.status = status
            log.total_count = total
            log.inserted_count = inserted
            log.updated_count = updated
            log.failed_count = failed
            log.finished_at = datetime.now(KST)

            if update_checkpoint and failed == 0:
                advance_checkpoint(
                    session,
                    window_end,
                )

    except Exception as exc:

        with SessionLocal.begin() as session:
            log = session.get(
                CollectionLog,
                collection_id,
            )

            log.status = "failed"
            log.total_count = total
            log.inserted_count = 0
            log.updated_count = 0
            log.failed_count = total
            log.error_message = type(exc).__name__
            log.finished_at = datetime.now(KST)

        raise

    print("\nCollection completed")
    print(f"Status: {status}")
    print(f"Total: {total:,}")
    print(f"Inserted: {inserted:,}")
    print(f"Updated: {updated:,}")
    print(f"Failed: {failed:,}")

    return {
        "collection_id": collection_id,
        "status": status,
        "total": total,
        "inserted": inserted,
        "updated": updated,
        "failed": failed,
        "checkpoint_updated": (
            update_checkpoint and failed == 0
        ),
    }


if __name__ == "__main__":
    target_date = (
        datetime.now(KST) - timedelta(days=2)
    ).strftime("%Y%m%d")

    run_pipeline(
        target_date + "0000",
        target_date + "2359",
        update_checkpoint=False,
    )