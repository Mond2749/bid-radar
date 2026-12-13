export interface Organization {
  id: number;
  code: string;
  name: string;
}

export interface Category {
  id: number;
  code: string;
  large_name: string | null;
  middle_name: string | null;
  name: string | null;
}

export interface BidSummary {
  id: number;
  source: string;
  notice_no: string;
  notice_order: string;
  title: string;
  notice_type: string | null;
  contract_method: string | null;
  service_type: string | null;
  budget: number | null;
  estimated_price: number | null;
  announced_at: string | null;
  bid_end_at: string | null;
  issuing_org_name: string | null;
  demand_org_name: string | null;
  category_name: string | null;
  notice_url: string | null;
}

export interface BidAttachment {
  file_sequence: number;
  file_name: string | null;
  file_url: string;
}

export interface BidHistoryItem {
  id: number;
  notice_order: string;
  notice_type: string | null;
  title: string;
  budget: number | null;
  announced_at: string | null;
  bid_end_at: string | null;
}

export interface BidDetail extends BidSummary {
  bid_method: string | null;
  bid_start_at: string | null;
  opening_at: string | null;
  source_updated_at: string | null;
  created_at: string;
  updated_at: string;
  attachments: BidAttachment[];

  is_latest: boolean;
  is_cancelled: boolean;
  is_valid: boolean;

  latest_bid_id: number;
  latest_notice_order: string;
  latest_notice_type: string | null;

  history: BidHistoryItem[];
}

export interface BidListResponse {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  items: BidSummary[];
}

export interface OrganizationStatistics {
  organization_id: number;
  organization_name: string;
  count: number;
}

export interface CategoryStatistics {
  category_id: number;
  category_name: string | null;
  count: number;
}

export interface DailyStatistics {
  date: string;
  count: number;
}

export interface StatisticsResponse {
  total_bids: number;
  open_bids: number;
  closed_bids: number;
  upcoming_bids: number;
  unknown_bids: number;

  today_bids: number;
  closing_soon_bids: number;

  total_budget: number;
  average_budget: number;

  total_organizations: number;
  total_categories: number;

  top_organizations: OrganizationStatistics[];
  top_categories: CategoryStatistics[];
  daily_trend: DailyStatistics[];

  collection: CollectionStatistics;
}

export interface CollectionStatistics {
  total_records: number;
  valid_notices: number;
  cancelled_notices: number;
  superseded_notices: number;
  unknown_notices: number;
}