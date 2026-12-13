import { render, screen } from "@testing-library/react";

import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { ReactNode } from "react";

import type { DailyStatistics } from "@/types/api";

import {
  DailyTrendChart,
} from "@/components/dashboard/daily-trend-chart";

import {
  createStatistics,
} from "@/test/fixtures/statistics";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({
    children,
  }: {
    children: ReactNode;
  }) => <div>{children}</div>,

  BarChart: ({
    data,
    children,
  }: {
    data: DailyStatistics[];
    children: ReactNode;
  }) => (
    <div>
      <div data-testid="chart-data">
        {JSON.stringify(data)}
      </div>
      {children}
    </div>
  ),

  CartesianGrid: () => null,

  XAxis: ({
    dataKey,
    tickFormatter,
  }: {
    dataKey: string;
    tickFormatter: (value: string) => string;
  }) => (
    <div data-testid="x-axis" data-key={dataKey}>
      {tickFormatter("2026-12-13")}
    </div>
  ),

  YAxis: ({
    allowDecimals,
  }: {
    allowDecimals: boolean;
  }) => (
    <div
      data-testid="y-axis"
      data-allow-decimals={String(allowDecimals)}
    />
  ),

  Tooltip: () => null,

  Bar: ({
    dataKey,
    name,
  }: {
    dataKey: string;
    name: string;
  }) => (
    <div data-testid="chart-bar" data-key={dataKey}>
      {name}
    </div>
  ),
}));

describe("DailyTrendChart", () => {
  it("renders the chart heading and description", () => {
    render(<DailyTrendChart data={[]} />);

    expect(
      screen.getByRole("heading", {
        name: "최근 30일 입찰공고 등록 추이",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "한국 시간 기준 일별 공고 등록 건수",
      ),
    ).toBeInTheDocument();
  });

  it("passes daily statistics to the chart", () => {
    const data = createStatistics().daily_trend;

    render(<DailyTrendChart data={data} />);

    expect(
      JSON.parse(
        screen.getByTestId("chart-data").textContent!,
      ),
    ).toEqual(data);
  });

  it("formats date labels as month and day", () => {
    render(<DailyTrendChart data={[]} />);

    const axis = screen.getByTestId("x-axis");

    expect(axis).toHaveTextContent("12-13");
    expect(axis).toHaveAttribute("data-key", "date");
  });

  it("configures integer counts and bar labels", () => {
    render(<DailyTrendChart data={[]} />);

    expect(
      screen.getByTestId("y-axis"),
    ).toHaveAttribute(
      "data-allow-decimals",
      "false",
    );

    expect(
      screen.getByTestId("chart-bar"),
    ).toHaveAttribute("data-key", "count");

    expect(
      screen.getByTestId("chart-bar"),
    ).toHaveTextContent("공고 건수");
  });

  it("passes empty data without throwing", () => {
    render(<DailyTrendChart data={[]} />);

    expect(
      screen.getByTestId("chart-data"),
    ).toHaveTextContent("[]");
  });
});