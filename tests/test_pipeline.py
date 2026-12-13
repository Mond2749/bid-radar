from datetime import timedelta

import pytest

from collectors.g2b.pipeline import (
    parse_collection_date,
    run_pipeline,
)


def test_parse_collection_date():
    result = parse_collection_date("202612130900")

    assert result.year == 2026
    assert result.month == 12
    assert result.day == 13
    assert result.hour == 9
    assert result.minute == 0


def test_parse_collection_date_timezone():
    result = parse_collection_date("202612130900")

    assert result.utcoffset() == timedelta(hours=9)


@pytest.mark.parametrize(
    "value",
    [
        "",
        "20261213",
        "2026-12-13",
        "20261213090000",
        "202613130900",
        "202612320900",
        "202612132500",
        "abcdefghijkl",
    ],
)
def test_invalid_collection_date(value):
    with pytest.raises(ValueError):
        parse_collection_date(value)


@pytest.mark.parametrize(
    "start_date,end_date",
    [
        ("202612131000", "202612130900"),
        ("202612130900", "202612130900"),
    ],
)
def test_invalid_collection_window(
    start_date,
    end_date,
):
    with pytest.raises(ValueError):
        run_pipeline(start_date, end_date)