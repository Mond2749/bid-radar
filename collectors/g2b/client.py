import logging

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from .config import (
    BASE_URL,
    SERVICE_ENDPOINT,
    SERVICE_KEY,
    REQUEST_TIMEOUT,
    PAGE_SIZE,
    MAX_RETRIES,
)


logger = logging.getLogger(__name__)


class G2BAPIError(Exception):
    """나라장터 API 호출 및 응답 검증 오류."""


def parse_nonnegative_integer(value, field_name):

    if isinstance(value, bool):
        raise G2BAPIError(
            f"Invalid {field_name}"
        )

    if not isinstance(value, (str, int)):
        raise G2BAPIError(
            f"Invalid {field_name}"
        )

    text = str(value).strip()

    if not text.isascii() or not text.isdigit():
        raise G2BAPIError(
            f"Invalid {field_name}"
        )

    try:
        return int(text)
    except ValueError:
        raise G2BAPIError(
            f"Invalid {field_name}"
        ) from None


def parse_response(data, expected_page):

    if not isinstance(data, dict):
        raise G2BAPIError(
            "Invalid response structure"
        )

    result = data.get("response")

    if not isinstance(result, dict):
        raise G2BAPIError(
            "Missing response object"
        )

    header = result.get("header")

    if not isinstance(header, dict):
        raise G2BAPIError(
            "Missing response header"
        )

    code = str(header.get("resultCode"))

    if code not in ("00", "0"):
        raise G2BAPIError(
            "API returned unsuccessful result code"
        )

    body = result.get("body")

    if not isinstance(body, dict):
        raise G2BAPIError(
            "Missing response body"
        )

    total_count = parse_nonnegative_integer(
        body.get("totalCount"),
        "totalCount",
    )

    if "pageNo" in body:
        response_page = parse_nonnegative_integer(
            body["pageNo"],
            "pageNo",
        )

        if response_page != expected_page:
            raise G2BAPIError(
                "Response page number mismatch"
            )

    if "numOfRows" in body:
        response_page_size = parse_nonnegative_integer(
            body["numOfRows"],
            "numOfRows",
        )

        if response_page_size != PAGE_SIZE:
            raise G2BAPIError(
                "Response page size mismatch"
            )

    items = body.get("items")

    if isinstance(items, dict):
        if "item" not in items and items:
            raise G2BAPIError(
                "Invalid items object"
            )

        items = items.get("item")

    if items is None or items == "":
        items = []

    if isinstance(items, dict):
        items = [items]

    if not isinstance(items, list):
        raise G2BAPIError(
            "Invalid items structure"
        )

    if not all(
        isinstance(item, dict)
        for item in items
    ):
        raise G2BAPIError(
            "Invalid bid record"
        )

    expected_count = min(
        PAGE_SIZE,
        max(
            total_count
            - (expected_page - 1) * PAGE_SIZE,
            0,
        ),
    )

    if len(items) != expected_count:
        raise G2BAPIError(
            "Page item count mismatch"
        )

    return items, total_count


class G2BClient:

    def __init__(self):
        self.session = requests.Session()

        retry = Retry(
            total=MAX_RETRIES,
            backoff_factor=1,
            status_forcelist=[
                429,
                500,
                502,
                503,
                504,
            ],
            allowed_methods=["GET"],
            respect_retry_after_header=True,
        )

        adapter = HTTPAdapter(
            max_retries=retry
        )

        self.session.mount(
            "https://",
            adapter,
        )

    def fetch_page(
        self,
        start_date,
        end_date,
        page=1,
    ):

        if page < 1:
            raise ValueError(
                "Invalid page number"
            )

        url = f"{BASE_URL}/{SERVICE_ENDPOINT}"

        params = {
            "serviceKey": SERVICE_KEY,
            "numOfRows": PAGE_SIZE,
            "pageNo": page,
            "type": "json",
            "inqryDiv": 1,
            "inqryBgnDt": start_date,
            "inqryEndDt": end_date,
        }

        try:
            response = self.session.get(
                url,
                params=params,
                timeout=REQUEST_TIMEOUT,
            )

            response.raise_for_status()

        except requests.RequestException:
            raise G2BAPIError(
                "API connection or HTTP error"
            ) from None

        try:
            data = response.json()

        except ValueError:
            raise G2BAPIError(
                "Invalid JSON response"
            ) from None

        items, total_count = parse_response(
            data,
            expected_page=page,
        )

        logger.info(
            "Page=%s, Items=%s, Total=%s",
            page,
            len(items),
            total_count,
        )

        return items, total_count

    def close(self):
        self.session.close()