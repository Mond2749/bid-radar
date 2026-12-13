from datetime import datetime
from typing import Annotated, Literal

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
    summary="입찰공고 목록 및 상세 검색",
)
def list_bids(
    db: DBSession,

    page: int = Query(default=1, ge=1),

    page_size: int = Query(
        default=20,
        ge=1,
        le=100,
    ),

    keyword: str | None = Query(
        default=None,
        min_length=1,
        max_length=300,
        description="쉼표로 구분한 검색 키워드",
    ),

    match: Literal["and", "or"] = Query(
        default="or",
        description="다중 키워드 검색 조건",
    ),

    min_budget: int | None = Query(
        default=None,
        ge=0,
        le=9223372036854775807,
        description="최소 사업 예산",
    ),

    max_budget: int | None = Query(
        default=None,
        ge=0,
        le=9223372036854775807,
        description="최대 사업 예산",
    ),

    organization: str | None = Query(
        default=None,
        min_length=1,
        max_length=100,
        description="발주기관명",
    ),

    category_id: int | None = Query(
        default=None,
        gt=0,
        le=9223372036854775807,
    ),

    status: Literal[
        "all",
        "open",
        "closed",
        "upcoming",
        "unknown",
    ] = Query(default="all"),

    sort: Literal[
        "latest",
        "oldest",
        "budget_desc",
        "budget_asc",
        "deadline",
    ] = Query(default="latest"),

    deadline_from: datetime | None = Query(
        default=None,
        description="마감일 검색 시작 시각",
    ),

    deadline_to: datetime | None = Query(
        default=None,
        description="마감일 검색 종료 시각",
    ),
):

    if (
        min_budget is not None
        and max_budget is not None
        and min_budget > max_budget
    ):
        raise HTTPException(
            status_code=422,
            detail="최소 예산은 최대 예산보다 클 수 없습니다.",
        )

    for value in (deadline_from, deadline_to):
        if value is not None and value.utcoffset() is None:
            raise HTTPException(
                status_code=422,
                detail="마감일에는 시간대 정보가 필요합니다.",
            )

    if (
        deadline_from is not None
        and deadline_to is not None
        and deadline_from > deadline_to
    ):
        raise HTTPException(
            status_code=422,
            detail="마감일 시작 시각은 종료 시각보다 클 수 없습니다.",
        )

    if keyword is not None:
        words = [
            word.strip()
            for word in keyword.split(",")
            if word.strip()
        ]

        if not words or len(words) > 10:
            raise HTTPException(
                status_code=422,
                detail="검색 키워드는 1~10개까지 입력할 수 있습니다.",
            )

    return get_bids(
        db=db,
        page=page,
        page_size=page_size,
        keyword=keyword,
        match=match,
        min_budget=min_budget,
        max_budget=max_budget,
        organization=organization,
        category_id=category_id,
        status=status,
        sort=sort,
        deadline_from=deadline_from,
        deadline_to=deadline_to,
    )


@router.get(
    "/{bid_id}",
    response_model=BidDetail,
    summary="입찰공고 상세 조회",
)
def retrieve_bid(
    db: DBSession,
    bid_id: int = Path(
        gt=0,
        le=9223372036854775807,
    ),
):
    bid = get_bid_detail(db, bid_id)

    if bid is None:
        raise HTTPException(
            status_code=404,
            detail="입찰공고를 찾을 수 없습니다.",
        )

    return bid