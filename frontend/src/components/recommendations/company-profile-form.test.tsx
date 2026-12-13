import {
  render,
  screen,
  fireEvent,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  CompanyProfileForm,
} from "@/components/recommendations/company-profile-form";

import {
  createRecommendationRequest,
} from "@/test/fixtures/recommendation";

function setup(loading = false) {
  const onSubmit = vi.fn();
  const user = userEvent.setup();

  const result = render(
    <CompanyProfileForm
      loading={loading}
      onSubmit={onSubmit}
    />,
  );

  return {
    ...result,
    user,
    onSubmit,
  };
}

function loadExample() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "정보보안 기업 예시",
    }),
  );
}

function submitForm() {
  const button = screen.getByRole("button", {
    name: "맞춤 공고 추천받기",
  });

  const form = button.closest("form");

  if (!form) {
    throw new Error("Recommendation form not found");
  }

  fireEvent.submit(form);
}

describe("CompanyProfileForm", () => {
  it("renders the company profile form", () => {
    setup();

    expect(
      screen.getByRole("heading", {
        name: "기업 프로필",
      }),
    ).toBeInTheDocument();

    for (const label of [
      "기업명",
      "주요 사업 분야",
      "보유 기술 및 솔루션",
      "최소 사업 예산 (원)",
      "최대 사업 예산 (원)",
      "최소 준비 기간 (일)",
      "최소 추천 점수",
      "최대 추천 공고 수",
    ]) {
      expect(
        screen.getByLabelText(label),
      ).toBeInTheDocument();
    }
  });

  it("renders default numeric values", () => {
    setup();

    expect(
      screen.getByLabelText("최소 사업 예산 (원)"),
    ).toHaveValue(0);

    expect(
      screen.getByLabelText("최대 사업 예산 (원)"),
    ).toHaveValue(1000000000);

    expect(
      screen.getByLabelText("최소 준비 기간 (일)"),
    ).toHaveValue(3);

    expect(
      screen.getByLabelText("최소 추천 점수"),
    ).toHaveValue("40");

    expect(
      screen.getByLabelText("최대 추천 공고 수"),
    ).toHaveValue("20");
  });

  it("loads the security company example", () => {
    setup();
    loadExample();

    expect(
      screen.getByLabelText("기업명"),
    ).toHaveValue("정보보안 전문기업");

    expect(
      screen.getByLabelText("주요 사업 분야"),
    ).toHaveValue(
      "정보보안, 정보보호, 보안관제, 유지보수",
    );

    expect(
      screen.getByLabelText("보유 기술 및 솔루션"),
    ).toHaveValue(
      "SIEM, Splunk, QRadar, DLP, 네트워크, 시스템",
    );

    expect(
      screen.getByLabelText("최소 사업 예산 (원)"),
    ).toHaveValue(10000000);
  });

  it("submits a valid example profile", async () => {
    const { user, onSubmit } = setup();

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

    expect(onSubmit).toHaveBeenCalledTimes(1);

    expect(onSubmit).toHaveBeenCalledWith(
      createRecommendationRequest(),
    );
  });

  it("trims company name and deduplicates keywords", () => {
    const { onSubmit } = setup();

    loadExample();

    fireEvent.change(
      screen.getByLabelText("기업명"),
      {
        target: {
          value: "  테스트 기업  ",
        },
      },
    );

    fireEvent.change(
      screen.getByLabelText("주요 사업 분야"),
      {
        target: {
          value: "정보보안, 정보보안, , 유지보수",
        },
      },
    );

    fireEvent.change(
      screen.getByLabelText("보유 기술 및 솔루션"),
      {
        target: {
          value: "SIEM, SIEM, QRadar, ",
        },
      },
    );

    submitForm();

    expect(onSubmit).toHaveBeenCalledWith(
      createRecommendationRequest({
        company_name: "테스트 기업",
        business_keywords: [
          "정보보안",
          "유지보수",
        ],
        technology_keywords: [
          "SIEM",
          "QRadar",
        ],
      }),
    );
  });

  it("allows empty technology keywords", () => {
    const { onSubmit } = setup();

    loadExample();

    fireEvent.change(
      screen.getByLabelText("보유 기술 및 솔루션"),
      {
        target: { value: "" },
      },
    );

    submitForm();

    expect(onSubmit).toHaveBeenCalledWith(
      createRecommendationRequest({
        technology_keywords: [],
      }),
    );
  });

  it("rejects an empty company name", () => {
    const { onSubmit } = setup();

    submitForm();

    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent("기업명을 입력하세요.");

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects empty business keywords", () => {
    const { onSubmit } = setup();

    loadExample();

    fireEvent.change(
      screen.getByLabelText("주요 사업 분야"),
      {
        target: { value: ", , ," },
      },
    );

    submitForm();

    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent(
      "사업 분야는 1~20개까지 입력하세요.",
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects more than twenty business keywords", () => {
    const { onSubmit } = setup();

    loadExample();

    fireEvent.change(
      screen.getByLabelText("주요 사업 분야"),
      {
        target: {
          value: Array.from(
            { length: 21 },
            (_, index) => `사업${index}`,
          ).join(","),
        },
      },
    );

    submitForm();

    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent(
      "사업 분야는 1~20개까지 입력하세요.",
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects more than thirty technology keywords", () => {
    const { onSubmit } = setup();

    loadExample();

    fireEvent.change(
      screen.getByLabelText("보유 기술 및 솔루션"),
      {
        target: {
          value: Array.from(
            { length: 31 },
            (_, index) => `기술${index}`,
          ).join(","),
        },
      },
    );

    submitForm();

    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent(
      "보유 기술은 최대 30개까지 입력하세요.",
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects keywords longer than one hundred characters", () => {
    const { onSubmit } = setup();

    loadExample();

    fireEvent.change(
      screen.getByLabelText("주요 사업 분야"),
      {
        target: {
          value: "A".repeat(101),
        },
      },
    );

    submitForm();

    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent(
      "각 키워드는 100자 이하여야 합니다.",
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ["-1", "1000000000"],
    ["10000000", "100"],
    ["1.5", "1000000000"],
  ])(
    "rejects invalid budget range: %s - %s",
    (min, max) => {
      const { onSubmit } = setup();

      loadExample();

      fireEvent.change(
        screen.getByLabelText("최소 사업 예산 (원)"),
        {
          target: { value: min },
        },
      );

      fireEvent.change(
        screen.getByLabelText("최대 사업 예산 (원)"),
        {
          target: { value: max },
        },
      );

      submitForm();

      expect(
        screen.getByRole("alert"),
      ).toHaveTextContent(
        "사업 예산 범위를 올바르게 입력하세요.",
      );

      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it("rejects an invalid preparation period", () => {
    const { onSubmit } = setup();

    loadExample();

    fireEvent.change(
      screen.getByLabelText("최소 준비 기간 (일)"),
      {
        target: { value: "91" },
      },
    );

    submitForm();

    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent(
      "준비 기간은 1~90일이어야 합니다.",
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits selected score and result limits", () => {
    const { onSubmit } = setup();

    loadExample();

    fireEvent.change(
      screen.getByLabelText("최소 추천 점수"),
      {
        target: { value: "80" },
      },
    );

    fireEvent.change(
      screen.getByLabelText("최대 추천 공고 수"),
      {
        target: { value: "50" },
      },
    );

    submitForm();

    expect(onSubmit).toHaveBeenCalledWith(
      createRecommendationRequest({
        min_score: 80,
        limit: 50,
      }),
    );
  });

  it("disables action buttons while loading", () => {
    setup(true);

    expect(
      screen.getByRole("button", {
        name: "정보보안 기업 예시",
      }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "적합한 공고를 분석하고 있습니다.",
      }),
    ).toBeDisabled();
  });
});