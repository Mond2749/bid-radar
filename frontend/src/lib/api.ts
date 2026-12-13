import type {
  BidSummary,
  BidDetail,
  BidListResponse,
  Organization,
  Category,
  StatisticsResponse,
} from "@/types/api";

import type {
  RecommendationRequest,
  RecommendationResponse,
} from "@/types/recommendation";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://127.0.0.1:8000/api/v1"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...options,
      headers,
      cache: "no-store",
      signal:
        options.signal ?? AbortSignal.timeout(15000),
    },
  );

  if (!response.ok) {
    throw new ApiError(
      response.status,
      `API 요청 실패 (${response.status})`,
    );
  }

  return response.json() as Promise<T>;
}

export function getStatistics() {
  return apiFetch<StatisticsResponse>(
    "/statistics",
  );
}

export function getBids(
  params: URLSearchParams = new URLSearchParams(),
) {
  return apiFetch<BidListResponse>(
    `/bids?${params.toString()}`,
  );
}

export function getBidDetail(id: number) {
  return apiFetch<BidDetail>(`/bids/${id}`);
}

export function getOrganizations(
  keyword = "",
  limit = 100,
) {
  const params = new URLSearchParams({
    limit: String(limit),
  });

  if (keyword) {
    params.set("keyword", keyword);
  }

  return apiFetch<Organization[]>(
    `/organizations?${params.toString()}`,
  );
}

export function getCategories(limit = 100) {
  return apiFetch<Category[]>(
    `/categories?limit=${limit}`,
  );
}

export async function getRecentBids(
  limit = 5,
): Promise<BidSummary[]> {
  const params = new URLSearchParams({
    page: "1",
    page_size: String(limit),
    sort: "latest",
  });

  const result = await getBids(params);

  return result.items;
}

export function getRecommendations(
  profile: RecommendationRequest,
) {
  return apiFetch<RecommendationResponse>(
    "/recommendations",
    {
      method: "POST",
      body: JSON.stringify(profile),
    },
  );
}