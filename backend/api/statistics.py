from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.core.dependencies import get_db
from backend.schemas.statistics import StatisticsResponse
from backend.services.statistics_service import get_statistics


router = APIRouter(
    prefix="/statistics",
    tags=["통계"],
)

DBSession = Annotated[Session, Depends(get_db)]


@router.get(
    "",
    response_model=StatisticsResponse,
    summary="입찰공고 대시보드 통계",
)
def statistics(db: DBSession):
    return get_statistics(db)