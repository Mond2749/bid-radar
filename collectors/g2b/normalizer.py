
from datetime import datetime, timezone, timedelta

KST = timezone(timedelta(hours=9))


def clean_text(value):
    if value is None:
        return None

    value = str(value).strip()

    return value or None


def parse_int(value):
    value = clean_text(value)

    if value is None:
        return None

    return int(value.replace(",", ""))


def parse_datetime(value):
    value = clean_text(value)

    if value is None:
        return None

    result = datetime.fromisoformat(value)

    if result.tzinfo is None:
        result = result.replace(tzinfo=KST)

    return result


def normalize_bid(raw):
    notice_no = clean_text(raw.get("bidNtceNo"))
    notice_order = clean_text(raw.get("bidNtceOrd"))
    title = clean_text(raw.get("bidNtceNm"))

    if not all([notice_no, notice_order, title]):
        raise ValueError("Required bid fields are missing")

    return {
        "source": "G2B",
        "notice_no": notice_no,
        "notice_order": notice_order,
        "title": title,

        "notice_type": clean_text(raw.get("ntceKindNm")),
        "contract_method": clean_text(raw.get("cntrctCnclsMthdNm")),
        "bid_method": clean_text(raw.get("bidMethdNm")),
        "service_type": clean_text(raw.get("srvceDivNm")),

        "budget": parse_int(raw.get("asignBdgtAmt")),
        "estimated_price": parse_int(raw.get("presmptPrce")),

        "announced_at": parse_datetime(raw.get("bidNtceDt")),
        "bid_start_at": parse_datetime(raw.get("bidBeginDt")),
        "bid_end_at": parse_datetime(raw.get("bidClseDt")),
        "opening_at": parse_datetime(raw.get("opengDt")),

        "source_updated_at": parse_datetime(
            raw.get("chgDt") or raw.get("rgstDt")
        ),

        "notice_url": clean_text(raw.get("bidNtceDtlUrl")),
    }


def normalize_organization(raw, demand=False):
    prefix = "dminstt" if demand else "ntceInstt"

    return {
        "code": clean_text(raw.get(f"{prefix}Cd")),
        "name": clean_text(raw.get(f"{prefix}Nm")),
    }


def normalize_category(raw):
    return {
        "code": clean_text(raw.get("pubPrcrmntClsfcNo")),
        "large_name": clean_text(raw.get("pubPrcrmntLrgClsfcNm")),
        "middle_name": clean_text(raw.get("pubPrcrmntMidClsfcNm")),
        "name": clean_text(raw.get("pubPrcrmntClsfcNm")),
    }


def normalize_attachments(raw):
    attachments = []

    for sequence in range(1, 11):
        url = clean_text(
            raw.get(f"ntceSpecDocUrl{sequence}")
        )

        if not url:
            continue

        attachments.append({
            "file_sequence": sequence,
            "file_name": clean_text(
                raw.get(f"ntceSpecFileNm{sequence}")
            ),
            "file_url": url,
        })

    return attachments