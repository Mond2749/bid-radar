"use client";

import { useCallback, useEffect, useState } from "react";

import {
  Database,
  FileText,
  CalendarDays,
  Clock,
  Wallet,
  Building2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { getStatistics } from "@/lib/api";

import {
  formatNumber,
  formatCompactCurrency,
} from "@/lib/format";

import type { StatisticsResponse } from "@/types/api";

import { StatCard } from "@/components/dashboard/stat-card";
import { DailyTrendChart } from "@/components/dashboard/daily-trend-chart";
import { RankingCard } from "@/components/dashboard/ranking-card";

import { CollectionStatus } from
  "@/components/dashboard/collection-status";

export default function DashboardPage() {
  const [stats, setStats] =
    useState<StatisticsResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [updatedAt, setUpdatedAt] =
    useState<Date | null>(null);

  const loadStatistics = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getStatistics();

      setStats(result);
      setUpdatedAt(new Date());
    } catch {
      setError(
        "통계 데이터를 불러오지 못했습니다. API 서버 상태를 확인하세요.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

useEffect(() => {
  let cancelled = false;

  async function initializeStatistics() {
    try {
      const result = await getStatistics();

      if (!cancelled) {
        setStats(result);
        setUpdatedAt(new Date());
      }
    } catch {
      if (!cancelled) {
        setError(
          "통계 데이터를 불러오지 못했습니다. API 서버 상태를 확인하세요.",
        );
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  void initializeStatistics();

  return () => {
    cancelled = true;
  };
}, []);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            입찰정보 대시보드
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            나라장터 입찰공고 수집 및 사업 기회 현황
          </p>

          {updatedAt && (
            <p className="mt-2 text-xs text-slate-500">
              조회 시각:{" "}
              {updatedAt.toLocaleString("ko-KR", {
                timeZone: "Asia/Seoul",
              })}
            </p>
          )}
        </div>

        <button
          onClick={loadStatistics}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              loading ? "animate-spin" : ""
            }`}
          />

          새로고침
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-red-900 bg-red-950/30 p-5 text-red-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {loading && !stats && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-xl border border-slate-800 bg-slate-950"
            />
          ))}
        </div>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="전체 공고"
              value={formatNumber(stats.total_bids)}
              description="수집된 전체 입찰공고"
              icon={Database}
            />

            <StatCard
              title="접수 중"
              value={formatNumber(stats.open_bids)}
              description="접수 기간 기준 진행 중인 공고"
              icon={FileText}
            />

            <StatCard
              title="오늘 등록"
              value={formatNumber(stats.today_bids)}
              description="오늘 등록된 신규 공고"
              icon={CalendarDays}
            />

            <StatCard
              title="마감 임박"
              value={formatNumber(
                stats.closing_soon_bids,
              )}
              description="7일 이내 마감 예정"
              icon={Clock}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <StatCard
              title="전체 공고 예산 합계"
              value={formatCompactCurrency(
                stats.total_budget,
              )}
              description="수집 공고의 확인된 예산 합계"
              icon={Wallet}
            />

            <StatCard
              title="평균 사업 예산"
              value={formatCompactCurrency(
                stats.average_budget,
              )}
              description="예산 정보가 존재하는 공고 기준"
              icon={Wallet}
            />

            <StatCard
              title="등록 기관"
              value={formatNumber(
                stats.total_organizations,
              )}
              description="수집된 발주기관 및 수요기관"
              icon={Building2}
            />
          </div>

          <DailyTrendChart data={stats.daily_trend} />

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {stats && (
            <CollectionStatus data={stats.collection} />
            )}
            <RankingCard
              title="발주기관 TOP 10"
              items={stats.top_organizations.map(
                (item) => ({
                  id: item.organization_id,
                  name: item.organization_name,
                  count: item.count,
                }),
              )}
            />

            <RankingCard
              title="사업 분류 TOP 10"
              items={stats.top_categories.map(
                (item) => ({
                  id: item.category_id,
                  name:
                    item.category_name ??
                    "미분류",
                  count: item.count,
                }),
              )}
            />
          </div>
        </>
      )}
    </div>
  );
}