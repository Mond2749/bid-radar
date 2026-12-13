import type {
  BidDetail,
  BidHistoryItem,
} from "@/types/api";

export function createBidHistoryItem(
  overrides: Partial<BidHistoryItem> = {},
): BidHistoryItem {
  return {
    id: 1,
    notice_order: "000",
    notice_type: "등록공고",
    title: "정보보안 시스템 유지보수",
    budget: 50000000,
    announced_at: "2026-12-13T00:00:00Z",
    bid_end_at: "2026-12-31T09:00:00Z",
    ...overrides,
  };
}

export function createBidDetail(
  overrides: Partial<BidDetail> = {},
): BidDetail {
  return {
    id: 1,
    source: "G2B",
    notice_no: "R26BK00000001",
    notice_order: "000",
    title: "정보보안 시스템 유지보수",
    notice_type: "등록공고",
    contract_method: "일반경쟁",
    service_type: "일반용역",
    budget: 50000000,
    estimated_price: 45000000,
    announced_at: "2026-12-13T00:00:00Z",
    bid_end_at: "2026-12-31T09:00:00Z",
    issuing_org_name: "서울시",
    demand_org_name: "서울시 정보보호팀",
    category_name: "정보보안",
    notice_url: "https://www.g2b.go.kr/notice/1",

    bid_method: "전자입찰",
    bid_start_at: "2026-12-15T00:00:00Z",
    opening_at: "2026-12-31T10:00:00Z",
    source_updated_at: "2026-12-13T01:00:00Z",
    created_at: "2026-12-13T02:00:00Z",
    updated_at: "2026-12-13T03:00:00Z",

    attachments: [
      {
        file_sequence: 1,
        file_name: "제안요청서.pdf",
        file_url: "https://www.g2b.go.kr/files/rfp.pdf",
      },
    ],

    is_latest: true,
    is_cancelled: false,
    is_valid: true,

    latest_bid_id: 1,
    latest_notice_order: "000",
    latest_notice_type: "등록공고",

    history: [createBidHistoryItem()],

    ...overrides,
  };
}