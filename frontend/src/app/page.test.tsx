import {
  render,
  screen,
  act,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import DashboardPage from "@/app/page";

import { getStatistics } from "@/lib/api";

import type {
  DailyStatistics,
  StatisticsResponse,
} from "@/types/api";

import {
  createStatistics,
} from "@/test/fixtures/statistics";

vi.mock("@/lib/api", () => ({
  getStatistics: vi.fn(),
}));

vi.mock(
  "@/components/dashboard/daily-trend-chart",
  () => ({
    DailyTrendChart: ({
      data,
    }: {
      data: DailyStatistics[];
    }) => (
      <div data-testid="daily-trend-chart">
        {JSON.stringify(data)}
      </div>
    ),
  }),
);

const mockGetStatistics = vi.mocked(getStatistics);

const ERROR_MESSAGE =
  "통계 데이터를 불러오지 못했습니다. API 서버 상태를 확인하세요.";

function getRefreshButton() {
  return screen.getByRole("button", {
    name: "새로고침",
  });
}

describe("DashboardPage", () => {
  beforeEach(() => {
    mockGetStatistics.mockReset();
  });

  it("renders the dashboard heading", async () => {
    mockGetStatistics.mockResolvedValue(
      createStatistics(),
    );

    render(<DashboardPage />);

    expect(
      screen.getByRole("heading", {
        name: "입찰정보 대시보드",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "나라장터 입찰공고 수집 및 사업 기회 현황",
      ),
    ).toBeInTheDocument();

    await screen.findByText("전체 유효 공고");
  });

  it("requests statistics on initial render", async () => {
    mockGetStatistics.mockResolvedValue(
      createStatistics(),
    );

    render(<DashboardPage />);

    await screen.findByText("전체 유효 공고");

    expect(
      mockGetStatistics,
    ).toHaveBeenCalledTimes(1);
  });

  it("renders the initial loading state", async () => {
    let resolveRequest!: (
      value: StatisticsResponse,
    ) => void;

    mockGetStatistics.mockReturnValue(
      new Promise<StatisticsResponse>((resolve) => {
        resolveRequest = resolve;
      }),
    );

    render(<DashboardPage />);

    expect(getRefreshButton()).toBeDisabled();

    expect(
      screen.queryByText("전체 유효 공고"),
    ).not.toBeInTheDocument();

    await act(async () => {
      resolveRequest(createStatistics());
    });

    expect(getRefreshButton()).toBeEnabled();

    expect(
      screen.getByText("전체 유효 공고"),
    ).toBeInTheDocument();
  });

  it("renders all seven summary cards", async () => {
    mockGetStatistics.mockResolvedValue(
      createStatistics(),
    );

    render(<DashboardPage />);

    await screen.findByText("전체 유효 공고");

    for (const title of [
      "전체 유효 공고",
      "접수 중",
      "오늘 공고",
      "마감 임박",
      "전체 유효 공고 예산 합계",
      "평균 사업 예산",
      "발주기관",
    ]) {
      expect(
        screen.getByText(title),
      ).toBeInTheDocument();
    }

    expect(
      screen.getByText("500.0억원"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("5,000만원"),
    ).toBeInTheDocument();
  });

  it("passes statistics to dashboard components", async () => {
    const stats = createStatistics();

    mockGetStatistics.mockResolvedValue(stats);

    render(<DashboardPage />);

    await screen.findByText("전체 유효 공고");

    expect(
      JSON.parse(
        screen.getByTestId(
          "daily-trend-chart",
        ).textContent!,
      ),
    ).toEqual(stats.daily_trend);

    for (const heading of [
      "데이터 수집 현황",
      "발주기관 TOP 10",
      "사업 분류 TOP 10",
    ]) {
      expect(
        screen.getByRole("heading", {
          name: heading,
        }),
      ).toBeInTheDocument();
    }

    expect(
      screen.getByText("서울시"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("정보보안"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("미분류"),
    ).toBeInTheDocument();
  });

  it("renders the last successful update time", async () => {
    mockGetStatistics.mockResolvedValue(
      createStatistics(),
    );

    render(<DashboardPage />);

    expect(
      await screen.findByText(/조회 시각:/),
    ).toBeInTheDocument();
  });

  it("renders an initial API error", async () => {
    mockGetStatistics.mockRejectedValue(
      new Error("Network failure"),
    );

    render(<DashboardPage />);

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(ERROR_MESSAGE);

    expect(getRefreshButton()).toBeEnabled();

    expect(
      screen.queryByText("전체 유효 공고"),
    ).not.toBeInTheDocument();
  });

  it("refreshes statistics successfully", async () => {
    mockGetStatistics
      .mockResolvedValueOnce(createStatistics())
      .mockResolvedValueOnce(
        createStatistics({
          today_bids: 999,
        }),
      );

    const user = userEvent.setup();

    render(<DashboardPage />);

    await screen.findByText("전체 유효 공고");

    await user.click(getRefreshButton());

    expect(
      await screen.findByText("999"),
    ).toBeInTheDocument();

    expect(
      mockGetStatistics,
    ).toHaveBeenCalledTimes(2);
  });

  it("recovers from an API error after retrying", async () => {
    mockGetStatistics
      .mockRejectedValueOnce(
        new Error("Network failure"),
      )
      .mockResolvedValueOnce(createStatistics());

    const user = userEvent.setup();

    render(<DashboardPage />);

    await screen.findByRole("alert");

    await user.click(getRefreshButton());

    expect(
      await screen.findByText("전체 유효 공고"),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("alert"),
    ).not.toBeInTheDocument();

    expect(
      mockGetStatistics,
    ).toHaveBeenCalledTimes(2);
  });

  it("preserves existing statistics when refresh fails", async () => {
    mockGetStatistics
      .mockResolvedValueOnce(createStatistics())
      .mockRejectedValueOnce(
        new Error("Refresh failed"),
      );

    const user = userEvent.setup();

    render(<DashboardPage />);

    await screen.findByText("전체 유효 공고");

    await user.click(getRefreshButton());

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(ERROR_MESSAGE);

    expect(
      screen.getByText("전체 유효 공고"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("500.0억원"),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(getRefreshButton()).toBeEnabled();
    });
  });
});