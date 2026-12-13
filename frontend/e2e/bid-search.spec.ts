import {
  test,
  expect,
  type Page,
} from "@playwright/test";

import type {
  BidListResponse,
} from "../src/types/api";

const API_URL =
  "http://127.0.0.1:8000/api/v1";

function getSearchButton(page: Page) {
  return page.getByRole("button", {
    name: "검색",
    exact: true,
  });
}

function getResultHeading(page: Page) {
  return page.getByRole("heading", {
    name: /검색 결과/,
  });
}

function getBidRows(page: Page) {
  return page
    .getByRole("table")
    .locator("tbody tr");
}

async function openSearch(page: Page) {
  await page.goto("/bids");

  await expect(
    getResultHeading(page),
  ).toBeVisible();

  await expect(
    getSearchButton(page),
  ).toBeEnabled();
}

async function submitSearch(page: Page) {
  const responsePromise = page.waitForResponse(
    (response) => {
      const url = new URL(response.url());

      return (
        url.origin === "http://127.0.0.1:8000" &&
        url.pathname === "/api/v1/bids" &&
        response.request().method() === "GET"
      );
    },
  );

  await getSearchButton(page).click();

  const response = await responsePromise;

  expect(response.ok()).toBeTruthy();

  const data: BidListResponse =
    await response.json();

  await expect(
    getResultHeading(page),
  ).toContainText(
    `${data.total.toLocaleString("ko-KR")}건`,
  );

  await expect(
    getBidRows(page),
  ).toHaveCount(data.items.length);

  return {
    data,
    params: new URL(response.url()).searchParams,
  };
}

test.describe("Bid Search E2E", () => {
  test("loads the actual bid list", async ({
    page,
  }) => {
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().startsWith(
          `${API_URL}/bids?`,
        ) &&
        response.request().method() === "GET" &&
        response.ok(),
    );

    await page.goto("/bids");

    const response = await responsePromise;

    const data: BidListResponse =
      await response.json();

    await expect(
      getResultHeading(page),
    ).toContainText(
      `${data.total.toLocaleString("ko-KR")}건`,
    );

    await expect(
      getBidRows(page),
    ).toHaveCount(data.items.length);

    for (const [index, bid] of data.items.entries()) {
      await expect(
        getBidRows(page)
          .nth(index)
          .getByRole("link", {
            name: bid.title,
            exact: true,
          }),
      ).toBeVisible();
    }
  });

  test("searches bids by keyword", async ({
    page,
  }) => {
    await openSearch(page);

    const keyword = "유지보수";

    await page
      .getByLabel("검색 키워드")
      .fill(keyword);

    const { data, params } =
      await submitSearch(page);

    expect(params.get("keyword")).toBe(keyword);

    expect(
      new URL(page.url()).searchParams.get(
        "keyword",
      ),
    ).toBe(keyword);

    for (const bid of data.items) {
      expect(bid.title).toContain(keyword);
    }

    if (data.total === 0) {
      await expect(
        page.getByText(
          "검색 조건에 해당하는 공고가 없습니다.",
        ),
      ).toBeVisible();
    }
  });

  test("applies AND keyword matching", async ({
    page,
  }) => {
    await openSearch(page);

    await page
      .getByLabel("검색 키워드")
      .fill("시스템,유지보수");

    await page
      .getByLabel("검색 조건")
      .selectOption("and");

    const { data, params } =
      await submitSearch(page);

    expect(params.get("match")).toBe("and");

    expect(params.get("keyword")).toBe(
      "시스템,유지보수",
    );

    for (const bid of data.items) {
      expect(bid.title).toContain("시스템");
      expect(bid.title).toContain("유지보수");
    }
  });

  test("filters bids by open status", async ({
    page,
  }) => {
    await openSearch(page);

    await page
      .getByLabel("공고 상태")
      .selectOption("open");

    const { params } = await submitSearch(page);

    expect(params.get("status")).toBe("open");

    await expect(page).toHaveURL(
      /[?&]status=open(?:&|$)/,
    );

    await expect(
      page.getByLabel("공고 상태"),
    ).toHaveValue("open");
  });

  test("filters and sorts bids by budget", async ({
    page,
  }) => {
    await openSearch(page);

    const minBudget = 10000000;
    const maxBudget = 1000000000;

    await page
      .getByLabel("최소 예산 (원)")
      .fill(String(minBudget));

    await page
      .getByLabel("최대 예산 (원)")
      .fill(String(maxBudget));

    await page
      .getByLabel("정렬 기준")
      .selectOption("budget_desc");

    const { data, params } =
      await submitSearch(page);

    expect(params.get("min_budget")).toBe(
      String(minBudget),
    );

    expect(params.get("max_budget")).toBe(
      String(maxBudget),
    );

    expect(params.get("sort")).toBe(
      "budget_desc",
    );

    let previousBudget = Infinity;

    for (const bid of data.items) {
      expect(bid.budget).not.toBeNull();

      const budget = bid.budget!;

      expect(budget).toBeGreaterThanOrEqual(
        minBudget,
      );

      expect(budget).toBeLessThanOrEqual(
        maxBudget,
      );

      expect(budget).toBeLessThanOrEqual(
        previousBudget,
      );

      previousBudget = budget;
    }
  });

  test("changes page size and navigates between pages", async ({
    page,
  }) => {
    await openSearch(page);

    await page
      .getByLabel("페이지당 공고 수")
      .selectOption("10");

    const { data } = await submitSearch(page);

    expect(data.page_size).toBe(10);

    expect(data.items.length).toBeLessThanOrEqual(
      10,
    );

    expect(
      data.total_pages,
      "Pagination test requires more than 10 valid bids",
    ).toBeGreaterThan(1);

    await page
      .getByRole("button", {
        name: "다음 페이지",
      })
      .click();

    await expect(page).toHaveURL(
      /[?&]page=2(?:&|$)/,
    );

    await expect(
      page.getByRole("button", {
        name: "2",
        exact: true,
      }),
    ).toHaveAttribute("aria-current", "page");

    await expect(
      page.getByLabel("페이지당 공고 수"),
    ).toHaveValue("10");

    await page
      .getByRole("button", {
        name: "이전 페이지",
      })
      .click();

    await expect(
      page.getByRole("button", {
        name: "1",
        exact: true,
      }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("restores search filters after page reload", async ({
    page,
  }) => {
    await openSearch(page);

    await page
      .getByLabel("검색 키워드")
      .fill("유지보수");

    await page
      .getByLabel("공고 상태")
      .selectOption("open");

    await submitSearch(page);

    const searchUrl = page.url();

    await page.reload();

    await expect(
      getResultHeading(page),
    ).toBeVisible();

    await expect(page).toHaveURL(searchUrl);

    await expect(
      page.getByLabel("검색 키워드"),
    ).toHaveValue("유지보수");

    await expect(
      page.getByLabel("공고 상태"),
    ).toHaveValue("open");
  });

  test("resets search filters to default values", async ({
    page,
  }) => {
    await openSearch(page);

    await page
      .getByLabel("검색 키워드")
      .fill("정보보안");

    await page
      .getByLabel("공고 상태")
      .selectOption("open");

    await page
      .getByLabel("최소 예산 (원)")
      .fill("10000000");

    await submitSearch(page);

    await page
      .getByRole("button", {
        name: "필터 초기화",
      })
      .click();

    await expect(page).toHaveURL(/\/bids$/);

    await expect(
      getResultHeading(page),
    ).toBeVisible();

    await expect(
      page.getByLabel("검색 키워드"),
    ).toHaveValue("");

    await expect(
      page.getByLabel("공고 상태"),
    ).toHaveValue("all");

    await expect(
      page.getByLabel("최소 예산 (원)"),
    ).toHaveValue("");

    await expect(
      page.getByLabel("정렬 기준"),
    ).toHaveValue("latest");

    await expect(
      page.getByLabel("페이지당 공고 수"),
    ).toHaveValue("20");
  });
});