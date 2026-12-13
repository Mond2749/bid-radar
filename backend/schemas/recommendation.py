from pydantic import BaseModel, Field, model_validator

from backend.schemas.bid import BidSummary


class RecommendationRequest(BaseModel):

    company_name: str = Field(
        min_length=1,
        max_length=100,
    )

    business_keywords: list[str] = Field(
        min_length=1,
        max_length=20,
    )

    technology_keywords: list[str] = Field(
        default_factory=list,
        max_length=30,
    )

    min_budget: int = Field(
        default=0,
        ge=0,
        le=9223372036854775807,
    )

    max_budget: int = Field(
        default=1000000000,
        ge=0,
        le=9223372036854775807,
    )

    preparation_days: int = Field(
        default=3,
        ge=1,
        le=90,
    )

    min_score: int = Field(
        default=40,
        ge=0,
        le=100,
    )

    limit: int = Field(
        default=20,
        ge=1,
        le=100,
    )

    @model_validator(mode="after")
    def validate_profile(self):

        if self.min_budget > self.max_budget:
            raise ValueError(
                "최소 예산은 최대 예산보다 클 수 없습니다."
            )

        for field in (
            "business_keywords",
            "technology_keywords",
        ):
            words = getattr(self, field)

            if any(
                not word.strip() or len(word) > 100
                for word in words
            ):
                raise ValueError(
                    "키워드는 1~100자로 입력해야 합니다."
                )

            setattr(
                self,
                field,
                list(dict.fromkeys(
                    word.strip().casefold()
                    for word in words
                )),
            )

        return self


class ScoreBreakdown(BaseModel):
    business_score: int
    technology_score: int
    budget_score: int
    deadline_score: int


class RecommendedBid(BaseModel):
    bid: BidSummary

    score: int
    grade: str

    matched_business_keywords: list[str]
    matched_technology_keywords: list[str]

    breakdown: ScoreBreakdown
    reasons: list[str]


class RecommendationResponse(BaseModel):
    company_name: str
    evaluated_count: int
    total_recommended: int

    items: list[RecommendedBid]