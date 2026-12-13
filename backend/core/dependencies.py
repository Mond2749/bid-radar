from collections.abc import Generator

from sqlalchemy.orm import Session

from database.connection import SessionLocal


def get_db() -> Generator[Session, None, None]:
    """API 요청별 데이터베이스 세션을 관리한다."""

    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()