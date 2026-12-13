import {
  render,
  screen,
  act,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import RecommendationsPage from "@/app/recommendations/page";

import {
  ApiError,
  getRecommendations,
} from "@/lib/api";

import type {
  RecommendationResponse,
} from "@/types/recommendation";

import {
  createRecommendationRequest,
  createRecommendationResponse,
} from "@/test/fixtures/recommendation";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/api")>();

  return {
    ...actual,
    getRecommendations: vi.fn(),
  };
});

const mockGetRecommendations =
  vi.mocked(getRecommendations);

async function submitExample() {
  const user = userEvent.setup();

  await user.click(
    screen.getByRole("button", {
      name: "정보보안 기업 예시",
    }),
  );

  await user.click(
    screen.getByRole("button", {
      name: "맞춤 공고 추천받기",
    }),
  );

  return user;
}

describe("RecommendationsPage", () => {
  beforeEach(() => {
    mockGetRecommendations.mockReset();
  });

  it("renders the initial recommendation page", () => {
    render(<RecommendationsPage />);

    expect(
      screen.getByRole("heading", {
        name: "기업 맞춤 추천",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "기업 프로필",
      }),
    ).toBeInTheDocument();

    expect(
      mockGetRecommendations,
    ).not.toHaveBeenCalled();
  });

  it("renders the recommendation disclaimer", () => {
    render(<RecommendationsPage />);

    expect(
      screen.getByText(
        /실제 입찰 참가 자격이나 수주 가능성을/,
      ),
    ).toBeInTheDocument();
  });

  it("submits the company profile to the API", async () => {
    mockGetRecommendations.mockResolvedValue(
      createRecommendationResponse(),
    );

    render(<RecommendationsPage />);

    await submitExample();

    expect(
      mockGetRecommendations,
    ).toHaveBeenCalledTimes(1);

    expect(
      mockGetRecommendations,
    ).toHaveBeenCalledWith(
      createRecommendationRequest(),
    );
  });

  it("renders successful recommendation results", async () => {
    mockGetRecommendations.mockResolvedValue(
      createRecommendationResponse(),
    );

    render(<RecommendationsPage />);

    await submitExample();

    expect(
      await screen.findByRole("heading", {
        name: "정보보안 전문기업 추천 결과",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /평가 대상 120건.*추천 조건 충족 15건.*표시 1건/,
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "정보보안 시스템 유지보수",
      }),
    ).toBeInTheDocument();
  });

  it("renders the loading state during API requests", async () => {
    let resolveRequest!: (
      value: RecommendationResponse,
    ) => void;

    mockGetRecommendations.mockReturnValue(
      new Promise<RecommendationResponse>(
        (resolve) => {
          resolveRequest = resolve;
        },
      ),
    );

    render(<RecommendationsPage />);

    await submitExample();

    expect(
      screen.getByRole("button", {
        name: "적합한 공고를 분석하고 있습니다.",
      }),
    ).toBeDisabled();

    await act(async () => {
      resolveRequest(
        createRecommendationResponse(),
      );
    });

    expect(
      screen.getByRole("button", {
        name: "맞춤 공고 추천받기",
      }),
    ).toBeEnabled();
  });

  it("renders an empty recommendation result", async () => {
    mockGetRecommendations.mockResolvedValue(
      createRecommendationResponse({
        total_recommended: 0,
        items: [],
      }),
    );

    render(<RecommendationsPage />);

    await submitExample();

    expect(
      await screen.findByText(
        "추천 조건에 맞는 공고가 없습니다.",
      ),
    ).toBeInTheDocument();
  });

  it("renders a validation error for HTTP 422", async () => {
    mockGetRecommendations.mockRejectedValue(
      new ApiError(
        422,
        "Validation failed",
      ),
    );

    render(<RecommendationsPage />);

    await submitExample();

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(
      "기업 프로필의 입력값을 확인하세요.",
    );
  });

  it("renders a general API error", async () => {
    mockGetRecommendations.mockRejectedValue(
      new Error("Network failure"),
    );

    render(<RecommendationsPage />);

    await submitExample();

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(
      "추천 공고를 불러오지 못했습니다. API 서버 상태를 확인하세요.",
    );

    expect(
      screen.getByRole("button", {
        name: "맞춤 공고 추천받기",
      }),
    ).toBeEnabled();
  });
});