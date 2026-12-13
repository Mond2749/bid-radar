"use client";

import { useEffect, useState } from "react";

import {
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import {
  getBids,
  getCategories,
} from "@/lib/api";

import { buildSearchParams } from "@/lib/search";
import { formatNumber } from "@/lib/format";

import type {
  BidListResponse,
  Category,
} from "@/types/api";

import {
  DEFAULT_FILTERS,
  type BidSearchFilters,
} from "@/types/search";

import { BidFilters } from "@/components/bids/bid-filters";
import { BidTable } from "@/components/bids/bid-table";
import { Pagination } from "@/components/bids/pagination";

export default function BidsPage() {
  const [filters, setFilters] =
    useState<BidSearchFilters>({
      ...DEFAULT_FILTERS,
    });

  const [appliedFilters, setAppliedFilters] =
    useState<BidSearchFilters>({
      ...DEFAULT_FILTERS,
    });

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [categoryError, setCategoryError] =
    useState(false);

  const [result, setResult] =
    useState<BidListResponse | null>(null);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getCategories(500)
      .then((data) => {
        if (!cancelled) {
          setCategories(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCategoryError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadBids() {
      try {
        const params = buildSearchParams(
          appliedFilters,
          page,
        );

        const data = await getBids(params);

        if (!cancelled) {
          setResult(data);
        }
      } catch {
        if (!cancelled) {
          setResult(null);
          setError(
            "입찰공고를 불러오지 못했습니다. API 서버를 확인하세요.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadBids();

    return () => {
      cancelled = true;
    };
  }, [appliedFilters, page]);

  function handleSearch() {
    setError(null);

    const keywords = filters.keyword
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean);

    if (
      keywords.length > 10 ||
      (filters.keyword.trim() && keywords.length === 0)
    ) {
      setError("검색 키워드는 1~10개까지 입력하세요.");
      return;
    }

    if (
      filters.min_budget &&
      filters.max_budget &&
      BigInt(filters.min_budget) >
        BigInt(filters.max_budget)
    ) {
      setError(
        "최소 예산은 최대 예산보다 클 수 없습니다.",
      );
      return;
    }

    if (
      filters.deadline_from &&
      filters.deadline_to &&
      filters.deadline_from > filters.deadline_to
    ) {
      setError(
        "마감일 시작 날짜는 종료 날짜보다 늦을 수 없습니다.",
      );
      return;
    }

    setLoading(true);
    setPage(1);

    setAppliedFilters({
      ...filters,
      keyword: keywords.join(","),
    });
  }

  function handleReset() {
    setError(null);
    setLoading(true);
    setPage(1);
    setFilters({ ...DEFAULT_FILTERS });
    setAppliedFilters({ ...DEFAULT_FILTERS });
  }

  function handlePageChange(nextPage: number) {
    if (nextPage === page) {
      return;
    }

    setError(null);
    setLoading(true);
    setPage(nextPage);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          입찰공고 검색
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          기업의 사업 분야에 적합한 입찰공고를 검색하세요.
        </p>
      </div>

      <BidFilters
        filters={filters}
        categories={categories}
        loading={loading}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      {categoryError && (
        <p className="text-sm text-amber-400">
          사업 분류 목록을 불러오지 못했습니다.
          다른 검색 조건은 사용할 수 있습니다.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-lg border border-red-900 bg-red-950/30 p-4 text-sm text-red-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center gap-3 text-slate-400">
          <LoaderCircle className="h-5 w-5 animate-spin" />
          입찰공고를 검색하고 있습니다.
        </div>
      ) : result ? (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              검색 결과

              <span className="ml-3 text-blue-400">
                {formatNumber(result.total)}건
              </span>
            </h2>

            {result.total_pages > 0 && (
              <span className="text-sm text-slate-500">
                {result.page} / {result.total_pages} 페이지
              </span>
            )}
          </div>

          <BidTable bids={result.items} />

          <Pagination
            page={result.page}
            totalPages={result.total_pages}
            loading={loading}
            onChange={handlePageChange}
          />
        </>
      ) : null}
    </div>
  );
}