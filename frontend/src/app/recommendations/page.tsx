"use client";

import { useState } from "react";

import {
  Sparkles,
  AlertCircle,
  SearchX,
  Info,
} from "lucide-react";

import {
  getRecommendations,
  ApiError,
} from "@/lib/api";

import { formatNumber } from "@/lib/format";

import type {
  RecommendationRequest,
  RecommendationResponse,
} from "@/types/recommendation";

import {
  CompanyProfileForm,
} from "@/components/recommendations/company-profile-form";

import {
  RecommendationCard,
} from "@/components/recommendations/recommendation-card";

export default function RecommendationsPage() {
  const [result, setResult] =
    useState<RecommendationResponse | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  async function handleRecommendation(
    profile: RecommendationRequest,
  ) {
    if (loading) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await getRecommendations(profile);

      setResult(data);
    } catch (error) {
      setError(
        error instanceof ApiError &&
          error.status === 422
          ? "기업 프로필의 입력값을 확인하세요."
          : "추천 공고를 불러오지 못했습니다. API 서버 상태를 확인하세요.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-3">
          <Sparkles className="h-7 w-7 text-blue-400" />

          <h1 className="text-3xl font-bold tracking-tight">
            기업 맞춤 추천
          </h1>
        </div>

        <p className="mt-2 text-sm text-slate-400">
          기업의 사업 분야와 기술 역량에 적합한 입찰공고를 추천합니다.
        </p>
      </div>

      <CompanyProfileForm
        loading={loading}
        onSubmit={handleRecommendation}
      />

      <div className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-950 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />

        <p className="text-xs leading-relaxed text-slate-400">
          추천 점수는 공고 제목의 키워드 일치,
          예산 범위 및 준비 기간을 기반으로 계산됩니다.
          실제 입찰 참가 자격이나 수주 가능성을
          보장하지 않습니다.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-red-900 bg-red-950/30 p-5 text-sm text-red-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-xl border border-slate-800 bg-slate-950"
            />
          ))}
        </div>
      )}

      {result && (
        <section className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold">
              {result.company_name} 추천 결과
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              평가 대상 {formatNumber(result.evaluated_count)}건
              {" · "}
              추천 조건 충족 {formatNumber(result.total_recommended)}건
              {" · "}
              표시 {formatNumber(result.items.length)}건
            </p>
          </div>

          {result.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-slate-800 bg-slate-950 py-20">
              <SearchX className="h-12 w-12 text-slate-600" />

              <p className="font-medium text-slate-300">
                추천 조건에 맞는 공고가 없습니다.
              </p>

              <p className="text-sm text-slate-500">
                사업 키워드를 추가하거나 최소 추천 점수를 낮춰보세요.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {result.items.map((item) => (
                <RecommendationCard
                  key={item.bid.id}
                  item={item}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}