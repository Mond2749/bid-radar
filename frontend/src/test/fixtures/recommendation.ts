import type {
  RecommendationRequest,
  RecommendationResponse,
  RecommendedBid,
} from "@/types/recommendation";

import { createBidDetail } from "@/test/fixtures/bid";

export function createRecommendationRequest(
  overrides: Partial<RecommendationRequest> = {},
): RecommendationRequest {
  return {
    company_name: "정보보안 전문기업",
    business_keywords: [
      "정보보안",
      "정보보호",
      "보안관제",
      "유지보수",
    ],
    technology_keywords: [
      "SIEM",
      "Splunk",
      "QRadar",
      "DLP",
      "네트워크",
      "시스템",
    ],
    min_budget: 10000000,
    max_budget: 1000000000,
    preparation_days: 3,
    min_score: 40,
    limit: 20,
    ...overrides,
  };
}

export function createRecommendedBid(
  overrides: Partial<RecommendedBid> = {},
): RecommendedBid {
  return {
    bid: createBidDetail(),

    score: 85,
    grade: "적극 추천",

    matched_business_keywords: [
      "정보보안",
      "유지보수",
    ],

    matched_technology_keywords: ["시스템"],

    breakdown: {
      business_score: 40,
      technology_score: 15,
      budget_score: 20,
      deadline_score: 10,
    },

    reasons: [
      "사업 분야 키워드 일치",
      "보유 기술 키워드 일치",
      "사업 예산 범위 충족",
      "준비 기간 충족",
    ],

    ...overrides,
  };
}

export function createRecommendationResponse(
  overrides: Partial<RecommendationResponse> = {},
): RecommendationResponse {
  return {
    company_name: "정보보안 전문기업",
    evaluated_count: 120,
    total_recommended: 15,
    items: [createRecommendedBid()],
    ...overrides,
  };
}