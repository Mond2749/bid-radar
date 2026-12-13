import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  act,
  render,
  screen,
} from "@testing-library/react";

import BidDetailPage from "./page";

import {
  ApiError,
  getBidDetail,
} from "@/lib/api";

import type { BidDetail } from "@/types/api";

const navigation = vi.hoisted(() => ({
  id: "1",
  query: "",
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({
    id: navigation.id,
  }),

  useSearchParams: () =>
    new URLSearchParams(navigation.query),
}));

vi.mock("@/lib/api", () => ({
  getBidDetail: vi.fn(),

  ApiError: class ApiError extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
      this.name = "ApiError";
    }
  },
}));

const mockGetBidDetail =
  vi.mocked(getBidDetail);

function createBid(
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
    bid_method: "전자입찰",
    service_type: "일반용역",
    budget: 100000000,
    estimated_price: 90000000,

    announced_at:
      "2026-12-11T09:00:00+09:00",

    bid_start_at:
      "2026-12-12T09:00:00+09:00",

    bid_end_at:
      "2026-12-31T18:00:00+09:00",

    opening_at:
      "2027-01-04T10:00:00+09:00",

    source_updated_at:
      "2026-12-11T09:00:00+09:00",

    issuing_org_name: "테스트 발주기관",
    demand_org_name: "테스트 수요기관",
    category_name: "정보보안",

    notice_url:
      "https://www.g2b.go.kr/",

    created_at:
      "2026-12-11T09:00:00+09:00",

    updated_at:
      "2026-12-11T09:00:00+09:00",

    is_latest: true,
    is_cancelled: false,
    is_valid: true,

    latest_bid_id: 1,
    latest_notice_order: "000",
    latest_notice_type: "등록공고",

    attachments: [
      {
        file_sequence: 1,
        file_name: "제안요청서.pdf",
        file_url:
          "https://www.g2b.go.kr/test.pdf",
      },
    ],

    history: [
      {
        id: 1,
        notice_order: "000",
        notice_type: "등록공고",
        title: "정보보안 시스템 유지보수",
        budget: 100000000,

        announced_at:
          "2026-12-11T09:00:00+09:00",

        bid_end_at:
          "2026-12-31T18:00:00+09:00",
      },
    ],

    ...overrides,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>(
    (res, rej) => {
      resolve = res;
      reject = rej;
    },
  );

  return { promise, resolve, reject };
}

async function renderLoadedPage() {
  const view = render(<BidDetailPage />);

  await screen.findByRole("heading", {
    name: "정보보안 시스템 유지보수",
    level: 1,
  });

  return view;
}

describe("BidDetailPage", () => {
  beforeEach(() => {
    navigation.id = "1";
    navigation.query = "";

    mockGetBidDetail.mockReset();

    mockGetBidDetail.mockResolvedValue(
      createBid(),
    );
  });

  it("displays loading state", async () => {
    const pending = deferred<BidDetail>();

    mockGetBidDetail.mockReturnValue(
      pending.promise,
    );

    render(<BidDetailPage />);

    expect(
      screen.getByText(
        "공고 정보를 불러오고 있습니다.",
      ),
    ).toBeInTheDocument();

    await act(async () => {
      pending.resolve(createBid());
    });

    expect(
      screen.queryByText(
        "공고 정보를 불러오고 있습니다.",
      ),
    ).not.toBeInTheDocument();
  });

  it("fetches detail using the route ID", async () => {
    await renderLoadedPage();

    expect(mockGetBidDetail)
      .toHaveBeenCalledWith(1);

    expect(mockGetBidDetail)
      .toHaveBeenCalledTimes(1);
  });

  it("renders the bid title and notice number", async () => {
    await renderLoadedPage();

    expect(
      screen.getByRole("heading", {
        name: "정보보안 시스템 유지보수",
        level: 1,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "공고번호: R26BK00000001-000",
      ),
    ).toBeInTheDocument();
  });

  it("renders detail sections and attachments", async () => {
    await renderLoadedPage();

    expect(
      screen.getByRole("heading", {
        name: "공고 변경 이력",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "첨부파일",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("제안요청서.pdf"),
    ).toBeInTheDocument();
  });

  it("renders latest valid notice status", async () => {
    await renderLoadedPage();

    expect(
      screen.getByRole("heading", {
        name: "최신 유효 공고입니다.",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("alert"),
    ).not.toBeInTheDocument();
  });

  it("handles a missing bid", async () => {
    mockGetBidDetail.mockRejectedValue(
      new ApiError(404, "Not found"),
    );

    render(<BidDetailPage />);

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(
      "존재하지 않는 입찰공고입니다.",
    );
  });

  it("handles a server error", async () => {
    mockGetBidDetail.mockRejectedValue(
      new ApiError(500, "Server error"),
    );

    render(<BidDetailPage />);

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(
      "공고 정보를 불러오지 못했습니다.",
    );
  });

  it("handles a network error", async () => {
    mockGetBidDetail.mockRejectedValue(
      new Error("Network unavailable"),
    );

    render(<BidDetailPage />);

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(
      "공고 정보를 불러오지 못했습니다.",
    );
  });

  it.each([
    "invalid-id",
    "0",
    "-1",
    "9007199254740992",
  ])("rejects invalid bid ID: %s", (id) => {
    navigation.id = id;

    render(<BidDetailPage />);

    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent(
      "잘못된 공고 ID입니다.",
    );

    expect(mockGetBidDetail)
      .not.toHaveBeenCalled();
  });

  it("preserves a valid return path", async () => {
    navigation.query = new URLSearchParams({
      returnTo:
        "/bids?keyword=SIEM&page=2",
    }).toString();

    await renderLoadedPage();

    const link = screen.getByRole("link", {
      name: "입찰공고 목록",
    });

    const href = link.getAttribute("href");

    const url = new URL(
      href!,
      "http://localhost",
    );

    expect(url.pathname).toBe("/bids");

    expect(
      url.searchParams.get("keyword"),
    ).toBe("SIEM");

    expect(
      url.searchParams.get("page"),
    ).toBe("2");
  });

  it("blocks an external return path", async () => {
    navigation.query = new URLSearchParams({
      returnTo: "https://example.com/",
    }).toString();

    await renderLoadedPage();

    expect(
      screen.getByRole("link", {
        name: "입찰공고 목록",
      }),
    ).toHaveAttribute("href", "/bids");
  });

  it("ignores stale detail responses after route changes", async () => {
    const pending = deferred<BidDetail>();

    mockGetBidDetail
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(
        createBid({
          id: 2,
          title: "새로운 입찰공고",
          latest_bid_id: 2,
        }),
      );

    const { rerender } = render(
      <BidDetailPage />,
    );

    navigation.id = "2";

    rerender(<BidDetailPage />);

    expect(
      await screen.findByRole("heading", {
        name: "새로운 입찰공고",
        level: 1,
      }),
    ).toBeInTheDocument();

    await act(async () => {
      pending.resolve(createBid());
    });

    expect(
      screen.queryByRole("heading", {
        name: "정보보안 시스템 유지보수",
        level: 1,
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "새로운 입찰공고",
        level: 1,
      }),
    ).toBeInTheDocument();
  });
});