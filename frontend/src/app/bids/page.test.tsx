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
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import BidsPage from "./page";

import {
  getBids,
  getCategories,
} from "@/lib/api";

import type {
  BidListResponse,
  BidSummary,
  Category,
} from "@/types/api";

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  query: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => navigation,

  useSearchParams: () =>
    new URLSearchParams(navigation.query),
}));

vi.mock("@/lib/api", () => ({
  getBids: vi.fn(),
  getCategories: vi.fn(),
}));

const mockGetBids = vi.mocked(getBids);
const mockGetCategories = vi.mocked(getCategories);

const sampleBid: BidSummary = {
  id: 1,
  source: "G2B",
  notice_no: "R26BK00000001",
  notice_order: "000",
  title: "정보보안 시스템 유지보수",
  notice_type: "등록공고",
  contract_method: "일반경쟁",
  service_type: "일반용역",
  budget: 100000000,
  estimated_price: 90000000,
  announced_at: "2026-12-11T09:00:00+09:00",
  bid_end_at: "2026-12-31T18:00:00+09:00",
  issuing_org_name: "테스트 발주기관",
  demand_org_name: "테스트 수요기관",
  category_name: "정보보안",
  notice_url: "https://www.g2b.go.kr/",
};

const sampleCategory: Category = {
  id: 1,
  code: "ICT",
  large_name: "정보통신",
  middle_name: "정보보호",
  name: "정보보안",
};

function createResponse(
  overrides: Partial<BidListResponse> = {},
): BidListResponse {
  return {
    total: 45,
    page: 1,
    page_size: 20,
    total_pages: 3,
    items: [sampleBid],
    ...overrides,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

async function renderLoadedPage() {
  const view = render(<BidsPage />);

  await screen.findByRole("heading", {
    name: /검색 결과/,
  });

  return view;
}

function getSearchButton() {
  return screen.getByRole("button", {
    name: "검색",
  });
}

function getResetButton() {
  return screen.getByRole("button", {
    name: "필터 초기화",
  });
}

describe("BidsPage", () => {
  beforeEach(() => {
    navigation.query = "";

    navigation.push.mockReset();
    navigation.replace.mockReset();

    mockGetBids.mockReset();
    mockGetCategories.mockReset();

    mockGetBids.mockResolvedValue(
      createResponse(),
    );

    mockGetCategories.mockResolvedValue([
      sampleCategory,
    ]);
  });

  it("renders the search page heading", async () => {
    await renderLoadedPage();

    expect(
      screen.getByRole("heading", {
        name: "입찰공고 검색",
      }),
    ).toBeInTheDocument();
  });

  it("displays loading state while fetching bids", async () => {
    const pending = deferred<BidListResponse>();

    mockGetBids.mockReturnValue(pending.promise);

    render(<BidsPage />);

    expect(
      screen.getByText(
        "입찰공고를 검색하고 있습니다.",
      ),
    ).toBeInTheDocument();

    expect(getSearchButton()).toBeDisabled();

    await act(async () => {
      pending.resolve(createResponse());
    });

    expect(getSearchButton()).toBeEnabled();
  });

  it("fetches bids using default search parameters", async () => {
    await renderLoadedPage();

    expect(mockGetBids).toHaveBeenCalledTimes(1);

    const params = mockGetBids.mock.calls[0][0]!;

    expect(params.get("page")).toBe("1");
    expect(params.get("page_size")).toBe("20");
    expect(params.get("status")).toBe("all");
    expect(params.get("sort")).toBe("latest");
  });

  it("fetches category metadata", async () => {
    await renderLoadedPage();

    expect(mockGetCategories)
      .toHaveBeenCalledWith(500);

    await waitFor(() => {
      expect(
        screen.getByRole("option", {
          name: /정보보안/,
        }),
      ).toBeInTheDocument();
    });
  });

  it("renders returned bid information", async () => {
    await renderLoadedPage();

    expect(
      screen.getByRole("link", {
        name: sampleBid.title,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("테스트 발주기관"),
    ).toBeInTheDocument();
  });

  it("renders total count and page information", async () => {
    await renderLoadedPage();

    expect(
      screen.getByText("45건"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("1 / 3 페이지"),
    ).toBeInTheDocument();
  });

  it("renders an empty result", async () => {
    mockGetBids.mockResolvedValue(
      createResponse({
        total: 0,
        total_pages: 0,
        items: [],
      }),
    );

    await renderLoadedPage();

    expect(
      screen.getByText(
        "검색 조건에 해당하는 공고가 없습니다.",
      ),
    ).toBeInTheDocument();

    expect(
      screen.queryByText(/\/ 0 페이지/),
    ).not.toBeInTheDocument();
  });

  it("displays an API error", async () => {
    mockGetBids.mockRejectedValue(
      new Error("API unavailable"),
    );

    render(<BidsPage />);

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(
      "입찰공고를 불러오지 못했습니다.",
    );

    expect(getSearchButton()).toBeEnabled();

    expect(
      screen.queryByRole("table"),
    ).not.toBeInTheDocument();
  });

  it("continues searching when categories fail", async () => {
    mockGetCategories.mockRejectedValue(
      new Error("Category API unavailable"),
    );

    await renderLoadedPage();

    expect(
      await screen.findByText(
        /사업 분류 목록을 불러오지 못했습니다/,
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("table"),
    ).toBeInTheDocument();
  });

  it("restores filters from URL parameters", async () => {
    navigation.query =
      "keyword=SIEM&status=open&page_size=10";

    await renderLoadedPage();

    expect(
      screen.getByLabelText("검색 키워드"),
    ).toHaveValue("SIEM");

    expect(
      screen.getByLabelText("공고 상태"),
    ).toHaveValue("open");

    expect(
      screen.getByLabelText("페이지당 공고 수"),
    ).toHaveValue("10");
  });

  it("rejects invalid URL parameters", async () => {
    navigation.query = "page=0";

    render(<BidsPage />);

    expect(
      await screen.findByRole("alert"),
    ).toBeInTheDocument();

    expect(mockGetBids).not.toHaveBeenCalled();
  });

  it("redirects an out-of-range page", async () => {
    navigation.query = "page=99";

    mockGetBids.mockResolvedValue(
      createResponse({
        page: 99,
        total_pages: 3,
        items: [],
      }),
    );

    render(<BidsPage />);

    await waitFor(() => {
      expect(navigation.replace)
        .toHaveBeenCalledWith(
          "/bids?page=3",
          { scroll: false },
        );
    });
  });

  it("redirects an out-of-range empty result to page one", async () => {
    navigation.query = "page=5";

    mockGetBids.mockResolvedValue(
      createResponse({
        total: 0,
        page: 5,
        total_pages: 0,
        items: [],
      }),
    );

    render(<BidsPage />);

    await waitFor(() => {
      expect(navigation.replace)
        .toHaveBeenCalledWith(
          "/bids",
          { scroll: false },
        );
    });
  });

  it("navigates using a new search keyword", async () => {
    const user = userEvent.setup();

    await renderLoadedPage();

    await user.type(
      screen.getByLabelText("검색 키워드"),
      "SIEM",
    );

    await user.click(getSearchButton());

    expect(navigation.push)
      .toHaveBeenCalledWith(
        "/bids?keyword=SIEM",
        { scroll: false },
      );
  });

  it("normalizes keyword whitespace before navigation", async () => {
    const user = userEvent.setup();

    await renderLoadedPage();

    await user.type(
      screen.getByLabelText("검색 키워드"),
      " SIEM , DLP ",
    );

    await user.click(getSearchButton());

    const href = navigation.push.mock.calls[0][0];

    const url = new URL(
      href,
      "http://localhost",
    );

    expect(
      url.searchParams.get("keyword"),
    ).toBe("SIEM,DLP");
  });

  it("rejects an invalid budget range", async () => {
    const user = userEvent.setup();

    await renderLoadedPage();

    await user.type(
      screen.getByLabelText("최소 예산 (원)"),
      "100000000",
    );

    await user.type(
      screen.getByLabelText("최대 예산 (원)"),
      "10000000",
    );

    await user.click(getSearchButton());

    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent("예산");

    expect(navigation.push)
      .not.toHaveBeenCalled();
  });

  it("does not navigate when search filters are unchanged", async () => {
    const user = userEvent.setup();

    await renderLoadedPage();

    await user.click(getSearchButton());

    expect(navigation.push)
      .not.toHaveBeenCalled();

    expect(mockGetBids)
      .toHaveBeenCalledTimes(1);
  });

  it("resets search filters", async () => {
    const user = userEvent.setup();

    navigation.query =
      "keyword=SIEM&status=open";

    await renderLoadedPage();

    await user.click(getResetButton());

    expect(
      screen.getByLabelText("검색 키워드"),
    ).toHaveValue("");

    expect(
      screen.getByLabelText("공고 상태"),
    ).toHaveValue("all");

    expect(navigation.push)
      .toHaveBeenCalledWith(
        "/bids",
        { scroll: false },
      );
  });

  it("navigates to the next result page", async () => {
    const user = userEvent.setup();

    await renderLoadedPage();

    await user.click(
      screen.getByRole("button", {
        name: "다음 페이지",
      }),
    );

    expect(navigation.push)
      .toHaveBeenCalledWith(
        "/bids?page=2",
        { scroll: false },
      );
  });

  it("ignores a stale response after the URL changes", async () => {
    const pending = deferred<BidListResponse>();

    mockGetBids
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(
        createResponse({
          total: 1,
          total_pages: 1,
          items: [
            {
              ...sampleBid,
              id: 2,
              title: "새로운 검색 결과",
            },
          ],
        }),
      );

    const { rerender } = render(<BidsPage />);

    navigation.query = "keyword=DLP";

    rerender(<BidsPage />);

    expect(
      await screen.findByRole("link", {
        name: "새로운 검색 결과",
      }),
    ).toBeInTheDocument();

    await act(async () => {
      pending.resolve(createResponse());
    });

    expect(
      screen.queryByRole("link", {
        name: sampleBid.title,
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "새로운 검색 결과",
      }),
    ).toBeInTheDocument();
  });
});
