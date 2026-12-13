import pytest

from fastapi.testclient import TestClient

from backend.main import app
from backend.core.dependencies import get_db

from database.models import (
    Organization,
    BidCategory,
)


@pytest.fixture
def client(db):

    def override_get_db():
        yield db

    previous_overrides = (
        app.dependency_overrides.copy()
    )

    app.dependency_overrides[get_db] = (
        override_get_db
    )

    try:
        with TestClient(app) as test_client:
            yield test_client

    finally:
        app.dependency_overrides.clear()

        app.dependency_overrides.update(
            previous_overrides
        )


def create_organization(db, code, name):

    organization = Organization(
        code=code,
        name=name,
    )

    db.add(organization)
    db.flush()

    return organization


def create_category(
    db,
    code,
    name=None,
    large_name=None,
    middle_name=None,
):

    category = BidCategory(
        code=code,
        name=name,
        large_name=large_name,
        middle_name=middle_name,
    )

    db.add(category)
    db.flush()

    return category


# ==================================================
# 1. 발주기관 목록 조회
# ==================================================


def test_organization_list(client, db):

    second = create_organization(
        db,
        "ORG002",
        "B Organization",
    )

    first = create_organization(
        db,
        "ORG001",
        "A Organization",
    )

    response = client.get(
        "/api/v1/organizations"
    )

    assert response.status_code == 200

    assert response.json() == [
        {
            "id": first.id,
            "code": first.code,
            "name": first.name,
        },
        {
            "id": second.id,
            "code": second.code,
            "name": second.name,
        },
    ]


def test_organization_keyword_search(client, db):

    target = create_organization(
        db,
        "ORG001",
        "Security 정보보호기관",
    )

    create_organization(
        db,
        "ORG002",
        "일반 행정기관",
    )

    response = client.get(
        "/api/v1/organizations",
        params={"keyword": "security"},
    )

    assert response.status_code == 200

    assert [
        item["id"]
        for item in response.json()
    ] == [target.id]


def test_organization_special_character_search(
    client,
    db,
):

    target = create_organization(
        db,
        "ORG001",
        "SEC_A 100%",
    )

    create_organization(
        db,
        "ORG002",
        "SECXA 1000",
    )

    for keyword in ("_", "%"):

        response = client.get(
            "/api/v1/organizations",
            params={"keyword": keyword},
        )

        assert response.status_code == 200

        assert [
            item["id"]
            for item in response.json()
        ] == [target.id]


def test_organization_pagination(client, db):

    organizations = [
        create_organization(
            db,
            f"ORG{i:03}",
            f"Organization {i:03}",
        )
        for i in range(5)
    ]

    response = client.get(
        "/api/v1/organizations",
        params={
            "limit": 2,
            "offset": 2,
        },
    )

    assert response.status_code == 200

    assert [
        item["id"]
        for item in response.json()
    ] == [
        organizations[2].id,
        organizations[3].id,
    ]


def test_organization_no_results(client, db):

    create_organization(
        db,
        "ORG001",
        "정보보호기관",
    )

    response = client.get(
        "/api/v1/organizations",
        params={
            "keyword": "존재하지않는기관",
        },
    )

    assert response.status_code == 200
    assert response.json() == []


# ==================================================
# 2. 사업 분류 목록 조회
# ==================================================


def test_category_list(client, db):

    second = create_category(
        db,
        "CAT002",
        name="B Category",
    )

    first = create_category(
        db,
        "CAT001",
        name="A Category",
        large_name="정보통신",
        middle_name="정보보호",
    )

    unnamed = create_category(
        db,
        "CAT003",
    )

    response = client.get(
        "/api/v1/categories"
    )

    assert response.status_code == 200

    assert response.json() == [
        {
            "id": first.id,
            "code": first.code,
            "name": first.name,
            "large_name": first.large_name,
            "middle_name": first.middle_name,
        },
        {
            "id": second.id,
            "code": second.code,
            "name": second.name,
            "large_name": None,
            "middle_name": None,
        },
        {
            "id": unnamed.id,
            "code": unnamed.code,
            "name": None,
            "large_name": None,
            "middle_name": None,
        },
    ]


def test_category_keyword_search_all_levels(
    client,
    db,
):

    name_match = create_category(
        db,
        "CAT001",
        name="Security",
    )

    large_match = create_category(
        db,
        "CAT002",
        name="Network",
        large_name="Security",
    )

    middle_match = create_category(
        db,
        "CAT003",
        name="System",
        middle_name="Security",
    )

    create_category(
        db,
        "CAT004",
        name="Construction",
    )

    response = client.get(
        "/api/v1/categories",
        params={"keyword": "security"},
    )

    assert response.status_code == 200

    assert len(response.json()) == 3

    assert {
        item["id"]
        for item in response.json()
    } == {
        name_match.id,
        large_match.id,
        middle_match.id,
    }


def test_category_special_character_search(
    client,
    db,
):

    target = create_category(
        db,
        "CAT001",
        name="SEC_A",
        large_name="100%",
    )

    create_category(
        db,
        "CAT002",
        name="SECXA",
        large_name="1000",
    )

    for keyword in ("_", "%"):

        response = client.get(
            "/api/v1/categories",
            params={"keyword": keyword},
        )

        assert response.status_code == 200

        assert [
            item["id"]
            for item in response.json()
        ] == [target.id]


def test_category_pagination(client, db):

    categories = [
        create_category(
            db,
            f"CAT{i:03}",
            name=f"Category {i:03}",
        )
        for i in range(5)
    ]

    response = client.get(
        "/api/v1/categories",
        params={
            "limit": 2,
            "offset": 2,
        },
    )

    assert response.status_code == 200

    assert [
        item["id"]
        for item in response.json()
    ] == [
        categories[2].id,
        categories[3].id,
    ]


def test_category_no_results(client, db):

    create_category(
        db,
        "CAT001",
        name="정보보안",
    )

    response = client.get(
        "/api/v1/categories",
        params={
            "keyword": "존재하지않는분류",
        },
    )

    assert response.status_code == 200
    assert response.json() == []


# ==================================================
# 3. API 입력값 검증
# ==================================================


@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/v1/organizations",
        "/api/v1/categories",
    ],
)
@pytest.mark.parametrize(
    "params",
    [
        {"keyword": ""},
        {"keyword": "a" * 101},
        {"limit": 0},
        {"limit": 501},
        {"offset": -1},
    ],
)
def test_invalid_metadata_parameters(
    client,
    endpoint,
    params,
):

    response = client.get(
        endpoint,
        params=params,
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/v1/organizations",
        "/api/v1/categories",
    ],
)
def test_empty_metadata_database(
    client,
    endpoint,
):

    response = client.get(endpoint)

    assert response.status_code == 200
    assert response.json() == []