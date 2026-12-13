import { test, expect } from "@playwright/test";

test.describe("Navigation E2E", () => {
  test("navigates from dashboard to bid search", async ({
    page,
  }) => {
    await page.goto("/");

    const navigation =
      page.getByRole("navigation");

    await navigation.getByRole("link", {
      name: "입찰공고",
      exact: true,
    }).click();

    await expect(page).toHaveURL(/\/bids$/);

    await expect(
      page.getByRole("heading", {
        name: "입찰공고 검색",
      }),
    ).toBeVisible();
  });

  test("navigates from bid search to recommendations", async ({
    page,
  }) => {
    await page.goto("/bids");

    await page
      .getByRole("navigation")
      .getByRole("link", {
        name: "맞춤 추천",
        exact: true,
      })
      .click();

    await expect(page).toHaveURL(
      /\/recommendations$/,
    );

    await expect(
      page.getByRole("heading", {
        name: "기업 맞춤 추천",
      }),
    ).toBeVisible();
  });

  test("navigates from recommendations to dashboard", async ({
    page,
  }) => {
    await page.goto("/recommendations");

    await page
      .getByRole("navigation")
      .getByRole("link", {
        name: "대시보드",
        exact: true,
      })
      .click();

    await expect(page).toHaveURL(
      "http://127.0.0.1:3000/",
    );

    await expect(
      page.getByRole("heading", {
        name: "입찰정보 대시보드",
      }),
    ).toBeVisible();
  });
});