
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
    """나라장터 API 호출 오류."""


class G2BClient:

    def __init__(self):
        self.session = requests.Session()

        retry = Retry(
            total=MAX_RETRIES,
            backoff_factor=1,
            status_forcelist=[429, 500, 502, 503, 504],
            allowed_methods=["GET"],
            respect_retry_after_header=True,
        )

        adapter = HTTPAdapter(max_retries=retry)
        self.session.mount("https://", adapter)

    def fetch_page(self, start_date, end_date, page=1):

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

        result = data.get("response", {})
        header = result.get("header", {})
        body = result.get("body", {})

        code = str(header.get("resultCode"))

        if code not in ("00", "0"):
            raise G2BAPIError(
                f"API result code: {code}"
            )

        items = body.get("items") or []

        if isinstance(items, dict):
            items = items.get("item") or []

        if isinstance(items, dict):
            items = [items]

        total_count = int(body.get("totalCount", 0))

        logger.info(
            "Page=%s, Items=%s, Total=%s",
            page,
            len(items),
            total_count,
        )

        return items, total_count

    def close(self):
        self.session.close()