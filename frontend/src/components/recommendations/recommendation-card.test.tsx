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
  RecommendationCard,
} from "@/components/recommendations/recommendation-card";

import {
  createRecommendedBid,
} from "@/test/fixtures/recommendation";

import {
  createBidDetail,
} from "@/test/fixtures/bid";

describe("RecommendationCard", () => {
  it("renders notice title and identifier", () => {
    render(
      <RecommendationCard
        item={createRecommendedBid()}
      />,
    );

    expect(
      screen.getByRole("link", {
        name: "정보보안 시스템 유지보수",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("R26BK00000001-000"),
    ).toBeInTheDocument();
  });

  it("renders recommendation score and grade", () => {
    render(
      <RecommendationCard
        item={createRecommendedBid()}
      />,
    );

    expect(
      screen.getByText("85"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("적극 추천"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("적합도"),
    ).toBeInTheDocument();
  });

  it.each([
    [80, "적극 추천", "text-emerald-400"],
    [60, "추천", "text-blue-400"],
    [40, "검토 필요", "text-amber-400"],
    [39, "낮은 적합도", "text-slate-400"],
  ] as const)(
    "renders the correct score color at %s",
    (score, grade, color) => {
      render(
        <RecommendationCard
          item={createRecommendedBid({
            score,
            grade,
          })}
        />,
      );

      expect(
        screen.getByText(grade),
      ).toHaveClass(color);

      expect(
        screen.getByText(String(score)),
      ).toHaveClass(color);
    },
  );

  it("renders organization budget and deadline", () => {
    render(
      <RecommendationCard
        item={createRecommendedBid()}
      />,
    );

    expect(
      screen.getByText("서울시"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("50,000,000원"),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/마감:.*18:00/),
    ).toBeInTheDocument();
  });

  it("renders matched keywords", () => {
    render(
      <RecommendationCard
        item={createRecommendedBid()}
      />,
    );

    for (const text of [
      "일치하는 사업 분야",
      "일치하는 보유 기술",
      "정보보안",
      "유지보수",
      "시스템",
    ]) {
      expect(
        screen.getByText(text),
      ).toBeInTheDocument();
    }
  });

  it("hides empty keyword sections", () => {
    render(
      <RecommendationCard
        item={createRecommendedBid({
          matched_business_keywords: [],
          matched_technology_keywords: [],
        })}
      />,
    );

    expect(
      screen.queryByText("일치하는 사업 분야"),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText("일치하는 보유 기술"),
    ).not.toBeInTheDocument();
  });

  it("renders recommendation reasons", () => {
    const item = createRecommendedBid();

    render(
      <RecommendationCard item={item} />,
    );

    expect(
      screen.getByRole("heading", {
        name: "추천 근거",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole("listitem"),
    ).toHaveLength(item.reasons.length);

    for (const reason of item.reasons) {
      expect(
        screen.getByText(reason),
      ).toBeInTheDocument();
    }
  });

  it("handles missing bid metadata", () => {
    render(
      <RecommendationCard
        item={createRecommendedBid({
          bid: createBidDetail({
            issuing_org_name: null,
            budget: null,
            bid_end_at: null,
          }),
        })}
      />,
    );

    expect(
      screen.getByText("발주기관 미확인"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("미확인"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("마감: 미확인"),
    ).toBeInTheDocument();
  });

  it("creates both bid detail links", () => {
    render(
      <RecommendationCard
        item={createRecommendedBid()}
      />,
    );

    const links = screen.getAllByRole("link");

    expect(links).toHaveLength(2);

    for (const link of links) {
      expect(link).toHaveAttribute(
        "href",
        "/bids/1",
      );
    }
  });
});