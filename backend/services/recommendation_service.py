from datetime import datetime, timezone

from sqlalchemy import or_
from sqlalchemy.orm import Session

from database.models import Bid

from backend.services.bid_service import (
    build_bid_query,
    to_summary,
)

from backend.services.bid_status import (
    apply_valid_notice_filter,
)

from backend.schemas.recommendation import (
    RecommendationRequest,
    RecommendationResponse,
    RecommendedBid,
    ScoreBreakdown,
)


def get_grade(score: int) -> str:

    if score >= 80:
        return "적극 추천"

    if score >= 60:
        return "추천"

    if score >= 40:
        return "검토 필요"

    return "낮은 적합도"


def match_keywords(
    title: str,
    keywords: list[str],
) -> list[str]:

    title = title.casefold()

    return [
        keyword
        for keyword in keywords
        if keyword in title
    ]


def recommend_bids(
    db: Session,
    profile: RecommendationRequest,
) -> RecommendationResponse:

    now = datetime.now(timezone.utc)

    keywords = list(dict.fromkeys(
        profile.business_keywords
        + profile.technology_keywords
    ))

    conditions = [
        Bid.title.icontains(
            keyword,
            autoescape=True,
        )
        for keyword in keywords
    ]

    query = apply_valid_notice_filter(
        build_bid_query()
    ).where(
        Bid.bid_end_at > now,
        or_(*conditions),
)

    rows = db.execute(query).all()

    recommendations = []

    for row in rows:

        bid = row[0]
        reasons = []

        business_matches = match_keywords(
            bid.title,
            profile.business_keywords,
        )

        technology_matches = match_keywords(
            bid.title,
            profile.technology_keywords,
        )

        # 핵심 사업 분야: 최대 40점
        business_score = min(
            len(business_matches) * 20,
            40,
        )

        if business_matches:
            reasons.append(
                "사업 분야 일치: "
                + ", ".join(business_matches)
            )

        # 보유 기술: 최대 30점
        technology_score = min(
            len(technology_matches) * 15,
            30,
        )

        if technology_matches:
            reasons.append(
                "보유 기술 일치: "
                + ", ".join(technology_matches)
            )

        # 사업 예산: 최대 20점
        budget_score = 0

        if bid.budget is None:
            reasons.append("사업 예산 미확인")

        elif (
            profile.min_budget
            <= bid.budget
            <= profile.max_budget
        ):
            budget_score = 20

            reasons.append(
                f"수행 가능 예산: {bid.budget:,}원"
            )

        else:
            reasons.append("수행 가능 예산 범위 초과")

        # 입찰 준비 기간: 최대 10점
        deadline_score = 0

        remaining_days = (
            bid.bid_end_at - now
        ).total_seconds() / 86400

        if remaining_days >= profile.preparation_days:
            deadline_score = 10

            reasons.append(
                f"입찰 준비 기간 충분: "
                f"약 {remaining_days:.1f}일"
            )

        else:
            reasons.append(
                f"입찰 준비 기간 부족: "
                f"약 {remaining_days:.1f}일"
            )

        score = (
            business_score
            + technology_score
            + budget_score
            + deadline_score
        )

        if score < profile.min_score:
            continue

        recommendations.append(
            RecommendedBid(
                bid=to_summary(row),

                score=score,
                grade=get_grade(score),

                matched_business_keywords=business_matches,
                matched_technology_keywords=technology_matches,

                breakdown=ScoreBreakdown(
                    business_score=business_score,
                    technology_score=technology_score,
                    budget_score=budget_score,
                    deadline_score=deadline_score,
                ),

                reasons=reasons,
            )
        )

    recommendations.sort(
        key=lambda item: (
            -item.score,
            item.bid.bid_end_at,
            item.bid.id,
        )
    )

    return RecommendationResponse(
        company_name=profile.company_name,
        evaluated_count=len(rows),
        total_recommended=len(recommendations),
        items=recommendations[:profile.limit],
    )