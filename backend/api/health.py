from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from backend.core.dependencies import get_db


router = APIRouter(
    tags=["시스템"],
)


@router.get(
    "/health",
    summary="API 서버 상태 확인",
)
def health_check():
    return {
        "status": "ok",
        "service": "Bid Radar",
        "version": "0.3.0-dev",
    }


@router.get(
    "/health/db",
    summary="데이터베이스 연결 상태 확인",
)
def database_health(
    db: Session = Depends(get_db),
):
    try:
        db.execute(text("SELECT 1"))

        return {
            "status": "ok",
            "database": "connected",
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="데이터베이스 연결 실패",
        )