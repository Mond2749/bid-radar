import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from "@playwright/test";

import type {
  BidDetail,
  BidListResponse,
} from "../src/types/api";

const API_URL =
  "http://127.0.0.1:8000/api/v1";

async function getSampleBid(
  request: APIRequestContext,
) {
  const response = await request.get(
    `${API_URL}/bids?page=1&page_size=10&sort=latest`,
  );

  expect(response.ok()).toBeTruthy();

  const data: BidListResponse =
    await response.json();

  expect(
    data.items.length,
    "Detail E2E requires at least one valid bid",
  ).toBeGreaterThan(0);

  return data.items[0];
}

async function openBidDetail(
  page: Page,
  request: APIRequestContext,
): Promise<BidDetail> {
  const sample = await getSampleBid(request);

  const responsePromise = page.waitForResponse(
    (response) =>
      response.url() ===
        `${API_URL}/bids/${sample.id}` &&
      response.request().method() === "GET",
  );

  await page.goto(`/bids/${sample.id}`);

  const response = await responsePromise;

  expect(response.ok()).toBeTruthy();

  const bid: BidDetail = await response.json();

  await expect(
    page.getByRole("heading", {
      name: bid.title,
      exact: true,
      level: 1,
    }),
  ).toBeVisible();

  return bid;
}

function getAllowedUrl(
  value: string | null,
): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);

    const allowedHost =
      url.hostname === "g2b.go.kr" ||
      url.hostname.endsWith(".g2b.go.kr");

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      !allowedHost
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

test.describe("Bid Detail E2E", () => {
  test("renders actual bid detail information", async ({
    page,
    request,
  }) => {
    const bid = await openBidDetail(
      page,
      request,
    );

    const main = page.getByRole("main");

    const overview = main.locator("section").filter({
      has: page.getByRole("heading", {
        name: bid.title,
        level: 1,
        exact: true,
      }),
    });

    await expect(overview).toBeVisible();

    await expect(
      overview.getByText(
        `공고번호: ${bid.notice_no}-${bid.notice_order}`,
        { exact: true },
      ),
    ).toBeVisible();

    const budget =
      bid.budget === null
        ? "미확인"
        : `${bid.budget.toLocaleString("ko-KR")}원`;

    await expect(
      overview.getByText(budget, {
        exact: true,
      }).first(),
    ).toBeVisible();

    await expect(
      overview.getByText(
        bid.issuing_org_name ?? "미확인",
        { exact: true },
      ).first(),
    ).toBeVisible();

    await expect(
      main.getByRole("alert"),
    ).toHaveCount(0);
  });

  test("renders latest valid notice status", async ({
    page,
    request,
  }) => {
    const bid = await openBidDetail(
      page,
      request,
    );

    expect(bid.is_latest).toBe(true);
    expect(bid.is_valid).toBe(true);
    expect(bid.is_cancelled).toBe(false);
    expect(bid.latest_bid_id).toBe(bid.id);

    const status = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "최신 유효 공고입니다.",
        exact: true,
      }),
    });

    await expect(status).toBeVisible();

    await expect(status).toContainText(
      `최신 차수: ${bid.latest_notice_order}`,
    );

    await expect(
      status.getByRole("link", {
        name: "최신 공고 확인",
      }),
    ).toHaveCount(0);
  });

  test("renders actual notice revision history", async ({
    page,
    request,
  }) => {
    const bid = await openBidDetail(
      page,
      request,
    );

    const history = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "공고 변경 이력",
        exact: true,
      }),
    });

    await expect(history).toBeVisible();

    expect(bid.history.length).toBeGreaterThan(0);

    await expect(
      history.getByText(
        `수집된 공고 차수 ${bid.history.length}건`,
        { exact: true },
      ),
    ).toBeVisible();

    await expect(
      history.getByText("현재 조회", {
        exact: true,
      }),
    ).toHaveCount(1);

    await expect(
      history.getByText("최신 공고", {
        exact: true,
      }),
    ).toHaveCount(1);

    for (const item of bid.history) {
      await expect(
        history.getByText(
          `${item.notice_order}차`,
          { exact: true },
        ),
      ).toBeVisible();

      if (item.id !== bid.id) {
        const link = history.getByRole("link", {
          name: `${item.notice_order}차 공고 상세 보기`,
          exact: true,
        });

        await expect(link).toBeVisible();

        const href = await link.getAttribute("href");

        expect(
          new URL(href!, page.url()).pathname,
        ).toBe(`/bids/${item.id}`);
      }
    }
  });

  test("renders attachments and restricts external links", async ({
    page,
    request,
  }) => {
    const bid = await openBidDetail(
      page,
      request,
    );

    const main = page.getByRole("main");

    const attachments = main
      .locator("section")
      .filter({
        has: page.getByRole("heading", {
          name: "첨부파일",
          exact: true,
        }),
      });

    await expect(attachments).toBeVisible();

    await expect(
      attachments.getByText(
        `${bid.attachments.length}개`,
        { exact: true },
      ),
    ).toBeVisible();

    if (bid.attachments.length === 0) {
      await expect(
        attachments.getByText(
          "등록된 첨부파일이 없습니다.",
        ),
      ).toBeVisible();
    }

    const allowedFiles = bid.attachments
      .map((file) => getAllowedUrl(file.file_url))
      .filter((url): url is string => url !== null);

    const blockedCount =
      bid.attachments.length - allowedFiles.length;

    const fileLinks = attachments.getByRole(
      "link",
      { name: "첨부파일 열기" },
    );

    await expect(fileLinks).toHaveCount(
      allowedFiles.length,
    );

    await expect(
      attachments.getByTitle(
        "허용되지 않은 외부 링크",
      ),
    ).toHaveCount(blockedCount);

    for (const [index, url] of allowedFiles.entries()) {
      const link = fileLinks.nth(index);

      await expect(link).toHaveAttribute(
        "href",
        url,
      );

      await expect(link).toHaveAttribute(
        "target",
        "_blank",
      );

      await expect(link).toHaveAttribute(
        "rel",
        "noopener noreferrer",
      );
    }

    for (const file of bid.attachments) {
      await expect(
        attachments.getByText(
          file.file_name ??
            `첨부파일 ${file.file_sequence}`,
          { exact: true },
        ).first(),
      ).toBeVisible();
    }

    const noticeUrl = getAllowedUrl(
      bid.notice_url,
    );

    const originalLink = main.getByRole("link", {
      name: "나라장터 원본 공고 보기",
      exact: true,
    });

    if (noticeUrl) {
      await expect(originalLink).toHaveAttribute(
        "href",
        noticeUrl,
      );

      await expect(originalLink).toHaveAttribute(
        "target",
        "_blank",
      );

      await expect(originalLink).toHaveAttribute(
        "rel",
        "noopener noreferrer",
      );
    } else {
      await expect(originalLink).toHaveCount(0);

      await expect(
        main.getByText(
          "확인된 나라장터 원본 링크가 없습니다.",
        ),
      ).toBeVisible();
    }
  });

  test("restores search filters after returning from detail", async ({
    page,
  }) => {
    await page.goto(
      "/bids?page_size=10&sort=budget_desc",
    );

    const main = page.getByRole("main");

    await expect(
      main.getByRole("heading", {
        name: /검색 결과/,
      }),
    ).toBeVisible();

    const rows = main
      .getByRole("table")
      .locator("tbody tr");

    await expect(rows.first()).toBeVisible();

    const searchUrl = page.url();

    const detailLink = rows
      .first()
      .getByRole("link")
      .first();

    const href = await detailLink.getAttribute(
      "href",
    );

    expect(href).not.toBeNull();

    const detailUrl = new URL(
      href!,
      page.url(),
    );

    expect(
      detailUrl.searchParams.get("returnTo"),
    ).toBe(
      new URL(searchUrl).pathname +
        new URL(searchUrl).search,
    );

    await detailLink.click();

    await expect(page).toHaveURL(
      detailUrl.href,
    );

    await expect(
      main.getByRole("heading", {
        level: 1,
      }),
    ).toBeVisible();

    await main.getByRole("link", {
      name: "입찰공고 목록",
      exact: true,
    }).click();

    await expect(page).toHaveURL(searchUrl);

    await expect(
      main.getByRole("heading", {
        name: /검색 결과/,
      }),
    ).toBeVisible();

    await expect(
      main.getByLabel("페이지당 공고 수"),
    ).toHaveValue("10");

    await expect(
      main.getByLabel("정렬 기준"),
    ).toHaveValue("budget_desc");
  });
});