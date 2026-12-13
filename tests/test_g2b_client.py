import pytest

from collectors.g2b.client import (
    G2BAPIError,
    parse_response,
)

from collectors.g2b.config import PAGE_SIZE


def make_response(
    items=None,
    total=0,
    page=1,
):

    return {
        "response": {
            "header": {
                "resultCode": "00",
            },
            "body": {
                "items": items,
                "totalCount": total,
                "pageNo": page,
                "numOfRows": PAGE_SIZE,
            },
        },
    }


def test_empty_response():

    items, total = parse_response(
        make_response(),
        expected_page=1,
    )

    assert items == []
    assert total == 0


def test_valid_response():

    record = {
        "bidNtceNo": "TEST001",
        "bidNtceOrd": "000",
    }

    items, total = parse_response(
        make_response(
            items=[record],
            total=1,
        ),
        expected_page=1,
    )

    assert items == [record]
    assert total == 1


def test_nested_single_record():

    record = {
        "bidNtceNo": "TEST001",
        "bidNtceOrd": "000",
    }

    items, total = parse_response(
        make_response(
            items={"item": record},
            total=1,
        ),
        expected_page=1,
    )

    assert items == [record]
    assert total == 1


def test_missing_total_count():

    data = make_response()

    del data["response"]["body"]["totalCount"]

    with pytest.raises(G2BAPIError):
        parse_response(data, expected_page=1)


@pytest.mark.parametrize(
    "value",
    [-1, "abc", None, True, 1.5],
)
def test_invalid_total_count(value):

    with pytest.raises(G2BAPIError):
        parse_response(
            make_response(total=value),
            expected_page=1,
        )


def test_page_number_mismatch():

    with pytest.raises(G2BAPIError):
        parse_response(
            make_response(page=2),
            expected_page=1,
        )


def test_page_size_mismatch():

    data = make_response()

    data["response"]["body"]["numOfRows"] = (
        PAGE_SIZE + 1
    )

    with pytest.raises(G2BAPIError):
        parse_response(data, expected_page=1)


def test_missing_records():

    with pytest.raises(G2BAPIError):
        parse_response(
            make_response(
                items=[],
                total=10,
            ),
            expected_page=1,
        )


def test_invalid_record_type():

    with pytest.raises(G2BAPIError):
        parse_response(
            make_response(
                items=["invalid"],
                total=1,
            ),
            expected_page=1,
        )


def test_api_error_code():

    data = make_response()

    data["response"]["header"]["resultCode"] = "99"

    with pytest.raises(G2BAPIError):
        parse_response(data, expected_page=1)


@pytest.mark.parametrize(
    "data",
    [None, [], {}, {"response": None}],
)
def test_invalid_response_structure(data):

    with pytest.raises(G2BAPIError):
        parse_response(data, expected_page=1)