
import os
from datetime import datetime, timedelta
from pathlib import Path

import requests
from dotenv import load_dotenv

# 프로젝트 루트 경로
BASE_DIR = Path(__file__).resolve().parents[2]

# 환경변수 로드
load_dotenv(BASE_DIR / ".env")

SERVICE_KEY = os.getenv("G2B_SERVICE_KEY")

if not SERVICE_KEY:
    raise SystemExit("API 인증키가 설정되지 않았습니다.")

URL = (
    "https://apis.data.go.kr/1230000/ad/"
    "BidPublicInfoService02/"
    "getBidPblancListInfoServc02"
)

# 최근 2일 전 공고 조회
target_date = (
    datetime.now() - timedelta(days=2)
).strftime("%Y%m%d")

params = {
    "serviceKey": SERVICE_KEY,
    "numOfRows": 10,
    "pageNo": 1,
    "type": "json",
    "inqryDiv": 1,
    "inqryBgnDt": target_date + "0000",
    "inqryEndDt": target_date + "2359",
}

try:
    response = requests.get(
        URL,
        params=params,
        timeout=30,
    )

    print("HTTP Status:", response.status_code)
    response.raise_for_status()

    data = response.json()
    result = data.get("response", {})
    header = result.get("header", {})
    body = result.get("body", {})

    print("Result Code:", header.get("resultCode"))
    print("Result Message:", header.get("resultMsg"))

    if str(header.get("resultCode")) not in ("00", "0"):
        raise SystemExit("API 응답 오류")

    print("Total Count:", body.get("totalCount", 0))
    print("-" * 60)

    items = body.get("items") or []

    if isinstance(items, dict):
        items = items.get("item", [])

    if isinstance(items, dict):
        items = [items]

    for item in items:
        print("공고번호:", item.get("bidNtceNo"))
        print("공고명:", item.get("bidNtceNm"))
        print("공고기관:", item.get("ntceInsttNm"))
        print("수요기관:", item.get("dminsttNm"))
        print("입찰마감:", item.get("bidClseDt"))
        print("-" * 60)

except requests.RequestException:
    print("API 연결 또는 HTTP 응답 오류")

except ValueError:
    print("JSON 응답 변환 실패")