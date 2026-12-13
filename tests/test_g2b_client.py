import logging
import sys

from unittest.mock import Mock

import pytest
import requests

import collectors.g2b.client as client_module

from collectors.g2b.client import (
    G2BAPIError,
    G2BClient,
    parse_response,
    parse_nonnegative_integer,
)

from collectors.g2b.config import (
    BASE_URL,
    SERVICE_ENDPOINT,
    REQUEST_TIMEOUT,
    PAGE_SIZE,
    MAX_RETRIES,
)


TEST_SERVICE_KEY = "test-only-secret-key"

START_DATE = "202612110000"
END_DATE = "202612112359"


# ==================================================
# 공통 테스트 데이터
# ==================================================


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


def make_record():

    return {
        "bidNtceNo": "TEST001",
        "bidNtceOrd": "000",
    }


@pytest.fixture
def client(monkeypatch):

    monkeypatch.setattr(
        client_module,
        "SERVICE_KEY",
        TEST_SERVICE_KEY,
    )

    instance = G2BClient()

    try:
        yield instance

    finally:
        instance.close()


@pytest.fixture
def mocked_response(client, monkeypatch):

    response = Mock(
        spec=requests.Response
    )

    response.raise_for_status.return_value = None

    response.json.return_value = make_response(
        items=[make_record()],
        total=1,
    )

    request = Mock(
        return_value=response
    )

    monkeypatch.setattr(
        client.session,
        "get",
        request,
    )

    return request, response


# ==================================================
# 1. 기존 응답 검증 테스트
# ==================================================


def test_empty_response():

    items, total = parse_response(
        make_response(),
        expected_page=1,
    )

    assert items == []
    assert total == 0


def test_valid_response():

    record = make_record()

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

    record = make_record()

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
        parse_response(
            data,
            expected_page=1,
        )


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
        parse_response(
            data,
            expected_page=1,
        )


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
        parse_response(
            data,
            expected_page=1,
        )


@pytest.mark.parametrize(
    "data",
    [
        None,
        [],
        {},
        {"response": None},
    ],
)
def test_invalid_response_structure(data):

    with pytest.raises(G2BAPIError):
        parse_response(
            data,
            expected_page=1,
        )


# ==================================================
# 2. 추가 응답 구조 및 경계값 검증
# ==================================================


def test_missing_response_header():

    data = make_response()

    del data["response"]["header"]

    with pytest.raises(
        G2BAPIError,
        match="Missing response header",
    ):
        parse_response(
            data,
            expected_page=1,
        )


def test_missing_response_body():

    data = make_response()

    del data["response"]["body"]

    with pytest.raises(
        G2BAPIError,
        match="Missing response body",
    ):
        parse_response(
            data,
            expected_page=1,
        )


def test_invalid_items_object():

    data = make_response(
        items={"unexpected": []},
    )

    with pytest.raises(
        G2BAPIError,
        match="Invalid items object",
    ):
        parse_response(
            data,
            expected_page=1,
        )


def test_invalid_items_structure():

    data = make_response(
        items=123,
    )

    with pytest.raises(
        G2BAPIError,
        match="Invalid items structure",
    ):
        parse_response(
            data,
            expected_page=1,
        )


@pytest.mark.parametrize(
    "value",
    ["", {}, {"item": None}],
)
def test_empty_items_formats(value):

    items, total = parse_response(
        make_response(items=value),
        expected_page=1,
    )

    assert items == []
    assert total == 0


def test_optional_pagination_fields():

    data = make_response()

    del data["response"]["body"]["pageNo"]
    del data["response"]["body"]["numOfRows"]

    items, total = parse_response(
        data,
        expected_page=1,
    )

    assert items == []
    assert total == 0


def test_numeric_success_code():

    data = make_response()

    data["response"]["header"]["resultCode"] = 0

    items, total = parse_response(
        data,
        expected_page=1,
    )

    assert items == []
    assert total == 0


def test_last_page_record_count():

    record = make_record()

    items, total = parse_response(
        make_response(
            items=[record],
            total=PAGE_SIZE + 1,
            page=2,
        ),
        expected_page=2,
    )

    assert items == [record]
    assert total == PAGE_SIZE + 1


def test_integer_conversion_limit():

    if not hasattr(sys, "set_int_max_str_digits"):
        pytest.skip(
            "Integer conversion limit unavailable"
        )

    original_limit = sys.get_int_max_str_digits()

    try:
        sys.set_int_max_str_digits(640)

        with pytest.raises(
            G2BAPIError,
            match="Invalid totalCount",
        ):
            parse_nonnegative_integer(
                "9" * 641,
                "totalCount",
            )

    finally:
        sys.set_int_max_str_digits(
            original_limit
        )


# ==================================================
# 3. 정상 HTTP 요청
# ==================================================


def test_fetch_page_returns_records(
    client,
    mocked_response,
):

    request, response = mocked_response

    items, total = client.fetch_page(
        START_DATE,
        END_DATE,
    )

    assert items == [make_record()]
    assert total == 1

    request.assert_called_once()

    response.raise_for_status.assert_called_once()

    response.json.assert_called_once()


def test_fetch_page_request_parameters(
    client,
    mocked_response,
):

    request, response = mocked_response

    response.json.return_value = make_response(
        items=[make_record()],
        total=PAGE_SIZE + 1,
        page=2,
    )

    client.fetch_page(
        START_DATE,
        END_DATE,
        page=2,
    )

    request.assert_called_once_with(
        f"{BASE_URL}/{SERVICE_ENDPOINT}",
        params={
            "serviceKey": TEST_SERVICE_KEY,
            "numOfRows": PAGE_SIZE,
            "pageNo": 2,
            "type": "json",
            "inqryDiv": 1,
            "inqryBgnDt": START_DATE,
            "inqryEndDt": END_DATE,
        },
        timeout=REQUEST_TIMEOUT,
    )


@pytest.mark.parametrize(
    "page",
    [0, -1],
)
def test_invalid_page_rejected(
    client,
    mocked_response,
    page,
):

    request, _ = mocked_response

    with pytest.raises(
        ValueError,
        match="Invalid page number",
    ):
        client.fetch_page(
            START_DATE,
            END_DATE,
            page=page,
        )

    request.assert_not_called()


# ==================================================
# 4. HTTP 및 네트워크 예외 처리
# ==================================================


def test_http_error(
    client,
    mocked_response,
):

    _, response = mocked_response

    response.raise_for_status.side_effect = (
        requests.HTTPError(
            "HTTP 503 Service Unavailable"
        )
    )

    with pytest.raises(
        G2BAPIError,
        match="API connection or HTTP error",
    ):
        client.fetch_page(
            START_DATE,
            END_DATE,
        )

    response.json.assert_not_called()


@pytest.mark.parametrize(
    "error_type",
    [
        requests.ConnectionError,
        requests.Timeout,
        requests.exceptions.RetryError,
    ],
)
def test_network_error(
    client,
    mocked_response,
    error_type,
):

    request, _ = mocked_response

    request.side_effect = error_type(
        "Simulated network failure"
    )

    with pytest.raises(
        G2BAPIError,
        match="API connection or HTTP error",
    ):
        client.fetch_page(
            START_DATE,
            END_DATE,
        )


def test_invalid_json_response(
    client,
    mocked_response,
):

    _, response = mocked_response

    response.json.side_effect = ValueError(
        "Invalid JSON"
    )

    with pytest.raises(
        G2BAPIError,
        match="Invalid JSON response",
    ):
        client.fetch_page(
            START_DATE,
            END_DATE,
        )


def test_response_validation_error_propagates(
    client,
    mocked_response,
):

    _, response = mocked_response

    response.json.return_value = {
        "invalid": "response"
    }

    with pytest.raises(
        G2BAPIError,
        match="Missing response object",
    ):
        client.fetch_page(
            START_DATE,
            END_DATE,
        )


# ==================================================
# 5. 인증키 보호 및 로그 검증
# ==================================================


def test_service_key_not_exposed_in_error(
    client,
    mocked_response,
    caplog,
):

    request, _ = mocked_response

    request.side_effect = requests.ConnectionError(
        f"Request failed: serviceKey={TEST_SERVICE_KEY}"
    )

    with pytest.raises(G2BAPIError) as exc_info:

        client.fetch_page(
            START_DATE,
            END_DATE,
        )

    assert TEST_SERVICE_KEY not in str(
        exc_info.value
    )

    assert TEST_SERVICE_KEY not in caplog.text

    assert exc_info.value.__suppress_context__ is True


def test_success_log_does_not_expose_service_key(
    client,
    mocked_response,
    caplog,
):

    with caplog.at_level(
        logging.INFO,
        logger=client_module.__name__,
    ):

        client.fetch_page(
            START_DATE,
            END_DATE,
        )

    assert "Page=1" in caplog.text
    assert "Items=1" in caplog.text
    assert "Total=1" in caplog.text

    assert TEST_SERVICE_KEY not in caplog.text


# ==================================================
# 6. 재시도 정책 검증
# ==================================================


def test_retry_configuration(client):

    adapter = client.session.get_adapter(
        "https://apis.data.go.kr/"
    )

    retry = adapter.max_retries

    assert retry.total == MAX_RETRIES

    assert retry.backoff_factor == 1

    assert set(retry.status_forcelist) == {
        429,
        500,
        502,
        503,
        504,
    }

    assert set(retry.allowed_methods) == {
        "GET"
    }

    assert retry.respect_retry_after_header is True


@pytest.mark.parametrize(
    "status",
    [429, 500, 502, 503, 504],
)
def test_retryable_http_status(
    client,
    status,
):

    retry = client.session.get_adapter(
        "https://apis.data.go.kr/"
    ).max_retries

    assert retry.is_retry(
        method="GET",
        status_code=status,
    )


@pytest.mark.parametrize(
    "status",
    [400, 401, 403, 404],
)
def test_non_retryable_http_status(
    client,
    status,
):

    retry = client.session.get_adapter(
        "https://apis.data.go.kr/"
    ).max_retries

    assert not retry.is_retry(
        method="GET",
        status_code=status,
    )


def test_post_request_is_not_retried(client):

    retry = client.session.get_adapter(
        "https://apis.data.go.kr/"
    ).max_retries

    assert not retry.is_retry(
        method="POST",
        status_code=503,
    )


def test_retry_exhaustion(client):

    from urllib3.exceptions import MaxRetryError
    from urllib3.response import HTTPResponse

    retry = client.session.get_adapter(
        "https://apis.data.go.kr/"
    ).max_retries

    response = HTTPResponse(
        status=503,
    )

    for remaining in range(
        MAX_RETRIES - 1,
        -1,
        -1,
    ):

        retry = retry.increment(
            method="GET",
            url="/test",
            response=response,
        )

        assert retry.total == remaining

    with pytest.raises(MaxRetryError):

        retry.increment(
            method="GET",
            url="/test",
            response=response,
        )


# ==================================================
# 7. 세션 종료
# ==================================================


def test_client_close(monkeypatch):

    instance = G2BClient()

    close_mock = Mock(
        wraps=instance.session.close
    )

    monkeypatch.setattr(
        instance.session,
        "close",
        close_mock,
    )

    instance.close()

    close_mock.assert_called_once_with()