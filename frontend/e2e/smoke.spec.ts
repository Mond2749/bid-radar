import { test, expect } from "@playwright/test";

const API_URL = "http://127.0.0.1:8000";

test.describe("Bid Radar Smoke Tests", () => {
  test("backend API is healthy", async ({ request }) => {
    const response = await request.get(
      `${API_URL}/health`,
    );

    expect(response.ok()).toBeTruthy();

    const data = await response.json();

    expect(data.status).toBe("ok");
  });

  test("database connection is healthy", async ({
    request,
  }) => {
    const response = await request.get(
      `${API_URL}/health/db`,
    );

    expect(response.ok()).toBeTruthy();
  });

  test("dashboard page is accessible", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        name: "입찰정보 대시보드",
      }),
    ).toBeVisible();
  });

  test("bid search page is accessible", async ({
    page,
  }) => {
    const response = await page.goto("/bids");

    expect(response?.ok()).toBeTruthy();

    await expect(page).toHaveURL(/\/bids$/);

    await expect(
      page.getByLabel("검색 키워드"),
    ).toBeVisible();
  });

  test("recommendation page is accessible", async ({
    page,
  }) => {
    await page.goto("/recommendations");

    await expect(
      page.getByRole("heading", {
        name: "기업 맞춤 추천",
      }),
    ).toBeVisible();

    await expect(
      page.getByLabel("기업명"),
    ).toBeVisible();
  });

  test("dashboard loads actual statistics", async ({
  page,
}) => {
  await page.goto("/");

  const main = page.getByRole("main");

  await expect(
    main.getByText("전체 유효 공고", {
      exact: true,
    }),
  ).toBeVisible();

  await expect(
    main.getByRole("heading", {
      name: "데이터 수집 현황",
    }),
  ).toBeVisible();

  await expect(
    main.getByRole("button", {
      name: "새로고침",
    }),
  ).toBeEnabled();

  await expect(
    main.getByRole("alert"),
  ).toHaveCount(0);
});
});