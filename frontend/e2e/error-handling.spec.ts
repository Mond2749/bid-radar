import { test, expect } from "@playwright/test";

const API_URL =
  "http://127.0.0.1:8000/api/v1";

test.describe("Error Handling E2E", () => {
  test("recovers dashboard after an API failure", async ({
    page,
  }) => {
    const statisticsUrl =
      `${API_URL}/statistics`;

    let intercepted = 0;

    await page.route(
      statisticsUrl,
      async (route) => {
        intercepted += 1;

        await route.abort("failed");
      },
    );

    await page.goto("/");

    const main = page.getByRole("main");

    await expect(
      main.getByRole("alert"),
    ).toContainText(
      "통계 데이터를 불러오지 못했습니다.",
    );

    expect(intercepted).toBeGreaterThan(0);

    const refreshButton = main.getByRole(
      "button",
      { name: "새로고침" },
    );

    await expect(refreshButton).toBeEnabled();

    // API 장애 해제
    await page.unroute(statisticsUrl);

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url() === statisticsUrl &&
        response.request().method() === "GET",
    );

    await refreshButton.click();

    const response = await responsePromise;

    expect(response.ok()).toBeTruthy();

    await expect(
      main.getByText("전체 유효 공고", {
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      main.getByRole("alert"),
    ).toHaveCount(0);

    await expect(refreshButton).toBeEnabled();
  });

  test("handles bid search API failure and retry", async ({
    page,
  }) => {
    const bidListPattern =
      `${API_URL}/bids?*`;

    let intercepted = 0;

    await page.route(
      bidListPattern,
      async (route) => {
        intercepted += 1;

        await route.abort("failed");
      },
    );

    await page.goto("/bids");

    const main = page.getByRole("main");

    await expect(
      main.getByRole("alert"),
    ).toContainText(
      "입찰공고를 불러오지 못했습니다.",
    );

    expect(intercepted).toBeGreaterThan(0);

    await expect(
      main.getByRole("table"),
    ).toHaveCount(0);

    const searchButton = main.getByRole(
      "button",
      {
        name: "검색",
        exact: true,
      },
    );

    await expect(searchButton).toBeEnabled();

    // API 장애 해제
    await page.unroute(bidListPattern);

    const responsePromise = page.waitForResponse(
      (response) => {
        const url = new URL(response.url());

        return (
          url.origin ===
            "http://127.0.0.1:8000" &&
          url.pathname === "/api/v1/bids" &&
          response.request().method() === "GET"
        );
      },
    );

    await searchButton.click();

    const response = await responsePromise;

    expect(response.ok()).toBeTruthy();

    await expect(
      main.getByRole("heading", {
        name: /검색 결과/,
      }),
    ).toBeVisible();

    await expect(
      main.getByRole("table"),
    ).toBeVisible();

    await expect(
      main.getByRole("alert"),
    ).toHaveCount(0);
  });

  test("rejects an invalid bid ID without calling the API", async ({
    page,
  }) => {
    let detailRequests = 0;

    page.on("request", (request) => {
      const url = new URL(request.url());

      if (
        url.origin ===
          "http://127.0.0.1:8000" &&
        url.pathname.startsWith(
          "/api/v1/bids/",
        )
      ) {
        detailRequests += 1;
      }
    });

    await page.goto("/bids/invalid-id");

    const main = page.getByRole("main");

    await expect(
      main.getByRole("alert"),
    ).toContainText(
      "잘못된 공고 ID입니다.",
    );

    expect(detailRequests).toBe(0);

    const backLink = main.getByRole("link", {
      name: "입찰공고 목록",
      exact: true,
    });

    await expect(backLink).toHaveAttribute(
      "href",
      "/bids",
    );

    await backLink.click();

    await expect(page).toHaveURL(/\/bids$/);

    await expect(
      main.getByRole("heading", {
        name: "입찰공고 검색",
      }),
    ).toBeVisible();
  });

  test("rejects invalid search budget conditions", async ({
    page,
  }) => {
    await page.goto("/bids");

    const main = page.getByRole("main");

    await expect(
      main.getByRole("heading", {
        name: /검색 결과/,
      }),
    ).toBeVisible();

    let searchRequests = 0;

    page.on("request", (request) => {
      const url = new URL(request.url());

      if (
        url.origin ===
          "http://127.0.0.1:8000" &&
        url.pathname === "/api/v1/bids" &&
        request.method() === "GET"
      ) {
        searchRequests += 1;
      }
    });

    const originalUrl = page.url();

    await main
      .getByLabel("최소 예산 (원)")
      .fill("100000000");

    await main
      .getByLabel("최대 예산 (원)")
      .fill("10000000");

    await main.getByRole("button", {
      name: "검색",
      exact: true,
    }).click();

    await expect(
      main.getByRole("alert"),
    ).toBeVisible();

    await expect(
      main.getByRole("alert"),
    ).toContainText("예산");

    await expect(page).toHaveURL(originalUrl);

    expect(searchRequests).toBe(0);

    await main.getByRole("button", {
      name: "필터 초기화",
    }).click();

    await expect(
      main.getByLabel("최소 예산 (원)"),
    ).toHaveValue("");

    await expect(
      main.getByLabel("최대 예산 (원)"),
    ).toHaveValue("");

    await expect(
      main.getByRole("alert"),
    ).toHaveCount(0);
  });
});