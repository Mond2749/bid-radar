
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]

load_dotenv(BASE_DIR / ".env")

SERVICE_KEY = os.getenv("G2B_SERVICE_KEY")

BASE_URL = (
    "https://apis.data.go.kr/1230000/ad/"
    "BidPublicInfoService02"
)

SERVICE_ENDPOINT = "getBidPblancListInfoServc02"

REQUEST_TIMEOUT = 30
PAGE_SIZE = 100
MAX_RETRIES = 3

if not SERVICE_KEY:
    raise RuntimeError(
        "G2B_SERVICE_KEY is not configured."
    )