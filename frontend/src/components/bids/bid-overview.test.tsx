import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BidOverview } from "@/components/bids/bid-overview";
import { createBidDetail } from "@/test/fixtures/bid";

describe("BidOverview", () => {
  it("renders the notice title and identifier", () => {
    render(<BidOverview bid={createBidDetail()} />);

    expect(
      screen.getByRole("heading", {
        name: "정보보안 시스템 유지보수",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("공고번호: R26BK00000001-000"),
    ).toBeInTheDocument();
  });

  it("renders notice metadata and budget", () => {
    render(<BidOverview bid={createBidDetail()} />);

    for (const text of [
      "나라장터",
      "등록공고",
      "정보보안",
      "50,000,000원",
      "서울시",
      "일반경쟁",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("handles missing metadata", () => {
    render(
      <BidOverview
        bid={createBidDetail({
          notice_type: null,
          category_name: null,
          issuing_org_name: null,
          contract_method: null,
          budget: null,
          bid_end_at: null,
        })}
      />,
    );

    expect(
      screen.queryByText("등록공고"),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText("정보보안"),
    ).not.toBeInTheDocument();

    expect(screen.getAllByText("미확인")).toHaveLength(4);
  });

  it("renders a safe original notice link", () => {
    render(<BidOverview bid={createBidDetail()} />);

    const link = screen.getByRole("link", {
      name: "나라장터 원본 공고 보기",
    });

    expect(link).toHaveAttribute(
      "href",
      "https://www.g2b.go.kr/notice/1",
    );

    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it.each([
    null,
    "https://evil.example/notice",
  ])("handles unavailable or unsafe original URL: %s", (url) => {
    render(
      <BidOverview
        bid={createBidDetail({
          notice_url: url,
        })}
      />,
    );

    expect(
      screen.queryByRole("link"),
    ).not.toBeInTheDocument();

    expect(
      screen.getByText(
        "확인된 나라장터 원본 링크가 없습니다.",
      ),
    ).toBeInTheDocument();
  });
});