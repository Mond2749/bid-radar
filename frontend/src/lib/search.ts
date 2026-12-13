import {
  DEFAULT_FILTERS,
  type BidSearchFilters,
} from "@/types/search";

const MAX_BIGINT = BigInt("9223372036854775807");
const MAX_PAGE = 1000000;

const OPTIONAL_FIELDS = [
  "keyword",
  "min_budget",
  "max_budget",
  "organization",
  "category_id",
  "deadline_from",
  "deadline_to",
] as const;

function isValidInteger(
  value: string,
  minimum = BigInt(0),
): boolean {
  if (!/^\d{1,19}$/.test(value)) {
    return false;
  }

  const number = BigInt(value);

  return number >= minimum && number <= MAX_BIGINT;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  if (value.startsWith("0000")) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function normalizeFilters(
  filters: BidSearchFilters,
): BidSearchFilters {
  return {
    ...filters,
    keyword: filters.keyword
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean)
      .join(","),
    organization: filters.organization.trim(),
    min_budget: filters.min_budget.trim(),
    max_budget: filters.max_budget.trim(),
    category_id: filters.category_id.trim(),
  };
}

export function validateFilters(
  filters: BidSearchFilters,
): string | null {
  const keywords = filters.keyword
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);

  if (
    filters.keyword.length > 300 ||
    keywords.length > 10 ||
    (filters.keyword.trim() && keywords.length === 0)
  ) {
    return "검색 키워드는 최대 300자, 10개까지 입력하세요.";
  }

  for (const value of [
    filters.min_budget,
    filters.max_budget,
  ]) {
    if (value && !isValidInteger(value)) {
      return "예산은 0 이상의 정수로 입력하세요. 허용 범위를 초과할 수 없습니다.";
    }
  }

  if (
    filters.min_budget &&
    filters.max_budget &&
    BigInt(filters.min_budget) >
      BigInt(filters.max_budget)
  ) {
    return "최소 예산은 최대 예산보다 클 수 없습니다.";
  }

  if (filters.organization.length > 100) {
    return "발주기관은 100자까지 입력할 수 있습니다.";
  }

  if (
    filters.category_id &&
    !isValidInteger(filters.category_id, BigInt(1))
  ) {
    return "올바른 사업 분류를 선택하세요.";
  }

  for (const value of [
    filters.deadline_from,
    filters.deadline_to,
  ]) {
    if (value && !isValidDate(value)) {
      return "올바른 마감일을 입력하세요.";
    }
  }

  if (
    filters.deadline_from &&
    filters.deadline_to &&
    filters.deadline_from > filters.deadline_to
  ) {
    return "마감일 시작 날짜는 종료 날짜보다 늦을 수 없습니다.";
  }

  if (!["or", "and"].includes(filters.match)) {
    return "올바른 검색 조건을 선택하세요.";
  }

  if (
    !["all", "open", "closed", "upcoming", "unknown"]
      .includes(filters.status)
  ) {
    return "올바른 공고 상태를 선택하세요.";
  }

  if (
    !["latest", "oldest", "budget_desc", "budget_asc", "deadline"]
      .includes(filters.sort)
  ) {
    return "올바른 정렬 기준을 선택하세요.";
  }

  if (![10, 20, 50, 100].includes(filters.page_size)) {
    return "올바른 페이지당 공고 수를 선택하세요.";
  }

  return null;
}

export function buildUrlParams(
  filters: BidSearchFilters,
  page = 1,
): URLSearchParams {
  const params = new URLSearchParams();

  if (page !== 1) {
    params.set("page", String(page));
  }

  if (filters.page_size !== DEFAULT_FILTERS.page_size) {
    params.set("page_size", String(filters.page_size));
  }

  if (filters.match !== DEFAULT_FILTERS.match) {
    params.set("match", filters.match);
  }

  if (filters.status !== DEFAULT_FILTERS.status) {
    params.set("status", filters.status);
  }

  if (filters.sort !== DEFAULT_FILTERS.sort) {
    params.set("sort", filters.sort);
  }

  for (const field of OPTIONAL_FIELDS) {
    const value = filters[field].trim();

    if (value) {
      params.set(field, value);
    }
  }

  return params;
}

export function parseSearchParams(
  params: URLSearchParams,
): {
  filters: BidSearchFilters;
  page: number;
  error: string | null;
} {
  const filters = { ...DEFAULT_FILTERS };

  for (const field of OPTIONAL_FIELDS) {
    filters[field] = params.get(field) ?? "";
  }

  filters.match = (
    params.get("match") ?? DEFAULT_FILTERS.match
  ) as BidSearchFilters["match"];

  filters.status = (
    params.get("status") ?? DEFAULT_FILTERS.status
  ) as BidSearchFilters["status"];

  filters.sort = (
    params.get("sort") ?? DEFAULT_FILTERS.sort
  ) as BidSearchFilters["sort"];

  filters.page_size = Number(
    params.get("page_size") ?? DEFAULT_FILTERS.page_size,
  );

  const rawPage = params.get("page") ?? "1";
  const page = Number(rawPage);

  const error = validateFilters(filters);

  if (
    !/^\d+$/.test(rawPage) ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > MAX_PAGE
  ) {
    return {
      filters: { ...DEFAULT_FILTERS },
      page: 1,
      error: "잘못된 페이지 번호입니다.",
    };
  }

  if (error) {
    return {
      filters: { ...DEFAULT_FILTERS },
      page: 1,
      error,
    };
  }

  return {
    filters: normalizeFilters(filters),
    page,
    error: null,
  };
}

export function buildSearchParams(
  filters: BidSearchFilters,
  page = 1,
): URLSearchParams {
  const params = buildUrlParams(filters, page);

  params.set("page", String(page));
  params.set("page_size", String(filters.page_size));
  params.set("match", filters.match);
  params.set("status", filters.status);
  params.set("sort", filters.sort);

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

export function buildListHref(
  filters: BidSearchFilters,
  page = 1,
): string {
  const query = buildUrlParams(filters, page).toString();

  return query ? `/bids?${query}` : "/bids";
}

export function getSafeReturnPath(
  value: string | null,
): string {
  if (!value) {
    return "/bids";
  }

  try {
    const url = new URL(value, "http://localhost");

    if (
      url.origin !== "http://localhost" ||
      url.pathname !== "/bids"
    ) {
      return "/bids";
    }

    const parsed = parseSearchParams(url.searchParams);

    if (parsed.error) {
      return "/bids";
    }

    return buildListHref(parsed.filters, parsed.page);
  } catch {
    return "/bids";
  }
}

export function buildBidDetailHref(
  id: number,
  returnTo = "/bids",
): string {
  const params = new URLSearchParams({
    returnTo: getSafeReturnPath(returnTo),
  });

  return `/bids/${id}?${params.toString()}`;
}