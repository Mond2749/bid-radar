"use client";

import type { FormEvent } from "react";
import { Search, RotateCcw } from "lucide-react";

import type { Category } from "@/types/api";
import type { BidSearchFilters } from "@/types/search";

interface Props {
  filters: BidSearchFilters;
  categories: Category[];
  loading: boolean;
  onChange: (filters: BidSearchFilters) => void;
  onSearch: () => void;
  onReset: () => void;
}

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-blue-500";

const labelClass =
  "mb-2 block text-xs font-medium text-slate-400";

export function BidFilters({
  filters,
  categories,
  loading,
  onChange,
  onSearch,
  onReset,
}: Props) {
  function update<K extends keyof BidSearchFilters>(
    key: K,
    value: BidSearchFilters[K],
  ) {
    onChange({
      ...filters,
      [key]: value,
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (loading) {
      return;
    }

    onSearch();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-xl border border-slate-800 bg-slate-950 p-6"
    >
      <div>
        <label
          htmlFor="bid-keyword"
          className={labelClass}
        >
          검색 키워드
        </label>

        <div className="flex gap-3">
          <input
            id="bid-keyword"
            className={inputClass}
            value={filters.keyword}
            maxLength={300}
            placeholder="정보보안, SIEM, 유지보수"
            onChange={(e) =>
              update("keyword", e.target.value)
            }
          />

          <button
            type="submit"
            disabled={loading}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            검색
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-500">
          여러 키워드는 쉼표로 구분하세요.
          최대 10개까지 검색할 수 있습니다.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label
            htmlFor="bid-match"
            className={labelClass}
          >
            검색 조건
          </label>

          <select
            id="bid-match"
            className={inputClass}
            value={filters.match}
            onChange={(e) =>
              update(
                "match",
                e.target.value as BidSearchFilters["match"],
              )
            }
          >
            <option value="or">OR - 하나 이상 포함</option>
            <option value="and">AND - 모두 포함</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="bid-status"
            className={labelClass}
          >
            공고 상태
          </label>

          <select
            id="bid-status"
            className={inputClass}
            value={filters.status}
            onChange={(e) =>
              update(
                "status",
                e.target.value as BidSearchFilters["status"],
              )
            }
          >
            <option value="all">전체 공고</option>
            <option value="open">접수 중</option>
            <option value="upcoming">접수 예정</option>
            <option value="closed">접수 마감</option>
            <option value="unknown">상태 미확인</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="bid-min-budget"
            className={labelClass}
          >
            최소 예산 (원)
          </label>

          <input
            id="bid-min-budget"
            type="text"
            inputMode="numeric"
            maxLength={19}
            className={inputClass}
            value={filters.min_budget}
            placeholder="10000000"
            onChange={(e) =>
              update("min_budget", e.target.value)
            }
          />
        </div>

        <div>
          <label
            htmlFor="bid-max-budget"
            className={labelClass}
          >
            최대 예산 (원)
          </label>

          <input
            id="bid-max-budget"
            type="text"
            inputMode="numeric"
            maxLength={19}
            className={inputClass}
            value={filters.max_budget}
            placeholder="1000000000"
            onChange={(e) =>
              update("max_budget", e.target.value)
            }
          />
        </div>

        <div>
          <label
            htmlFor="bid-organization"
            className={labelClass}
          >
            발주기관
          </label>

          <input
            id="bid-organization"
            className={inputClass}
            value={filters.organization}
            maxLength={100}
            placeholder="한국전력공사"
            onChange={(e) =>
              update("organization", e.target.value)
            }
          />
        </div>

        <div>
          <label
            htmlFor="bid-category"
            className={labelClass}
          >
            사업 분류
          </label>

          <select
            id="bid-category"
            className={inputClass}
            value={filters.category_id}
            onChange={(e) =>
              update("category_id", e.target.value)
            }
          >
            <option value="">전체 분류</option>

            {categories.map((category) => (
              <option
                key={category.id}
                value={category.id}
              >
                {category.name ?? category.code}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="bid-deadline-from"
            className={labelClass}
          >
            마감일 시작
          </label>

          <input
            id="bid-deadline-from"
            type="date"
            className={inputClass}
            value={filters.deadline_from}
            onChange={(e) =>
              update("deadline_from", e.target.value)
            }
          />
        </div>

        <div>
          <label
            htmlFor="bid-deadline-to"
            className={labelClass}
          >
            마감일 종료
          </label>

          <input
            id="bid-deadline-to"
            type="date"
            className={inputClass}
            value={filters.deadline_to}
            onChange={(e) =>
              update("deadline_to", e.target.value)
            }
          />
        </div>

        <div>
          <label
            htmlFor="bid-sort"
            className={labelClass}
          >
            정렬 기준
          </label>

          <select
            id="bid-sort"
            className={inputClass}
            value={filters.sort}
            onChange={(e) =>
              update(
                "sort",
                e.target.value as BidSearchFilters["sort"],
              )
            }
          >
            <option value="latest">최신 등록순</option>
            <option value="oldest">오래된 등록순</option>
            <option value="budget_desc">예산 높은순</option>
            <option value="budget_asc">예산 낮은순</option>
            <option value="deadline">마감 임박순</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="bid-page-size"
            className={labelClass}
          >
            페이지당 공고 수
          </label>

          <select
            id="bid-page-size"
            className={inputClass}
            value={filters.page_size}
            onChange={(e) =>
              update("page_size", Number(e.target.value))
            }
          >
            <option value={10}>10개</option>
            <option value={20}>20개</option>
            <option value={50}>50개</option>
            <option value={100}>100개</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end border-t border-slate-800 pt-4">
        <button
          type="button"
          disabled={loading}
          onClick={onReset}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:bg-slate-800 disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          필터 초기화
        </button>
      </div>
    </form>
  );
}