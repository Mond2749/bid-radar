import logging

from datetime import datetime, timedelta, timezone

from .client import G2BClient, G2BAPIError
from .config import PAGE_SIZE


logger = logging.getLogger(__name__)

KST = timezone(timedelta(hours=9))


def get_record_key(item):

    notice_no = item.get("bidNtceNo")
    notice_order = item.get("bidNtceOrd")

    if notice_no is None or notice_order is None:
        raise G2BAPIError(
            "Missing bid identifier"
        )

    notice_no = str(notice_no).strip()
    notice_order = str(notice_order).strip()

    if not notice_no or not notice_order:
        raise G2BAPIError(
            "Empty bid identifier"
        )

    return notice_no, notice_order


def append_page(
    all_items,
    seen_keys,
    items,
):

    for item in items:

        key = get_record_key(item)

        if key in seen_keys:
            raise G2BAPIError(
                "Duplicate bid record detected"
            )

        seen_keys.add(key)
        all_items.append(item)


def collect_bids(start_date, end_date):

    client = G2BClient()

    all_items = []
    seen_keys = set()

    try:
        items, total_count = client.fetch_page(
            start_date,
            end_date,
            page=1,
        )

        append_page(
            all_items,
            seen_keys,
            items,
        )

        total_pages = (
            total_count + PAGE_SIZE - 1
        ) // PAGE_SIZE

        logger.info(
            "Total records: %s, Total pages: %s",
            total_count,
            total_pages,
        )

        for page in range(
            2,
            total_pages + 1,
        ):

            items, current_total = client.fetch_page(
                start_date,
                end_date,
                page=page,
            )

            if current_total != total_count:
                raise G2BAPIError(
                    "Total count changed during collection"
                )

            append_page(
                all_items,
                seen_keys,
                items,
            )

        if len(all_items) != total_count:
            raise G2BAPIError(
                "Collected record count mismatch"
            )

        logger.info(
            "Collection validated: %s records",
            len(all_items),
        )

        return all_items

    finally:
        client.close()


def main():

    logging.basicConfig(
        level=logging.INFO,
        format=(
            "%(asctime)s [%(levelname)s] "
            "%(message)s"
        ),
    )

    target_date = (
        datetime.now(KST) - timedelta(days=2)
    ).strftime("%Y%m%d")

    bids = collect_bids(
        target_date + "0000",
        target_date + "2359",
    )

    print("=" * 60)
    print(f"총 수집 건수: {len(bids):,}")
    print("=" * 60)

    for bid in bids[:5]:
        print(
            bid.get("bidNtceNo"),
            bid.get("bidNtceNm"),
        )


if __name__ == "__main__":
    main()