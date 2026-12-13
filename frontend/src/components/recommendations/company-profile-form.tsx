"use client";

import { useState, type FormEvent } from "react";

import {
  Building2,
  Sparkles,
  LoaderCircle,
} from "lucide-react";

import type {
  RecommendationRequest,
} from "@/types/recommendation";

interface Props {
  loading: boolean;
  onSubmit: (profile: RecommendationRequest) => void;
}

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-slate-200 outline-none focus:border-blue-500";

const labelClass =
  "mb-2 block text-sm font-medium text-slate-400";

function parseKeywords(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((word) => word.trim())
        .filter(Boolean),
    ),
  ];
}

export function CompanyProfileForm({
  loading,
  onSubmit,
}: Props) {
  const [companyName, setCompanyName] = useState("");
  const [business, setBusiness] = useState("");
  const [technology, setTechnology] = useState("");

  const [minBudget, setMinBudget] = useState("0");
  const [maxBudget, setMaxBudget] = useState("1000000000");

  const [preparationDays, setPreparationDays] =
    useState("3");

  const [minScore, setMinScore] = useState("40");
  const [limit, setLimit] = useState("20");

  const [error, setError] =
    useState<string | null>(null);

  function loadExample() {
    setCompanyName("정보보안 전문기업");

    setBusiness(
      "정보보안, 정보보호, 보안관제, 유지보수",
    );

    setTechnology(
      "SIEM, Splunk, QRadar, DLP, 네트워크, 시스템",
    );

    setMinBudget("10000000");
    setMaxBudget("1000000000");
    setPreparationDays("3");
    setMinScore("40");
    setLimit("20");
    setError(null);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const businessKeywords = parseKeywords(business);
    const technologyKeywords = parseKeywords(technology);

    const min = Number(minBudget);
    const max = Number(maxBudget);
    const days = Number(preparationDays);
    const score = Number(minScore);
    const resultLimit = Number(limit);

    if (!companyName.trim()) {
      setError("기업명을 입력하세요.");
      return;
    }

    if (
      businessKeywords.length < 1 ||
      businessKeywords.length > 20
    ) {
      setError("사업 분야는 1~20개까지 입력하세요.");
      return;
    }

    if (technologyKeywords.length > 30) {
      setError("보유 기술은 최대 30개까지 입력하세요.");
      return;
    }

    if (
      [...businessKeywords, ...technologyKeywords]
        .some((word) => word.length > 100)
    ) {
      setError("각 키워드는 100자 이하여야 합니다.");
      return;
    }

    if (
      !minBudget.trim() ||
      !maxBudget.trim() ||
      !Number.isSafeInteger(min) ||
      !Number.isSafeInteger(max) ||
      min < 0 ||
      max < min
    ) {
      setError("사업 예산 범위를 올바르게 입력하세요.");
      return;
    }

    if (
      !Number.isInteger(days) ||
      days < 1 ||
      days > 90
    ) {
      setError("준비 기간은 1~90일이어야 합니다.");
      return;
    }

    if (
      !Number.isInteger(score) ||
      score < 0 ||
      score > 100
    ) {
      setError("추천 점수는 0~100점이어야 합니다.");
      return;
    }

    if (
      !Number.isInteger(resultLimit) ||
      resultLimit < 1 ||
      resultLimit > 100
    ) {
      setError("추천 공고 수는 1~100개여야 합니다.");
      return;
    }

    onSubmit({
      company_name: companyName.trim(),
      business_keywords: businessKeywords,
      technology_keywords: technologyKeywords,
      min_budget: min,
      max_budget: max,
      preparation_days: days,
      min_score: score,
      limit: resultLimit,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-xl border border-slate-800 bg-slate-950 p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6 text-blue-400" />

          <h2 className="text-lg font-semibold">
            기업 프로필
          </h2>
        </div>

        <button
          type="button"
          onClick={loadExample}
          disabled={loading}
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800"
        >
          정보보안 기업 예시
        </button>
      </div>

      <div>
        <label htmlFor="company-name" className={labelClass}>
          기업명
        </label>

        <input
          id="company-name"
          required
          maxLength={100}
          value={companyName}
          className={inputClass}
          placeholder="기업명을 입력하세요"
          onChange={(e) => setCompanyName(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="business" className={labelClass}>
          주요 사업 분야
        </label>

        <textarea
          id="business"
          required
          rows={3}
          value={business}
          className={inputClass}
          placeholder="정보보안, 보안관제, 시스템 유지보수"
          onChange={(e) => setBusiness(e.target.value)}
        />

        <p className="mt-2 text-xs text-slate-500">
          쉼표로 구분하여 최대 20개까지 입력하세요.
        </p>
      </div>

      <div>
        <label htmlFor="technology" className={labelClass}>
          보유 기술 및 솔루션
        </label>

        <textarea
          id="technology"
          rows={3}
          value={technology}
          className={inputClass}
          placeholder="SIEM, Splunk, QRadar, DLP"
          onChange={(e) => setTechnology(e.target.value)}
        />

        <p className="mt-2 text-xs text-slate-500">
          쉼표로 구분하여 최대 30개까지 입력하세요.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <div>
          <label htmlFor="min-budget" className={labelClass}>
            최소 사업 예산 (원)
          </label>

          <input
            id="min-budget"
            type="number"
            min="0"
            step="1"
            required
            value={minBudget}
            className={inputClass}
            onChange={(e) => setMinBudget(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="max-budget" className={labelClass}>
            최대 사업 예산 (원)
          </label>

          <input
            id="max-budget"
            type="number"
            min="0"
            step="1"
            required
            value={maxBudget}
            className={inputClass}
            onChange={(e) => setMaxBudget(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="preparation-days" className={labelClass}>
            최소 준비 기간 (일)
          </label>

          <input
            id="preparation-days"
            type="number"
            min="1"
            max="90"
            required
            value={preparationDays}
            className={inputClass}
            onChange={(e) => setPreparationDays(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="min-score" className={labelClass}>
            최소 추천 점수
          </label>

          <select
            id="min-score"
            value={minScore}
            className={inputClass}
            onChange={(e) => setMinScore(e.target.value)}
          >
            <option value="0">전체 점수</option>
            <option value="40">40점 이상</option>
            <option value="60">60점 이상</option>
            <option value="80">80점 이상</option>
          </select>
        </div>

        <div>
          <label htmlFor="result-limit" className={labelClass}>
            최대 추천 공고 수
          </label>

          <select
            id="result-limit"
            value={limit}
            className={inputClass}
            onChange={(e) => setLimit(e.target.value)}
          >
            <option value="10">10개</option>
            <option value="20">20개</option>
            <option value="50">50개</option>
            <option value="100">100개</option>
          </select>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-400"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-3 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-500 disabled:opacity-50"
      >
        {loading ? (
          <LoaderCircle className="h-5 w-5 animate-spin" />
        ) : (
          <Sparkles className="h-5 w-5" />
        )}

        {loading
          ? "적합한 공고를 분석하고 있습니다."
          : "맞춤 공고 추천받기"}
      </button>
    </form>
  );
}