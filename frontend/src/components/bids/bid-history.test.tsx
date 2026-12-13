import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BidHistory } from "@/components/bids/bid-history";

import {
  createBidDetail,
  createBidHistoryItem,
} from "@/test/fixtures/bid";

function createHistoryBid() {
  return createBidDetail({
    id: 1,
    is_latest: false,
    is_valid: false,
    latest_bid_id: 2,
    latest_notice_order: "001",
    latest_notice_type: "변경공고",
    history: [
      createBidHistoryItem({
        id: 2,
        notice_order: "001",
        notice_type: "변경공고",
        title: "변경된 정보보안 사업",
        budget: 60000000,
      }),
      createBidHistoryItem(),
    ],
  });
}

describe("BidHistory", () => {
  it("renders the history count", () => {
    render(<BidHistory bid={createHistoryBid()} />);

    expect(
      screen.getByText("공고 변경 이력"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("수집된 공고 차수 2건"),
    ).toBeInTheDocument();
  });

  it("renders notice orders and titles", () => {
    render(<BidHistory bid={createHistoryBid()} />);

    expect(screen.getByText("000차")).toBeInTheDocument();
    expect(screen.getByText("001차")).toBeInTheDocument();

    expect(
      screen.getByText("변경된 정보보안 사업"),
    ).toBeInTheDocument();
  });

  it("marks current and latest notices", () => {
    render(<BidHistory bid={createHistoryBid()} />);

    expect(
      screen.getByText("현재 조회"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("최신 공고"),
    ).toBeInTheDocument();
  });

  it("renders cancelled history items", () => {
    render(
      <BidHistory
        bid={createBidDetail({
          history: [
            createBidHistoryItem({
              notice_type: "취소공고",
            }),
          ],
        })}
      />,
    );

    expect(
      screen.getByText("취소공고"),
    ).toBeInTheDocument();
  });

  it("handles missing notice types", () => {
    render(
      <BidHistory
        bid={createBidDetail({
          history: [
            createBidHistoryItem({
              notice_type: null,
            }),
          ],
        })}
      />,
    );

    expect(screen.getByText("미확인")).toBeInTheDocument();
  });

  it("preserves search conditions on history links", () => {
    const returnTo = "/bids?keyword=SIEM";

    render(
      <BidHistory
        bid={createHistoryBid()}
        returnTo={returnTo}
      />,
    );

    const link = screen.getByRole("link", {
      name: "001차 공고 상세 보기",
    });

    const url = new URL(
      link.getAttribute("href")!,
      "http://localhost",
    );

    expect(url.pathname).toBe("/bids/2");
    expect(url.searchParams.get("returnTo")).toBe(returnTo);
  });

  it("does not render a link to the current notice", () => {
    render(<BidHistory bid={createHistoryBid()} />);

    expect(
      screen.queryByRole("link", {
        name: "000차 공고 상세 보기",
      }),
    ).not.toBeInTheDocument();

    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});