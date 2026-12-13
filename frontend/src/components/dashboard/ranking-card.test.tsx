import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  RankingCard,
} from "@/components/dashboard/ranking-card";

const items = [
  { id: 1, name: "서울시", count: 100 },
  { id: 2, name: "한국전력공사", count: 50 },
  { id: 3, name: "한국도로공사", count: 25 },
];

function getBarWidths(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      "div[style]",
    ),
  ).map((element) => element.style.width);
}

describe("RankingCard", () => {
  it("renders the ranking title", () => {
    render(
      <RankingCard
        title="발주기관 TOP 10"
        items={items}
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "발주기관 TOP 10",
      }),
    ).toBeInTheDocument();
  });

  it("renders ranking positions and names", () => {
    render(
      <RankingCard title="발주기관" items={items} />,
    );

    for (const rank of ["1", "2", "3"]) {
      expect(
        screen.getByText(rank),
      ).toBeInTheDocument();
    }

    for (const item of items) {
      expect(
        screen.getByText(item.name),
      ).toBeInTheDocument();
    }
  });

  it("formats large counts", () => {
    render(
      <RankingCard
        title="발주기관"
        items={[
          { id: 1, name: "서울시", count: 1500 },
        ]}
      />,
    );

    expect(
      screen.getByText("1,500건"),
    ).toBeInTheDocument();
  });

  it("calculates proportional bar widths", () => {
    const { container } = render(
      <RankingCard title="발주기관" items={items} />,
    );

    expect(getBarWidths(container)).toEqual([
      "100%",
      "50%",
      "25%",
    ]);
  });

  it("handles zero counts without division by zero", () => {
    const { container } = render(
      <RankingCard
        title="발주기관"
        items={[
          { id: 1, name: "서울시", count: 0 },
          { id: 2, name: "한국전력공사", count: 0 },
        ]}
      />,
    );

    expect(getBarWidths(container)).toEqual([
      "0%",
      "0%",
    ]);
  });

  it("renders an empty ranking message", () => {
    render(
      <RankingCard title="발주기관" items={[]} />,
    );

    expect(
      screen.getByText("집계된 데이터가 없습니다."),
    ).toBeInTheDocument();
  });
});