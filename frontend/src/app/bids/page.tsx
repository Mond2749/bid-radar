"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import {
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import {
  getBids,
  getCategories,
} from "@/lib/api";

import {
  buildSearchParams,
  buildListHref,
  parseSearchParams,
  normalizeFilters,
  validateFilters,
} from "@/lib/search";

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
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  return (
    <BidSearchContent
      key={query}
      query={query}
    />
  );
}

function BidSearchContent({
  query,
}: {
  query: string;
}) {
  const router = useRouter();

  const [initial] = useState(() =>
    parseSearchParams(new URLSearchParams(query)),
  );

  const [filters, setFilters] =
    useState<BidSearchFilters>(initial.filters);

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [categoryError, setCategoryError] =
    useState(false);

  const [result, setResult] =
    useState<BidListResponse | null>(null);

  const [loading, setLoading] =
    useState(!initial.error);

  const [error, setError] =
    useState<string | null>(initial.error);

  const returnTo = buildListHref(
    initial.filters,
    initial.page,
  );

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
    if (initial.error) {
      return;
    }

    let cancelled = false;

    async function loadBids() {
      try {
        const params = buildSearchParams(
          initial.filters,
          initial.page,
        );

        const data = await getBids(params);

        if (!cancelled) {
          if (
            initial.page >
            Math.max(data.total_pages, 1)
          ) {
            router.replace(
              buildListHref(
                initial.filters,
                Math.max(data.total_pages, 1),
              ),
              { scroll: false },
            );
            return;
          }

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
  }, [initial, router]);

  function handleSearch() {
    const validationError = validateFilters(filters);

    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);

    const normalized = normalizeFilters(filters);
    const href = buildListHref(normalized, 1);

    setFilters(normalized);

    if (href === returnTo && !initial.error && result) {
      return;
    }

    if (href === returnTo && !result && !initial.error) {
        window.location.reload();
        return;
    }

    router.push(href, { scroll: false });
}

  function handleReset() {
    setError(null);
    setFilters({ ...DEFAULT_FILTERS });

    if (query === "" && !result) {
    window.location.reload();
    return;
    } 

    router.push("/bids", { scroll: false });
  }

  function handlePageChange(nextPage: number) {
    if (nextPage === initial.page) {
      return;
    }

    router.push(
      buildListHref(initial.filters, nextPage),
      { scroll: false },
    );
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

          <BidTable
            bids={result.items}
            returnTo={returnTo}
          />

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