import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BidNoticeStatus } from "@/components/bids/bid-notice-status";
import { createBidDetail } from "@/test/fixtures/bid";

describe("BidNoticeStatus", () => {
  it("renders the latest valid notice", () => {
    render(<BidNoticeStatus bid={createBidDetail()} />);

    expect(
      screen.getByText("최신 유효 공고입니다."),
    ).toBeInTheDocument();
  });

  it("renders a superseded notice", () => {
    render(
      <BidNoticeStatus
        bid={createBidDetail({
          is_latest: false,
          is_valid: false,
        })}
      />,
    );

    expect(
      screen.getByText("이전 차수의 입찰공고입니다."),
    ).toBeInTheDocument();
  });

  it("renders a cancelled notice", () => {
    render(
      <BidNoticeStatus
        bid={createBidDetail({
          is_cancelled: true,
          is_valid: false,
          latest_notice_type: "취소공고",
        })}
      />,
    );

    expect(
      screen.getByText("취소된 입찰공고입니다."),
    ).toBeInTheDocument();
  });

  it("prioritizes cancellation over superseded status", () => {
    render(
      <BidNoticeStatus
        bid={createBidDetail({
          is_latest: false,
          is_cancelled: true,
          is_valid: false,
        })}
      />,
    );

    expect(
      screen.getByText("취소된 입찰공고입니다."),
    ).toBeInTheDocument();

    expect(
      screen.queryByText("이전 차수의 입찰공고입니다."),
    ).not.toBeInTheDocument();
  });

  it("renders an unknown notice type", () => {
    render(
      <BidNoticeStatus
        bid={createBidDetail({
          is_valid: false,
          latest_notice_type: null,
        })}
      />,
    );

    expect(
      screen.getByText("공고 유형을 확인할 수 없습니다."),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/최신 차수: 000.*미확인/),
    ).toBeInTheDocument();
  });

  it("renders the latest notice order and type", () => {
    render(
      <BidNoticeStatus
        bid={createBidDetail({
          latest_notice_order: "002",
          latest_notice_type: "변경공고",
        })}
      />,
    );

    expect(
      screen.getByText(/최신 차수: 002.*변경공고/),
    ).toBeInTheDocument();
  });

  it("preserves search conditions on the latest notice link", () => {
    const returnTo = "/bids?keyword=SIEM";

    render(
      <BidNoticeStatus
        bid={createBidDetail({
          is_latest: false,
          is_valid: false,
          latest_bid_id: 2,
        })}
        returnTo={returnTo}
      />,
    );

    const link = screen.getByRole("link", {
      name: "최신 공고 확인",
    });

    const url = new URL(
      link.getAttribute("href")!,
      "http://localhost",
    );

    expect(url.pathname).toBe("/bids/2");
    expect(url.searchParams.get("returnTo")).toBe(returnTo);
  });

  it("hides the latest notice link for the current latest notice", () => {
    render(<BidNoticeStatus bid={createBidDetail()} />);

    expect(
      screen.queryByRole("link", {
        name: "최신 공고 확인",
      }),
    ).not.toBeInTheDocument();
  });
});