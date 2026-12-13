from unittest.mock import patch

import pytest

from collectors.g2b.client import G2BAPIError

from collectors.g2b.collector import (
    collect_bids,
    get_record_key,
)


START = "202612110000"
END = "202612112359"


def make_record(number, order="000"):

    return {
        "bidNtceNo": f"TEST{number:03d}",
        "bidNtceOrd": order,
    }


@pytest.fixture
def client():

    with patch(
        "collectors.g2b.collector.G2BClient"
    ) as mock:

        with patch(
            "collectors.g2b.collector.PAGE_SIZE",
            2,
        ):

            yield mock.return_value


def test_empty_collection(client):

    client.fetch_page.return_value = ([], 0)

    result = collect_bids(START, END)

    assert result == []

    client.close.assert_called_once()


def test_multiple_pages(client):

    client.fetch_page.side_effect = [
        (
            [make_record(1), make_record(2)],
            3,
        ),
        (
            [make_record(3)],
            3,
        ),
    ]

    result = collect_bids(START, END)

    assert len(result) == 3

    assert client.fetch_page.call_count == 2

    client.close.assert_called_once()


def test_total_count_changed(client):

    client.fetch_page.side_effect = [
        (
            [make_record(1), make_record(2)],
            3,
        ),
        (
            [make_record(3)],
            4,
        ),
    ]

    with pytest.raises(
        G2BAPIError,
        match="Total count changed",
    ):
        collect_bids(START, END)

    client.close.assert_called_once()


def test_duplicate_records(client):

    client.fetch_page.side_effect = [
        (
            [make_record(1), make_record(2)],
            3,
        ),
        (
            [make_record(1)],
            3,
        ),
    ]

    with pytest.raises(
        G2BAPIError,
        match="Duplicate",
    ):
        collect_bids(START, END)

    client.close.assert_called_once()


def test_different_notice_orders(client):

    client.fetch_page.return_value = (
        [
            make_record(1, "000"),
            make_record(1, "001"),
        ],
        2,
    )

    result = collect_bids(START, END)

    assert len(result) == 2


def test_collection_count_mismatch(client):

    client.fetch_page.side_effect = [
        (
            [make_record(1), make_record(2)],
            3,
        ),
        (
            [],
            3,
        ),
    ]

    with pytest.raises(
        G2BAPIError,
        match="Collected record count mismatch",
    ):
        collect_bids(START, END)


def test_api_failure_closes_client(client):

    client.fetch_page.side_effect = G2BAPIError(
        "API failure"
    )

    with pytest.raises(G2BAPIError):
        collect_bids(START, END)

    client.close.assert_called_once()


@pytest.mark.parametrize(
    "record",
    [
        {},
        {"bidNtceNo": "TEST001"},
        {"bidNtceOrd": "000"},
        {
            "bidNtceNo": "",
            "bidNtceOrd": "000",
        },
    ],
)
def test_missing_identifier(record):

    with pytest.raises(G2BAPIError):
        get_record_key(record)