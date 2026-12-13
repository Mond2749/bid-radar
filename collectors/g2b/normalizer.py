import re

from datetime import datetime, timezone, timedelta

KST = timezone(timedelta(hours=9))

MAX_BIGINT = 9223372036854775807

from datetime import datetime, timezone, timedelta

KST = timezone(timedelta(hours=9))


def clean_text(value):
    if value is None:
        return None

    value = str(value).strip()

    return value or None

def validate_required_text(
    value,
    field_name,
    max_length=None,
):
    if not isinstance(value, str):
        raise ValueError(
            f"Invalid {field_name} type"
        )

    value = value.strip()

    if not value:
        raise ValueError(
            f"Missing {field_name}"
        )

    if (
        max_length is not None
        and len(value) > max_length
    ):
        raise ValueError(
            f"Invalid {field_name} length"
        )

    return value


def validate_notice_order(value):

    value = validate_required_text(
        value,
        "notice_order",
        max_length=9,
    )

    if not re.fullmatch(r"[0-9]{1,9}", value):
        raise ValueError(
            "Invalid notice_order format"
        )

    return value

def parse_int(value):

    if value is None:
        return None

    if isinstance(value, bool):
        raise ValueError("Invalid integer type")

    if not isinstance(value, (str, int)):
        raise ValueError("Invalid integer type")

    value = str(value).strip()

    if not value:
        return None

    if not re.fullmatch(
        r"(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)",
        value,
    ):
        raise ValueError(
            "Invalid integer format"
        )

    number = int(value.replace(",", ""))

    if not 0 <= number <= MAX_BIGINT:
        raise ValueError(
            "Integer out of range"
        )

    return number

def parse_datetime(value):
    value = clean_text(value)

    if value is None:
        return None

    result = datetime.fromisoformat(value)

    if result.tzinfo is None:
        result = result.replace(tzinfo=KST)

    return result


def normalize_bid(raw):

    notice_no = validate_required_text(
        raw.get("bidNtceNo"),
        "notice_no",
        max_length=50,
    )

    notice_order = validate_notice_order(
        raw.get("bidNtceOrd")
    )

    title = validate_required_text(
        raw.get("bidNtceNm"),
        "title",
    )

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