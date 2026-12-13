import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BidInformation } from "@/components/bids/bid-information";
import { createBidDetail } from "@/test/fixtures/bid";

describe("BidInformation", () => {
  it("renders all fourteen information fields", () => {
    const { container } = render(
      <BidInformation bid={createBidDetail()} />,
    );

    expect(
      screen.getByRole("heading", {
        name: "공고 상세정보",
      }),
    ).toBeInTheDocument();

    expect(container.querySelectorAll("dt")).toHaveLength(14);
    expect(container.querySelectorAll("dd")).toHaveLength(14);
  });

  it("renders notice and organization information", () => {
    render(<BidInformation bid={createBidDetail()} />);

    for (const text of [
      "R26BK00000001",
      "000",
      "등록공고",
      "서울시",
      "서울시 정보보호팀",
      "일반경쟁",
      "전자입찰",
      "일반용역",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("renders formatted budget and estimated price", () => {
    render(<BidInformation bid={createBidDetail()} />);

    expect(
      screen.getByText("50,000,000원"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("45,000,000원"),
    ).toBeInTheDocument();
  });

  it("handles missing information", () => {
    render(
      <BidInformation
        bid={createBidDetail({
          notice_type: null,
          category_name: null,
          issuing_org_name: null,
          demand_org_name: null,
          contract_method: null,
          bid_method: null,
          service_type: null,
          budget: null,
          estimated_price: null,
          source_updated_at: null,
        })}
      />,
    );

    expect(
      screen.getAllByText("미확인"),
    ).toHaveLength(10);
  });
});