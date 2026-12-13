
from collections import Counter
from datetime import datetime, timedelta

from .collector import collect_bids


def main():
    target_date = (
        datetime.now() - timedelta(days=2)
    ).strftime("%Y%m%d")

    bids = collect_bids(
        target_date + "0000",
        target_date + "2359",
    )

    total = len(bids)

    keys = [
        (
            bid.get("bidNtceNo"),
            bid.get("bidNtceOrd"),
        )
        for bid in bids
    ]

    key_counts = Counter(keys)

    invalid_keys = sum(
        1 for no, order in keys
        if not no or not order
    )

    print("\n[1] 데이터 품질")
    print(f"전체 공고: {total:,}")
    print(f"고유 공고: {len(key_counts):,}")
    print(f"중복 건수: {total - len(key_counts):,}")
    print(f"식별자 누락: {invalid_keys:,}")

    categories = Counter(
        bid.get("pubPrcrmntLrgClsfcNm") or "미분류"
        for bid in bids
    )

    print("\n[2] 산업별 공고 분포")

    for name, count in categories.most_common():
        print(f"{name}: {count:,}건")

    print("\n[3] ICT 서비스 세부 분류")

    ict_bids = [
        bid for bid in bids
        if bid.get("pubPrcrmntLrgClsfcNm") == "ICT 서비스"
    ]

    ict_categories = Counter(
        bid.get("pubPrcrmntMidClsfcNm") or "미분류"
        for bid in ict_bids
    )

    for name, count in ict_categories.most_common():
        print(f"{name}: {count:,}건")

    print("\n[4] 주요 필드 누락 현황")

    fields = [
        "bidNtceNo",
        "bidNtceOrd",
        "bidNtceNm",
        "asignBdgtAmt",
        "presmptPrce",
        "bidClseDt",
        "ntceInsttCd",
        "dminsttCd",
        "pubPrcrmntLrgClsfcNm",
        "pubPrcrmntClsfcNo",
        "bidNtceDtlUrl",
    ]

    for field in fields:
        missing = sum(
            1 for bid in bids
            if bid.get(field) in (None, "")
        )

        rate = missing / total * 100 if total else 0

        print(
            f"{field}: "
            f"{missing:,}건 ({rate:.2f}%)"
        )

    print("\n[5] ICT 공고 TOP 10")

    for bid in ict_bids[:10]:
        print(
            bid.get("bidNtceNo"),
            bid.get("bidNtceNm"),
        )


if __name__ == "__main__":
    main()