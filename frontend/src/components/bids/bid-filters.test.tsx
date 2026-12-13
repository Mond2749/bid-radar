import { useState } from "react";

import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { describe, expect, it, vi } from "vitest";

import { BidFilters } from "@/components/bids/bid-filters";

import {
  DEFAULT_FILTERS,
  type BidSearchFilters,
} from "@/types/search";

import type { Category } from "@/types/api";


const categories: Category[] = [
  {
    id: 1,
    code: "001",
    name: "정보보안",
    large_name: null,
    middle_name: null,
  },
  {
    id: 2,
    code: "002",
    name: null,
    large_name: null,
    middle_name: null,
  },
];


function setup(
  initialFilters: Partial<BidSearchFilters> = {},
  loading = false,
) {
  const user = userEvent.setup();

  const onChange = vi.fn();
  const onSearch = vi.fn();
  const onReset = vi.fn();

  function Wrapper() {
    const [filters, setFilters] = useState({
      ...DEFAULT_FILTERS,
      ...initialFilters,
    });

    return (
      <BidFilters
        filters={filters}
        categories={categories}
        loading={loading}
        onChange={(nextFilters) => {
          setFilters(nextFilters);
          onChange(nextFilters);
        }}
        onSearch={onSearch}
        onReset={() => {
          setFilters({ ...DEFAULT_FILTERS });
          onReset();
        }}
      />
    );
  }

  render(<Wrapper />);

  return {
    user,
    onChange,
    onSearch,
    onReset,
  };
}


describe("BidFilters", () => {
  it("renders default search filters", () => {
    setup();

    expect(
      screen.getByLabelText("검색 키워드"),
    ).toHaveValue("");

    expect(
      screen.getByLabelText("검색 조건"),
    ).toHaveValue("or");

    expect(
      screen.getByLabelText("공고 상태"),
    ).toHaveValue("all");

    expect(
      screen.getByLabelText("정렬 기준"),
    ).toHaveValue("latest");

    expect(
      screen.getByLabelText("페이지당 공고 수"),
    ).toHaveValue("20");
  });

  it("renders previously applied filters", () => {
    setup({
      keyword: "SIEM",
      status: "open",
      page_size: 50,
    });

    expect(
      screen.getByLabelText("검색 키워드"),
    ).toHaveValue("SIEM");

    expect(
      screen.getByLabelText("공고 상태"),
    ).toHaveValue("open");

    expect(
      screen.getByLabelText("페이지당 공고 수"),
    ).toHaveValue("50");
  });

  it("updates search keywords", async () => {
    const { user, onChange } = setup();

    await user.type(
      screen.getByLabelText("검색 키워드"),
      "SIEM",
    );

    expect(onChange).toHaveBeenLastCalledWith({
      ...DEFAULT_FILTERS,
      keyword: "SIEM",
    });
  });

  it.each([
    ["검색 조건", "and", "match"],
    ["공고 상태", "open", "status"],
    ["사업 분류", "1", "category_id"],
    ["정렬 기준", "deadline", "sort"],
  ])(
    "updates select field %s",
    async (label, value, field) => {
      const { user, onChange } = setup();

      await user.selectOptions(
        screen.getByLabelText(label),
        value,
      );

      expect(onChange).toHaveBeenLastCalledWith({
        ...DEFAULT_FILTERS,
        [field]: value,
      });
    },
  );

  it.each([
    ["최소 예산 (원)", "10000000", "min_budget"],
    ["최대 예산 (원)", "100000000", "max_budget"],
    ["발주기관", "서울시", "organization"],
  ])(
    "updates input field %s",
    (label, value, field) => {
      const { onChange } = setup();

      fireEvent.change(
        screen.getByLabelText(label),
        { target: { value } },
      );

      expect(onChange).toHaveBeenLastCalledWith({
        ...DEFAULT_FILTERS,
        [field]: value,
      });
    },
  );

  it.each([
    ["마감일 시작", "deadline_from"],
    ["마감일 종료", "deadline_to"],
  ])(
    "updates date field %s",
    (label, field) => {
      const { onChange } = setup();

      fireEvent.change(
        screen.getByLabelText(label),
        {
          target: { value: "2026-12-13" },
        },
      );

      expect(onChange).toHaveBeenLastCalledWith({
        ...DEFAULT_FILTERS,
        [field]: "2026-12-13",
      });
    },
  );

  it("converts page size to a number", async () => {
    const { user, onChange } = setup();

    await user.selectOptions(
      screen.getByLabelText("페이지당 공고 수"),
      "50",
    );

    expect(onChange).toHaveBeenLastCalledWith({
      ...DEFAULT_FILTERS,
      page_size: 50,
    });
  });

  it("renders category names", () => {
    setup();

    expect(
      screen.getByRole("option", {
        name: "정보보안",
      }),
    ).toBeInTheDocument();
  });

  it("uses category code when name is missing", () => {
    setup();

    expect(
      screen.getByRole("option", { name: "002" }),
    ).toBeInTheDocument();
  });

  it("submits search filters", async () => {
    const { user, onSearch } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "검색",
      }),
    );

    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it("submits search using Enter", async () => {
    const { user, onSearch } = setup();

    await user.type(
      screen.getByLabelText("검색 키워드"),
      "SIEM{Enter}",
    );

    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it("resets search filters", async () => {
    const { user, onReset, onSearch } = setup({
      keyword: "SIEM",
      status: "open",
      page_size: 50,
    });

    await user.click(
      screen.getByRole("button", {
        name: "필터 초기화",
      }),
    );

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onSearch).not.toHaveBeenCalled();

    expect(
      screen.getByLabelText("검색 키워드"),
    ).toHaveValue("");

    expect(
      screen.getByLabelText("공고 상태"),
    ).toHaveValue("all");
  });

  it("disables search and reset while loading", () => {
    setup({}, true);

    expect(
      screen.getByRole("button", {
        name: "검색",
      }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "필터 초기화",
      }),
    ).toBeDisabled();
  });

  it("limits keyword length", () => {
    setup();

    expect(
      screen.getByLabelText("검색 키워드"),
    ).toHaveAttribute("maxlength", "300");
  });

  it("limits organization length", () => {
    setup();

    expect(
      screen.getByLabelText("발주기관"),
    ).toHaveAttribute("maxlength", "100");
  });

  it("limits budget input length", () => {
    setup();

    expect(
      screen.getByLabelText("최소 예산 (원)"),
    ).toHaveAttribute("maxlength", "19");

    expect(
      screen.getByLabelText("최대 예산 (원)"),
    ).toHaveAttribute("maxlength", "19");
  });
});