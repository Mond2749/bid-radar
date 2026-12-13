import type { BidSearchFilters } from "@/types/search";

export function buildSearchParams(
  filters: BidSearchFilters,
  page: number = 1,
): URLSearchParams {
  const params = new URLSearchParams();

  params.set("page", String(page));
  params.set("page_size", String(filters.page_size));
  params.set("match", filters.match);
  params.set("status", filters.status);
  params.set("sort", filters.sort);

  const optionalFields = [
    "keyword",
    "min_budget",
    "max_budget",
    "organization",
    "category_id",
  ] as const;

  for (const field of optionalFields) {
    const value = filters[field].trim();

    if (value) {
      params.set(field, value);
    }
  }

  if (filters.deadline_from) {
    params.set(
      "deadline_from",
      `${filters.deadline_from}T00:00:00+09:00`,
    );
  }

  if (filters.deadline_to) {
    params.set(
      "deadline_to",
      `${filters.deadline_to}T23:59:59.999999+09:00`,
    );
  }

  return params;
}