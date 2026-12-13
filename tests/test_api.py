from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.core.dependencies import get_db
from backend.schemas.bid import BidListResponse


@pytest.fixture
def client():

    def override_get_db():
        yield MagicMock()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.pop(get_db, None)


def test_root(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["service"] == "Bid Radar API"


def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_database_health(client):
    response = client.get("/health/db")

    assert response.status_code == 200


def test_bid_list(client, monkeypatch):

    def mock_get_bids(**kwargs):
        return BidListResponse(
            total=0,
            page=1,
            page_size=20,
            total_pages=0,
            items=[],
        )

    monkeypatch.setattr(
        "backend.api.bids.get_bids",
        mock_get_bids,
    )

    response = client.get("/api/v1/bids")

    assert response.status_code == 200
    assert response.json()["total"] == 0
    assert response.json()["items"] == []


@pytest.mark.parametrize(
    "params",
    [
        {"page": 0},
        {"page_size": 0},
        {"page_size": 101},
        {"match": "invalid"},
        {"status": "invalid"},
        {"sort": "invalid"},
        {"min_budget": -1},
        {"min_budget": 200, "max_budget": 100},
        {"category_id": 0},
        {"keyword": ",,,"},
        {"deadline_from": "2026-12-01T00:00:00"},
        {
            "deadline_from": "2026-12-31T00:00:00Z",
            "deadline_to": "2026-12-01T00:00:00Z",
        },
    ],
)
def test_invalid_search_parameters(client, params):

    response = client.get(
        "/api/v1/bids",
        params=params,
    )

    assert response.status_code == 422


def test_bid_not_found(client, monkeypatch):

    monkeypatch.setattr(
        "backend.api.bids.get_bid_detail",
        lambda db, bid_id: None,
    )

    response = client.get("/api/v1/bids/999999")

    assert response.status_code == 404


def test_invalid_bid_id(client):
    response = client.get("/api/v1/bids/0")

    assert response.status_code == 422


def test_invalid_recommendation_profile(client):

    response = client.post(
        "/api/v1/recommendations",
        json={
            "company_name": "Test Company",
            "business_keywords": [],
        },
    )

    assert response.status_code == 422


def test_openapi_schema(client):
    response = client.get("/openapi.json")

    assert response.status_code == 200

    paths = response.json()["paths"]

    assert "/api/v1/bids" in paths
    assert "/api/v1/organizations" in paths
    assert "/api/v1/categories" in paths
    assert "/api/v1/statistics" in paths
    assert "/api/v1/recommendations" in paths