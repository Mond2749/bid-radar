import type {
  CollectionStatistics,
  StatisticsResponse,
} from "@/types/api";

export function createCollectionStatistics(
  overrides: Partial<CollectionStatistics> = {},
): CollectionStatistics {
  return {
    total_records: 1066,
    valid_notices: 944,
    cancelled_notices: 59,
    superseded_notices: 63,
    unknown_notices: 0,
    ...overrides,
  };
}

export function createStatistics(
  overrides: Partial<StatisticsResponse> = {},
): StatisticsResponse {
  return {
    total_bids: 944,
    open_bids: 600,
    closed_bids: 200,
    upcoming_bids: 100,
    unknown_bids: 44,

    today_bids: 120,
    closing_soon_bids: 80,

    total_budget: 50000000000,
    average_budget: 50000000,

    total_organizations: 320,
    total_categories: 45,

    top_organizations: [
      {
        organization_id: 1,
        organization_name: "서울시",
        count: 100,
      },
      {
        organization_id: 2,
        organization_name: "한국전력공사",
        count: 50,
      },
    ],

    top_categories: [
      {
        category_id: 1,
        category_name: "정보보안",
        count: 80,
      },
      {
        category_id: 2,
        category_name: null,
        count: 20,
      },
    ],

    daily_trend: [
      { date: "2026-12-11", count: 100 },
      { date: "2026-12-12", count: 0 },
      { date: "2026-12-13", count: 120 },
    ],

    collection: createCollectionStatistics(),

    ...overrides,
  };
}