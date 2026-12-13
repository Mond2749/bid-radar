from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    Path,
)

from sqlalchemy.orm import Session

from backend.core.dependencies import get_db
from backend.schemas.bid import (
    BidListResponse,
    BidDetail,
)
from backend.services.bid_service import (
    get_bids,
    get_bid_detail,
)


router = APIRouter(
    prefix="/bids",
    tags=["입찰공고"],
)

DBSession = Annotated[Session, Depends(get_db)]


@router.get(
    "",
    response_model=BidListResponse,
    summary="입찰공고 목록 조회",
)
def list_bids(
    db: DBSession,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    keyword: str | None = Query(
        default=None,
        min_length=1,
        max_length=100,
    ),
):
    return get_bids(
        db=db,
        page=page,
        page_size=page_size,
        keyword=keyword,
    )


@router.get(
    "/{bid_id}",
    response_model=BidDetail,
    summary="입찰공고 상세 조회",
)
def retrieve_bid(
    db: DBSession,
    bid_id: int = Path(gt=0),
):
    bid = get_bid_detail(db, bid_id)

    if bid is None:
        raise HTTPException(
            status_code=404,
            detail="입찰공고를 찾을 수 없습니다.",
        )

    return bid