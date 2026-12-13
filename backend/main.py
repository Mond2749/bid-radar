from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api import (
    health,
    bids,
    metadata,
    statistics,
    recommendations,
)


app = FastAPI(
    title="Bid Radar API",
    description=(
        "나라장터 입찰정보 검색 및 "
        "맞춤형 사업 기회 추천 플랫폼"
    ),
    version="0.3.0-dev",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


app.include_router(health.router)

app.include_router(
    bids.router,
    prefix="/api/v1",
)

app.include_router(
    metadata.router,
    prefix="/api/v1",
)

app.include_router(
    statistics.router,
    prefix="/api/v1",
)

app.include_router(
    recommendations.router,
    prefix="/api/v1",
)

@app.get("/", tags=["시스템"])
def root():
    return {
        "service": "Bid Radar API",
        "version": "0.3.0-dev",
        "docs": "/docs",
        "health": "/health",
    }