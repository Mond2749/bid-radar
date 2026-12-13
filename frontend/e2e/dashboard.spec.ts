import { test, expect } from "@playwright/test";

import type { StatisticsResponse } from "../src/types/api";

const STATISTICS_URL =
  "http://127.0.0.1:8000/api/v1/statistics";

test.describe("Dashboard E2E", () => {
  test("renders actual dashboard statistics", async ({
    page,
  }) => {
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url() === STATISTICS_URL &&
        response.request().method() === "GET" &&
        response.ok(),
    );

    await page.goto("/");

    const response = await responsePromise;

    const stats: StatisticsResponse =
      await response.json();

    const main = page.getByRole("main");

    const expected = [
      ["전체 유효 공고", stats.total_bids],
      ["접수 중", stats.open_bids],
      ["오늘 공고", stats.today_bids],
      ["마감 임박", stats.closing_soon_bids],
    ] as const;

    for (const [title, value] of expected) {
      const card = main
        .getByText(title, { exact: true })
        .locator("../..");

      await expect(card).toContainText(
        value.toLocaleString("ko-KR"),
      );
    }

    await expect(
      main.getByRole("alert"),
    ).toHaveCount(0);
  });

  test("renders the actual daily trend chart", async ({
    page,
  }) => {
    await page.goto("/");

    const chart = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "최근 30일 입찰공고 등록 추이",
      }),
    });

    await expect(chart).toBeVisible();

    await expect(
      chart.locator(".recharts-surface").first(),
    ).toBeVisible();

    await expect(
      chart.getByText(
        "한국 시간 기준 일별 공고 등록 건수",
      ),
    ).toBeVisible();
  });

  test("renders collection status and rankings", async ({
    page,
  }) => {
    await page.goto("/");

    const main = page.getByRole("main");

    for (const heading of [
      "데이터 수집 현황",
      "발주기관 TOP 10",
      "사업 분류 TOP 10",
    ]) {
      await expect(
        main.getByRole("heading", {
          name: heading,
          exact: true,
        }),
      ).toBeVisible();
    }

    for (const title of [
      "전체 수집 레코드",
      "최신 유효 공고",
      "최신 취소 공고",
      "이전 차수 공고",
      "미확인 공고 유형",
    ]) {
      await expect(
        main.getByText(title, { exact: true }),
      ).toBeVisible();
    }
  });

  test("refreshes statistics through the actual API", async ({
    page,
  }) => {
    await page.goto("/");

    const main = page.getByRole("main");

    const refreshButton = main.getByRole(
      "button",
      { name: "새로고침" },
    );

    await expect(refreshButton).toBeEnabled();

    await expect(
      main.getByText("전체 유효 공고", {
        exact: true,
      }),
    ).toBeVisible();

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url() === STATISTICS_URL &&
        response.request().method() === "GET",
    );

    await refreshButton.click();

    const response = await responsePromise;

    expect(response.ok()).toBeTruthy();

    await expect(refreshButton).toBeEnabled();

    await expect(
      main.getByText(/조회 시각:/),
    ).toBeVisible();

    await expect(
      main.getByRole("alert"),
    ).toHaveCount(0);
  });
});