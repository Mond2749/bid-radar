
import pytest

from datetime import timedelta

from collectors.g2b.normalizer import (
    clean_text,
    parse_int,
    parse_datetime,
    normalize_bid,
    normalize_organization,
    normalize_category,
    normalize_attachments,
)


@pytest.fixture
def sample_bid():
    return {
        "bidNtceNo": "TEST001",
        "bidNtceOrd": "000",
        "bidNtceNm": "정보보안시스템 유지보수",
        "asignBdgtAmt": "50000000",
        "presmptPrce": "45000000",
        "bidNtceDt": "2026-12-11 09:00:00",
        "bidClseDt": "2026-12-17 10:00:00",
        "ntceInsttCd": "TEST01",
        "ntceInsttNm": "테스트 발주기관",
        "dminsttCd": "TEST02",
        "dminsttNm": "테스트 수요기관",
        "pubPrcrmntClsfcNo": "81111899",
        "pubPrcrmntLrgClsfcNm": "ICT 서비스",
        "pubPrcrmntMidClsfcNm": "운영 및 유지관리",
        "ntceSpecDocUrl1": "https://example.com/test.pdf",
        "ntceSpecFileNm1": "과업지시서.pdf",
    }


@pytest.mark.parametrize(
    "value, expected",
    [
        (None, None),
        ("", None),
        ("   ", None),
        (" ICT 서비스 ", "ICT 서비스"),
        ("000", "000"),
    ],
)
def test_clean_text(value, expected):
    assert clean_text(value) == expected


@pytest.mark.parametrize(
    "value, expected",
    [
        ("50000000", 50000000),
        ("50,000,000", 50000000),
        ("0", 0),
        ("", None),
        (None, None),
    ],
)
def test_parse_int(value, expected):
    assert parse_int(value) == expected


def test_parse_datetime():
    result = parse_datetime("2026-12-11 09:00:00")

    assert result.year == 2026
    assert result.month == 12
    assert result.day == 11
    assert result.utcoffset() == timedelta(hours=9)


def test_empty_datetime():
    assert parse_datetime("") is None


def test_invalid_datetime():
    with pytest.raises(ValueError):
        parse_datetime("invalid-date")


def test_normalize_bid(sample_bid):
    result = normalize_bid(sample_bid)

    assert result["source"] == "G2B"
    assert result["notice_no"] == "TEST001"
    assert result["notice_order"] == "000"
    assert result["title"] == "정보보안시스템 유지보수"
    assert result["budget"] == 50000000
    assert result["estimated_price"] == 45000000


def test_missing_required_field(sample_bid):
    sample_bid.pop("bidNtceNo")

    with pytest.raises(ValueError):
        normalize_bid(sample_bid)


def test_missing_deadline(sample_bid):
    sample_bid["bidClseDt"] = ""

    result = normalize_bid(sample_bid)

    assert result["bid_end_at"] is None


def test_issuing_organization(sample_bid):
    result = normalize_organization(sample_bid)

    assert result["code"] == "TEST01"
    assert result["name"] == "테스트 발주기관"


def test_demand_organization(sample_bid):
    result = normalize_organization(
        sample_bid,
        demand=True,
    )

    assert result["code"] == "TEST02"


def test_normalize_category(sample_bid):
    result = normalize_category(sample_bid)

    assert result["code"] == "81111899"
    assert result["large_name"] == "ICT 서비스"


def test_normalize_attachments(sample_bid):
    result = normalize_attachments(sample_bid)

    assert len(result) == 1
    assert result[0]["file_sequence"] == 1
    assert result[0]["file_name"] == "과업지시서.pdf"


def test_empty_attachments():
    assert normalize_attachments({}) == []

from collectors.g2b.normalizer import (
    validate_notice_order,
    validate_required_text,
)


@pytest.mark.parametrize(
    "value",
    ["000", "001", "999", "123456789"],
)
def test_valid_notice_order(value):
    assert validate_notice_order(value) == value


@pytest.mark.parametrize(
    "value",
    [
        None,
        "",
        "ABC",
        "-001",
        "1.5",
        "1e3",
        "1234567890",
        "１２３",
        True,
        1,
    ],
)
def test_invalid_notice_order(value):

    with pytest.raises(ValueError):
        validate_notice_order(value)


@pytest.mark.parametrize(
    "value",
    [
        "-1000",
        "1e10",
        "100.5",
        "1,00",
        "ABC",
        True,
        1.5,
        "9223372036854775808",
    ],
)
def test_invalid_budget(value):

    with pytest.raises(ValueError):
        parse_int(value)


def test_maximum_budget():

    assert parse_int(
        "9223372036854775807"
    ) == 9223372036854775807


@pytest.mark.parametrize(
    "value",
    [None, "", "   ", True, 123, []],
)
def test_invalid_required_text(value):

    with pytest.raises(ValueError):
        validate_required_text(
            value,
            "notice_no",
        )


def test_required_text_max_length():

    with pytest.raises(ValueError):
        validate_required_text(
            "A" * 51,
            "notice_no",
            max_length=50,
        )