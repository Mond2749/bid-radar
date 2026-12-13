import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  CollectionStatus,
} from "@/components/dashboard/collection-status";

import {
  createCollectionStatistics,
} from "@/test/fixtures/statistics";

describe("CollectionStatus", () => {
  it("renders the collection status heading", () => {
    render(
      <CollectionStatus
        data={createCollectionStatistics()}
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "데이터 수집 현황",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "수집된 공고의 상태 및 유효성 관리 현황",
      ),
    ).toBeInTheDocument();
  });

  it("renders all five collection categories", () => {
    render(
      <CollectionStatus
        data={createCollectionStatistics()}
      />,
    );

    for (const title of [
      "전체 수집 레코드",
      "최신 유효 공고",
      "최신 취소 공고",
      "이전 차수 공고",
      "미확인 공고 유형",
    ]) {
      expect(
        screen.getByText(title),
      ).toBeInTheDocument();
    }
  });

  it("renders the correct value for each category", () => {
    render(
      <CollectionStatus
        data={createCollectionStatistics()}
      />,
    );

    const expected = [
      ["전체 수집 레코드", "1,066"],
      ["최신 유효 공고", "944"],
      ["최신 취소 공고", "59"],
      ["이전 차수 공고", "63"],
      ["미확인 공고 유형", "0"],
    ];

    for (const [title, value] of expected) {
      const card =
        screen.getByText(title).parentElement?.parentElement;

      expect(card).toHaveTextContent(value);
    }
  });

  it("renders zero values for all collection categories", () => {
    render(
      <CollectionStatus
        data={createCollectionStatistics({
          total_records: 0,
          valid_notices: 0,
          cancelled_notices: 0,
          superseded_notices: 0,
          unknown_notices: 0,
        })}
      />,
    );

    expect(
      screen.getAllByText("0"),
    ).toHaveLength(5);
  });
});