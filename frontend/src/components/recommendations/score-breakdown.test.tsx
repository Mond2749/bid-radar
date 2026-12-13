import {
  render,
  screen,
} from "@testing-library/react";

import {
  describe,
  expect,
  it,
} from "vitest";

import {
  ScoreBreakdown,
} from "@/components/recommendations/score-breakdown";

import {
  createRecommendedBid,
} from "@/test/fixtures/recommendation";

function getBars(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      "div[style]",
    ),
  );
}

describe("ScoreBreakdown", () => {
  it("renders all four scoring categories", () => {
    render(
      <ScoreBreakdown
        breakdown={createRecommendedBid().breakdown}
      />,
    );

    for (const label of [
      "사업 분야",
      "기술 역량",
      "예산 적합성",
      "준비 기간",
    ]) {
      expect(
        screen.getByText(label),
      ).toBeInTheDocument();
    }
  });

  it("renders scores and maximum values", () => {
    render(
      <ScoreBreakdown
        breakdown={createRecommendedBid().breakdown}
      />,
    );

    for (const value of [
      "40 / 40",
      "15 / 30",
      "20 / 20",
      "10 / 10",
    ]) {
      expect(
        screen.getByText(value),
      ).toBeInTheDocument();
    }
  });

  it("calculates progress bar widths", () => {
    const { container } = render(
      <ScoreBreakdown
        breakdown={createRecommendedBid().breakdown}
      />,
    );

    expect(
      getBars(container).map(
        (bar) => bar.style.width,
      ),
    ).toEqual([
      "100%",
      "50%",
      "100%",
      "100%",
    ]);
  });

  it("renders zero scores with empty bars", () => {
    const { container } = render(
      <ScoreBreakdown
        breakdown={{
          business_score: 0,
          technology_score: 0,
          budget_score: 0,
          deadline_score: 0,
        }}
      />,
    );

    expect(
      getBars(container).map(
        (bar) => bar.style.width,
      ),
    ).toEqual([
      "0%",
      "0%",
      "0%",
      "0%",
    ]);
  });

  it("clamps progress bar widths to zero and one hundred", () => {
    const { container } = render(
      <ScoreBreakdown
        breakdown={{
          business_score: 50,
          technology_score: -10,
          budget_score: 30,
          deadline_score: -5,
        }}
      />,
    );

    expect(
      getBars(container).map(
        (bar) => bar.style.width,
      ),
    ).toEqual([
      "100%",
      "0%",
      "100%",
      "0%",
    ]);
  });
});