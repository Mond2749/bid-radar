from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.core.dependencies import get_db

from backend.schemas.recommendation import (
    RecommendationRequest,
    RecommendationResponse,
)

from backend.services.recommendation_service import (
    recommend_bids,
)


router = APIRouter(
    prefix="/recommendations",
    tags=["맞춤 추천"],
)

DBSession = Annotated[Session, Depends(get_db)]


@router.post(
    "",
    response_model=RecommendationResponse,
    summary="기업 맞춤형 입찰공고 추천",
)
def recommendations(
    profile: RecommendationRequest,
    db: DBSession,
):
    return recommend_bids(db, profile)