from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, or_
from sqlalchemy.orm import Session

from database.models import Organization, BidCategory

from backend.core.dependencies import get_db
from backend.schemas.metadata import (
    OrganizationResponse,
    CategoryResponse,
)


router = APIRouter(tags=["메타데이터"])

DBSession = Annotated[Session, Depends(get_db)]


@router.get(
    "/organizations",
    response_model=list[OrganizationResponse],
    summary="기관 목록 조회",
)
def list_organizations(
    db: DBSession,
    keyword: str | None = Query(
        default=None,
        min_length=1,
        max_length=100,
    ),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
):
    query = select(Organization)

    if keyword:
        query = query.where(
            Organization.name.icontains(
                keyword,
                autoescape=True,
            )
        )

    query = (
        query
        .order_by(Organization.name, Organization.id)
        .offset(offset)
        .limit(limit)
    )

    return db.scalars(query).all()


@router.get(
    "/categories",
    response_model=list[CategoryResponse],
    summary="사업 분류 목록 조회",
)
def list_categories(
    db: DBSession,
    keyword: str | None = Query(
        default=None,
        min_length=1,
        max_length=100,
    ),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
):
    query = select(BidCategory)

    if keyword:
        query = query.where(
            or_(
                BidCategory.name.icontains(
                    keyword, autoescape=True
                ),
                BidCategory.large_name.icontains(
                    keyword, autoescape=True
                ),
                BidCategory.middle_name.icontains(
                    keyword, autoescape=True
                ),
            )
        )

    query = (
        query
        .order_by(BidCategory.name, BidCategory.id)
        .offset(offset)
        .limit(limit)
    )

    return db.scalars(query).all()