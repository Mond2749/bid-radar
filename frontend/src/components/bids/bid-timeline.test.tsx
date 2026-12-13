import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BidTimeline } from "@/components/bids/bid-timeline";
import { createBidDetail } from "@/test/fixtures/bid";

describe("BidTimeline", () => {
  it("renders the timeline heading and timezone", () => {
    render(<BidTimeline bid={createBidDetail()} />);

    expect(
      screen.getByRole("heading", {
        name: "입찰 일정",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("한국 표준시(KST) 기준"),
    ).toBeInTheDocument();
  });

  it("renders all four timeline events", () => {
    render(<BidTimeline bid={createBidDetail()} />);

    for (const text of [
      "공고 등록",
      "입찰 시작",
      "입찰 마감",
      "개찰 예정",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("converts UTC timestamps to KST", () => {
    render(
      <BidTimeline
        bid={createBidDetail({
          announced_at: "2026-12-13T00:00:00Z",
          bid_start_at: "2026-12-15T01:00:00Z",
          bid_end_at: "2026-12-31T09:00:00Z",
          opening_at: "2026-12-31T10:00:00Z",
        })}
      />,
    );

    for (const time of [
      "09:00",
      "10:00",
      "18:00",
      "19:00",
    ]) {
      expect(
        screen.getByText(new RegExp(time)),
      ).toBeInTheDocument();
    }
  });

  it("handles missing timeline dates", () => {
    render(
      <BidTimeline
        bid={createBidDetail({
          announced_at: null,
          bid_start_at: null,
          bid_end_at: null,
          opening_at: null,
        })}
      />,
    );

    expect(
      screen.getAllByText("미확인"),
    ).toHaveLength(4);
  });
});