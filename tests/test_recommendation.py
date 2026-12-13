import pytest
from pydantic import ValidationError

from backend.schemas.recommendation import (
    RecommendationRequest,
)

from backend.services.recommendation_service import (
    get_grade,
    match_keywords,
)


@pytest.mark.parametrize(
    "score,expected",
    [
        (100, "적극 추천"),
        (80, "적극 추천"),
        (79, "추천"),
        (60, "추천"),
        (59, "검토 필요"),
        (40, "검토 필요"),
        (39, "낮은 적합도"),
        (0, "낮은 적합도"),
    ],
)
def test_recommendation_grade(score, expected):
    assert get_grade(score) == expected


def test_korean_keyword_matching():

    result = match_keywords(
        "정보보안 시스템 유지보수 사업",
        ["정보보안", "유지보수", "네트워크"],
    )

    assert result == ["정보보안", "유지보수"]


def test_case_insensitive_matching():

    result = match_keywords(
        "Splunk SIEM 시스템 구축",
        ["splunk", "siem"],
    )

    assert result == ["splunk", "siem"]


def test_no_keyword_matching():

    result = match_keywords(
        "도로 정비 사업",
        ["보안", "siem"],
    )

    assert result == []


def test_duplicate_keywords():

    profile = RecommendationRequest(
        company_name="Test Company",
        business_keywords=[
            "보안",
            "보안",
            " 유지보수 ",
        ],
        technology_keywords=[
            "SIEM",
            "siem",
        ],
    )

    assert profile.business_keywords == [
        "보안",
        "유지보수",
    ]

    assert profile.technology_keywords == [
        "siem",
    ]


def test_invalid_budget_range():

    with pytest.raises(ValidationError):

        RecommendationRequest(
            company_name="Test Company",
            business_keywords=["보안"],
            min_budget=200000000,
            max_budget=100000000,
        )


def test_empty_keywords():

    with pytest.raises(ValidationError):

        RecommendationRequest(
            company_name="Test Company",
            business_keywords=[" "],
        )


def test_invalid_preparation_days():

    with pytest.raises(ValidationError):

        RecommendationRequest(
            company_name="Test Company",
            business_keywords=["보안"],
            preparation_days=0,
        )