
import logging
import math
from datetime import datetime, timedelta

from .client import G2BClient
from .config import PAGE_SIZE

logger = logging.getLogger(__name__)


def collect_bids(start_date, end_date):

    client = G2BClient()
    all_items = []

    try:
        items, total_count = client.fetch_page(
            start_date,
            end_date,
            page=1,
        )

        all_items.extend(items)

        total_pages = math.ceil(
            total_count / PAGE_SIZE
        )

        logger.info(
            "Total records: %s, Total pages: %s",
            total_count,
            total_pages,
        )

        for page in range(2, total_pages + 1):

            items, _ = client.fetch_page(
                start_date,
                end_date,
                page=page,
            )

            all_items.extend(items)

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
        datetime.now() - timedelta(days=2)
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