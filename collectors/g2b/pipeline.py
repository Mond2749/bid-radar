
from datetime import datetime, timedelta, timezone

from database.connection import SessionLocal
from database.models import CollectionLog
from database.repository import save_bid

from .collector import collect_bids


KST = timezone(timedelta(hours=9))


def run_pipeline(start_date, end_date):
    with SessionLocal.begin() as session:
        log = CollectionLog(
            source="G2B",
            status="running",
        )

        session.add(log)
        session.flush()

        collection_id = log.id

    total = 0
    inserted = 0
    updated = 0
    failed = 0

    try:
        bids = collect_bids(start_date, end_date)
        total = len(bids)

        print(f"Collected: {total:,}")

        with SessionLocal.begin() as session:
            for index, raw in enumerate(bids, start=1):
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
                    print(f"Processed: {index:,}/{total:,}")

            log = session.get(
                CollectionLog,
                collection_id,
            )

            log.status = (
                "partial_success" if failed else "success"
            )

            log.total_count = total
            log.inserted_count = inserted
            log.updated_count = updated
            log.failed_count = failed
            log.finished_at = datetime.now(KST)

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
    print(f"Total: {total:,}")
    print(f"Inserted: {inserted:,}")
    print(f"Updated: {updated:,}")
    print(f"Failed: {failed:,}")


if __name__ == "__main__":
    target_date = (
        datetime.now(KST) - timedelta(days=2)
    ).strftime("%Y%m%d")

    run_pipeline(
        target_date + "0000",
        target_date + "2359",
    )