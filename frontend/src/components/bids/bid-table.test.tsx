import {
  render,
  screen,
  within,
} from "@testing-library/react";

import { describe, expect, it } from "vitest";

import { BidTable } from "@/components/bids/bid-table";

import type { BidSummary } from "@/types/api";


function createBid(
  overrides: Partial<BidSummary> = {},
): BidSummary {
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
    announced_at: "2026-12-13T09:00:00+09:00",
    bid_end_at: "2026-12-31T18:00:00+09:00",
    issuing_org_name: "서울시",
    demand_org_name: "서울시",
    category_name: "정보보안",
    notice_url: "https://www.g2b.go.kr",
    ...overrides,
  };
}


describe("BidTable", () => {
  it("renders table headers", () => {
    render(<BidTable bids={[]} />);

    for (const name of [
      "공고명",
      "발주기관",
      "사업 예산",
      "등록일",
      "마감일",
      "상세",
    ]) {
      expect(
        screen.getByRole("columnheader", { name }),
      ).toBeInTheDocument();
    }
  });

  it("renders an empty search message", () => {
    render(<BidTable bids={[]} />);

    expect(
      screen.getByText(
        "검색 조건에 해당하는 공고가 없습니다.",
      ),
    ).toBeInTheDocument();
  });

  it("renders bid information", () => {
    render(<BidTable bids={[createBid()]} />);

    expect(
      screen.getByRole("link", {
        name: "정보보안 시스템 유지보수",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("R26BK00000001-000"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("서울시"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("정보보안", { exact: true }),
    ).toBeInTheDocument();
  });

  it("renders formatted budget", () => {
    render(<BidTable bids={[createBid()]} />);

    expect(
      screen.getByText("5,000만원"),
    ).toBeInTheDocument();
  });

  it("renders multiple bid rows", () => {
    render(
      <BidTable
        bids={[
          createBid(),
          createBid({
            id: 2,
            title: "SIEM 구축 사업",
          }),
        ]}
      />,
    );

    expect(screen.getAllByRole("row")).toHaveLength(3);

    expect(
      screen.getByRole("link", {
        name: "SIEM 구축 사업",
      }),
    ).toBeInTheDocument();
  });

  it("handles missing organization", () => {
    render(
      <BidTable
        bids={[
          createBid({
            issuing_org_name: null,
          }),
        ]}
      />,
    );

    expect(
      screen.getByText("미확인"),
    ).toBeInTheDocument();
  });

  it("handles missing budget", () => {
    render(
      <BidTable
        bids={[
          createBid({ budget: null }),
        ]}
      />,
    );

    expect(
      screen.getByText("미확인"),
    ).toBeInTheDocument();
  });

  it("omits missing category", () => {
    render(
      <BidTable
        bids={[
          createBid({
            category_name: null,
          }),
        ]}
      />,
    );

    expect(
      screen.queryByText("정보보안", { exact: true }),
    ).not.toBeInTheDocument();
  });

  it("creates a default detail link", () => {
    render(<BidTable bids={[createBid()]} />);

    expect(
      screen.getByRole("link", {
        name: "정보보안 시스템 유지보수",
      }),
    ).toHaveAttribute(
      "href",
      "/bids/1?returnTo=%2Fbids",
    );
  });

  it("preserves search conditions on both links", () => {
    const returnTo = "/bids?page=2&keyword=SIEM";

    render(
      <BidTable
        bids={[createBid()]}
        returnTo={returnTo}
      />,
    );

    const row = screen.getAllByRole("row")[1];
    const links = within(row).getAllByRole("link");

    expect(links).toHaveLength(2);

    for (const link of links) {
      const url = new URL(
        link.getAttribute("href")!,
        "http://localhost",
      );

      expect(url.pathname).toBe("/bids/1");

      expect(
        url.searchParams.get("returnTo"),
      ).toBe(returnTo);
    }
  });

  it("blocks external return paths", () => {
    render(
      <BidTable
        bids={[createBid()]}
        returnTo="https://evil.example/bids"
      />,
    );

    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveAttribute(
        "href",
        "/bids/1?returnTo=%2Fbids",
      );
    }
  });
});