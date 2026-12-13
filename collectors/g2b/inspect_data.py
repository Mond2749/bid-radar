
import json
from datetime import datetime, timedelta

from .client import G2BClient


def main():
    target_date = (
        datetime.now() - timedelta(days=2)
    ).strftime("%Y%m%d")

    client = G2BClient()

    try:
        items, total = client.fetch_page(
            target_date + "0000",
            target_date + "2359",
            page=1,
        )

        print(f"전체 공고 수: {total:,}")

        if not items:
            print("수집된 데이터가 없습니다.")
            return

        sample = items[0]

        print(f"전체 필드 수: {len(sample)}")
        print("=" * 60)

        print(
            json.dumps(
                sample,
                ensure_ascii=False,
                indent=4,
            )
        )

    finally:
        client.close()


if __name__ == "__main__":
    main()