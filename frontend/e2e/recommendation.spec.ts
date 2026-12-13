import {
  test,
  expect,
  type Page,
} from "@playwright/test";

import type {
  RecommendationRequest,
  RecommendationResponse,
} from "../src/types/recommendation";

const API_URL =
  "http://127.0.0.1:8000/api/v1";

function getSubmitButton(page: Page) {
  return page.getByRole("button", {
    name: "맞춤 공고 추천받기",
    exact: true,
  });
}

async function openRecommendation(page: Page) {
  await page.goto("/recommendations");

  await expect(
    page.getByRole("heading", {
      name: "기업 맞춤 추천",
    }),
  ).toBeVisible();
}

async function loadExample(page: Page) {
  await page.getByRole("button", {
    name: "정보보안 기업 예시",
    exact: true,
  }).click();

  await expect(
    page.getByLabel("기업명"),
  ).toHaveValue("정보보안 전문기업");
}

async function submitRecommendation(page: Page) {
  const responsePromise = page.waitForResponse(
    (response) =>
      response.url() ===
        `${API_URL}/recommendations` &&
      response.request().method() === "POST",
  );

  await getSubmitButton(page).click();

  const response = await responsePromise;

  expect(response.ok()).toBeTruthy();

  const profile: RecommendationRequest =
    response.request().postDataJSON();

  const data: RecommendationResponse =
    await response.json();

  await expect(
    page.getByRole("heading", {
      name: `${data.company_name} 추천 결과`,
      exact: true,
    }),
  ).toBeVisible();

  await expect(
    page.getByRole("article"),
  ).toHaveCount(data.items.length);

  await expect(
    getSubmitButton(page),
  ).toBeEnabled();

  return { profile, data };
}

test.describe("Recommendation E2E", () => {
  test("submits a custom company profile", async ({
    page,
  }) => {
    await openRecommendation(page);

    await page
      .getByLabel("기업명")
      .fill("Bid Radar 테스트 기업");

    await page
      .getByLabel("주요 사업 분야")
      .fill("정보보안, 유지보수, 정보보안");

    await page
      .getByLabel("보유 기술 및 솔루션")
      .fill("SIEM, Splunk, QRadar");

    await page
      .getByLabel("최소 사업 예산 (원)")
      .fill("10000000");

    await page
      .getByLabel("최대 사업 예산 (원)")
      .fill("500000000");

    await page
      .getByLabel("최소 준비 기간 (일)")
      .fill("5");

    await page
      .getByLabel("최소 추천 점수")
      .selectOption("40");

    await page
      .getByLabel("최대 추천 공고 수")
      .selectOption("10");

    const { profile, data } =
      await submitRecommendation(page);

    expect(profile).toEqual({
      company_name: "Bid Radar 테스트 기업",
      business_keywords: [
        "정보보안",
        "유지보수",
      ],
      technology_keywords: [
        "SIEM",
        "Splunk",
        "QRadar",
      ],
      min_budget: 10000000,
      max_budget: 500000000,
      preparation_days: 5,
      min_score: 40,
      limit: 10,
    });

    expect(data.company_name).toBe(
      profile.company_name,
    );

    expect(data.items.length)
      .toBeLessThanOrEqual(10);
  });

  test("loads the information security example profile", async ({
    page,
  }) => {
    await openRecommendation(page);
    await loadExample(page);

    await expect(
      page.getByLabel("주요 사업 분야"),
    ).toHaveValue(
      "정보보안, 정보보호, 보안관제, 유지보수",
    );

    await expect(
      page.getByLabel("보유 기술 및 솔루션"),
    ).toHaveValue(
      "SIEM, Splunk, QRadar, DLP, 네트워크, 시스템",
    );

    await expect(
      page.getByLabel("최소 사업 예산 (원)"),
    ).toHaveValue("10000000");

    await expect(
      page.getByLabel("최대 사업 예산 (원)"),
    ).toHaveValue("1000000000");

    await expect(
      page.getByLabel("최소 준비 기간 (일)"),
    ).toHaveValue("3");

    await expect(
      page.getByLabel("최소 추천 점수"),
    ).toHaveValue("40");

    await expect(
      page.getByLabel("최대 추천 공고 수"),
    ).toHaveValue("20");
  });

  test("renders actual recommendation results", async ({
    page,
  }) => {
    await openRecommendation(page);
    await loadExample(page);

    const { data } =
      await submitRecommendation(page);

    const main = page.getByRole("main");

    await expect(
      main.getByText(
        /평가 대상.*추천 조건 충족.*표시/,
      ),
    ).toContainText(
      `평가 대상 ${data.evaluated_count.toLocaleString("ko-KR")}건`,
    );

    await expect(
      main.getByText(
        /평가 대상.*추천 조건 충족.*표시/,
      ),
    ).toContainText(
      `추천 조건 충족 ${data.total_recommended.toLocaleString("ko-KR")}건`,
    );

    if (data.items.length === 0) {
      await expect(
        main.getByText(
          "추천 조건에 맞는 공고가 없습니다.",
        ),
      ).toBeVisible();
    }

    for (const [index, item] of data.items.entries()) {
      const card = main
        .getByRole("article")
        .nth(index);

      await expect(
        card.getByRole("link", {
          name: item.bid.title,
          exact: true,
        }),
      ).toBeVisible();

      await expect(
        card.getByText(item.grade, {
          exact: true,
        }),
      ).toBeVisible();

      await expect(
        card.getByText(
          `${item.bid.notice_no}-${item.bid.notice_order}`,
          { exact: true },
        ),
      ).toBeVisible();

      for (const reason of item.reasons) {
        await expect(
          card.getByRole("listitem").filter({
            hasText: reason,
          }).first(),
        ).toBeVisible();
      }
    }

    await expect(
      main.getByRole("alert"),
    ).toHaveCount(0);
  });

  test("validates recommendation scores and ordering", async ({
    page,
  }) => {
    await openRecommendation(page);
    await loadExample(page);

    await page
      .getByLabel("최소 추천 점수")
      .selectOption("0");

    const { data } =
      await submitRecommendation(page);

    expect(
      data.items.length,
      "Score validation requires recommended bids",
    ).toBeGreaterThan(0);

    let previousScore = 100;

    for (const [index, item] of data.items.entries()) {
      const breakdown = item.breakdown;

      expect(item.score).toBeGreaterThanOrEqual(0);
      expect(item.score).toBeLessThanOrEqual(100);
      expect(item.score).toBeLessThanOrEqual(
        previousScore,
      );

      expect(breakdown.business_score)
        .toBeGreaterThanOrEqual(0);

      expect(breakdown.business_score)
        .toBeLessThanOrEqual(40);

      expect(breakdown.technology_score)
        .toBeGreaterThanOrEqual(0);

      expect(breakdown.technology_score)
        .toBeLessThanOrEqual(30);

      expect(breakdown.budget_score)
        .toBeGreaterThanOrEqual(0);

      expect(breakdown.budget_score)
        .toBeLessThanOrEqual(20);

      expect(breakdown.deadline_score)
        .toBeGreaterThanOrEqual(0);

      expect(breakdown.deadline_score)
        .toBeLessThanOrEqual(10);

      expect(item.score).toBe(
        breakdown.business_score +
        breakdown.technology_score +
        breakdown.budget_score +
        breakdown.deadline_score,
      );

      const card = page
        .getByRole("article")
        .nth(index);

      const scoreCircle = card
        .getByText("적합도", { exact: true })
        .locator("..");

      await expect(
        scoreCircle.getByText(
          String(item.score),
          { exact: true },
        ),
      ).toBeVisible();

      const scores = [
        ["사업 분야", breakdown.business_score, 40],
        ["기술 역량", breakdown.technology_score, 30],
        ["예산 적합성", breakdown.budget_score, 20],
        ["준비 기간", breakdown.deadline_score, 10],
      ] as const;

      for (const [label, score, max] of scores) {
        const scoreRow = card
          .getByText(label, { exact: true })
          .locator("..");

        await expect(scoreRow).toContainText(
          `${score} / ${max}`,
        );
      }

      previousScore = item.score;
    }
  });

  test("navigates to a recommended bid detail", async ({
    page,
  }) => {
    await openRecommendation(page);
    await loadExample(page);

    await page
      .getByLabel("최소 추천 점수")
      .selectOption("0");

    const { data } =
      await submitRecommendation(page);

    expect(
      data.items.length,
      "Navigation requires at least one recommendation",
    ).toBeGreaterThan(0);

    const firstBid = data.items[0].bid;

    const card = page
      .getByRole("article")
      .first();

    const detailLink = card.getByRole("link", {
      name: "공고 상세보기",
      exact: true,
    });

    await expect(detailLink).toHaveAttribute(
      "href",
      `/bids/${firstBid.id}`,
    );

    await detailLink.click();

    await expect(page).toHaveURL(
      new RegExp(`/bids/${firstBid.id}$`),
    );

    await expect(
      page.getByRole("heading", {
        name: firstBid.title,
        exact: true,
        level: 1,
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("main").getByRole("alert"),
    ).toHaveCount(0);
  });
});