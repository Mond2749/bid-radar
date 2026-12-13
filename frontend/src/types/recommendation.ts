import type { BidSummary } from "@/types/api";

export interface RecommendationRequest {
  company_name: string;
  business_keywords: string[];
  technology_keywords: string[];
  min_budget: number;
  max_budget: number;
  preparation_days: number;
  min_score: number;
  limit: number;
}

export interface ScoreBreakdown {
  business_score: number;
  technology_score: number;
  budget_score: number;
  deadline_score: number;
}

export interface RecommendedBid {
  bid: BidSummary;
  score: number;
  grade: string;
  matched_business_keywords: string[];
  matched_technology_keywords: string[];
  breakdown: ScoreBreakdown;
  reasons: string[];
}

export interface RecommendationResponse {
  company_name: string;
  evaluated_count: number;
  total_recommended: number;
  items: RecommendedBid[];
}