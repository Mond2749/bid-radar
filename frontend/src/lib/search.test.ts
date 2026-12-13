import { describe, expect, it } from "vitest";

import {
  normalizeFilters,
  validateFilters,
  buildUrlParams,
  parseSearchParams,
  buildSearchParams,
  buildListHref,
  getSafeReturnPath,
  buildBidDetailHref,
} from "@/lib/search";

import {
  DEFAULT_FILTERS,
  type BidSearchFilters,
} from "@/types/search";


function createFilters(
  overrides: Partial<BidSearchFilters> = {},
): BidSearchFilters {
  return {
    ...DEFAULT_FILTERS,
    ...overrides,
  };
}


describe("normalizeFilters", () => {
  it("preserves default filters", () => {
    expect(normalizeFilters(createFilters())).toEqual(
      DEFAULT_FILTERS,
    );
  });

  it("normalizes keyword whitespace", () => {
    const result = normalizeFilters(
      createFilters({
        keyword: " SIEM , Splunk ,, QRadar ",
      }),
    );

    expect(result.keyword).toBe("SIEM,Splunk,QRadar");
  });

  it("trims organization and numeric fields", () => {
    const result = normalizeFilters(
      createFilters({
        organization: " 서울시 ",
        min_budget: " 10000 ",
        max_budget: " 50000 ",
        category_id: " 1 ",
      }),
    );

    expect(result.organization).toBe("서울시");
    expect(result.min_budget).toBe("10000");
    expect(result.max_budget).toBe("50000");
    expect(result.category_id).toBe("1");
  });

  it("does not mutate original filters", () => {
    const filters = createFilters({
      keyword: " SIEM ",
    });

    normalizeFilters(filters);

    expect(filters.keyword).toBe(" SIEM ");
  });
});


describe("validateFilters", () => {
  it("accepts default filters", () => {
    expect(validateFilters(createFilters())).toBeNull();
  });

  it("accepts valid search conditions", () => {
    expect(
      validateFilters(
        createFilters({
          keyword: "SIEM,Splunk",
          match: "and",
          status: "open",
          min_budget: "10000000",
          max_budget: "100000000",
          organization: "서울시",
          category_id: "1",
          deadline_from: "2026-12-01",
          deadline_to: "2026-12-31",
          sort: "deadline",
          page_size: 50,
        }),
      ),
    ).toBeNull();
  });

  it("accepts 300-character keyword", () => {
    expect(
      validateFilters(
        createFilters({ keyword: "a".repeat(300) }),
      ),
    ).toBeNull();
  });

  it("rejects keyword exceeding 300 characters", () => {
    expect(
      validateFilters(
        createFilters({ keyword: "a".repeat(301) }),
      ),
    ).not.toBeNull();
  });

  it("accepts exactly ten keywords", () => {
    expect(
      validateFilters(
        createFilters({
          keyword: Array.from(
            { length: 10 },
            (_, i) => `keyword${i}`,
          ).join(","),
        }),
      ),
    ).toBeNull();
  });

  it("rejects more than ten keywords", () => {
    expect(
      validateFilters(
        createFilters({
          keyword: Array.from(
            { length: 11 },
            (_, i) => `keyword${i}`,
          ).join(","),
        }),
      ),
    ).not.toBeNull();
  });

  it("rejects comma-only keywords", () => {
    expect(
      validateFilters(
        createFilters({ keyword: ", , ," }),
      ),
    ).not.toBeNull();
  });

  it.each([
    "-1",
    "1.5",
    "abc",
    "1e6",
    "1,000",
    "9223372036854775808",
    "12345678901234567890",
  ])("rejects invalid budget: %s", (value) => {
    expect(
      validateFilters(
        createFilters({ min_budget: value }),
      ),
    ).not.toBeNull();
  });

  it("rejects invalid maximum budget", () => {
    expect(
      validateFilters(
        createFilters({ max_budget: "-1" }),
      ),
    ).not.toBeNull();
  });

  it("accepts zero budget", () => {
    expect(
      validateFilters(
        createFilters({ min_budget: "0" }),
      ),
    ).toBeNull();
  });

  it("accepts PostgreSQL BIGINT maximum", () => {
    expect(
      validateFilters(
        createFilters({
          max_budget: "9223372036854775807",
        }),
      ),
    ).toBeNull();
  });

  it("rejects reversed budget range", () => {
    expect(
      validateFilters(
        createFilters({
          min_budget: "20000",
          max_budget: "10000",
        }),
      ),
    ).not.toBeNull();
  });

  it("accepts equal budget boundaries", () => {
    expect(
      validateFilters(
        createFilters({
          min_budget: "10000",
          max_budget: "10000",
        }),
      ),
    ).toBeNull();
  });

  it("accepts 100-character organization", () => {
    expect(
      validateFilters(
        createFilters({
          organization: "a".repeat(100),
        }),
      ),
    ).toBeNull();
  });

  it("rejects oversized organization", () => {
    expect(
      validateFilters(
        createFilters({
          organization: "a".repeat(101),
        }),
      ),
    ).not.toBeNull();
  });

  it.each([
    "0",
    "-1",
    "abc",
    "1.5",
    "9223372036854775808",
  ])("rejects invalid category ID: %s", (value) => {
    expect(
      validateFilters(
        createFilters({ category_id: value }),
      ),
    ).not.toBeNull();
  });

  it("accepts valid category ID", () => {
    expect(
      validateFilters(
        createFilters({ category_id: "1" }),
      ),
    ).toBeNull();
  });

  it.each([
    "2026-02-30",
    "2026-02-29",
    "2026-13-01",
    "2026-00-01",
    "2026-12-32",
    "0000-01-01",
    "2026/12/13",
    "2026-1-1",
    "invalid",
  ])("rejects invalid date: %s", (value) => {
    expect(
      validateFilters(
        createFilters({ deadline_from: value }),
      ),
    ).not.toBeNull();
  });

  it("accepts leap-year date", () => {
    expect(
      validateFilters(
        createFilters({
          deadline_from: "2028-02-29",
        }),
      ),
    ).toBeNull();
  });

  it("rejects invalid ending date", () => {
    expect(
      validateFilters(
        createFilters({
          deadline_to: "2026-02-30",
        }),
      ),
    ).not.toBeNull();
  });

  it("rejects reversed deadline range", () => {
    expect(
      validateFilters(
        createFilters({
          deadline_from: "2026-12-31",
          deadline_to: "2026-12-01",
        }),
      ),
    ).not.toBeNull();
  });

  it("accepts equal deadline boundaries", () => {
    expect(
      validateFilters(
        createFilters({
          deadline_from: "2026-12-13",
          deadline_to: "2026-12-13",
        }),
      ),
    ).toBeNull();
  });

  it("rejects invalid match", () => {
    expect(
      validateFilters(
        createFilters({
          match: "invalid" as BidSearchFilters["match"],
        }),
      ),
    ).not.toBeNull();
  });

  it("rejects invalid status", () => {
    expect(
      validateFilters(
        createFilters({
          status: "invalid" as BidSearchFilters["status"],
        }),
      ),
    ).not.toBeNull();
  });

  it("rejects invalid sort", () => {
    expect(
      validateFilters(
        createFilters({
          sort: "invalid" as BidSearchFilters["sort"],
        }),
      ),
    ).not.toBeNull();
  });

  it.each([0, 1, 15, 101, -1])(
    "rejects invalid page size: %s",
    (value) => {
      expect(
        validateFilters(
          createFilters({ page_size: value }),
        ),
      ).not.toBeNull();
    },
  );

  it.each([10, 20, 50, 100])(
    "accepts valid page size: %s",
    (value) => {
      expect(
        validateFilters(
          createFilters({ page_size: value }),
        ),
      ).toBeNull();
    },
  );
});


describe("buildUrlParams", () => {
  it("omits default parameters", () => {
    expect(
      buildUrlParams(createFilters()).toString(),
    ).toBe("");
  });

  it("includes non-default parameters", () => {
    const params = buildUrlParams(
      createFilters({
        keyword: "SIEM",
        match: "and",
        status: "open",
        sort: "deadline",
        page_size: 50,
      }),
      3,
    );

    expect(params.get("keyword")).toBe("SIEM");
    expect(params.get("match")).toBe("and");
    expect(params.get("status")).toBe("open");
    expect(params.get("sort")).toBe("deadline");
    expect(params.get("page_size")).toBe("50");
    expect(params.get("page")).toBe("3");
  });

  it("trims optional fields", () => {
    const params = buildUrlParams(
      createFilters({
        keyword: " SIEM ",
        organization: " 서울시 ",
      }),
    );

    expect(params.get("keyword")).toBe("SIEM");
    expect(params.get("organization")).toBe("서울시");
  });

  it("omits whitespace-only fields", () => {
    const params = buildUrlParams(
      createFilters({ keyword: "   " }),
    );

    expect(params.has("keyword")).toBe(false);
  });

  it("preserves date-only URL parameters", () => {
    const params = buildUrlParams(
      createFilters({
        deadline_from: "2026-12-01",
        deadline_to: "2026-12-31",
      }),
    );

    expect(params.get("deadline_from")).toBe(
      "2026-12-01",
    );

    expect(params.get("deadline_to")).toBe(
      "2026-12-31",
    );
  });
});


describe("parseSearchParams", () => {
  it("restores default filters", () => {
    expect(
      parseSearchParams(new URLSearchParams()),
    ).toEqual({
      filters: DEFAULT_FILTERS,
      page: 1,
      error: null,
    });
  });

  it("restores all search filters", () => {
    const filters = createFilters({
      keyword: "정보보안,SIEM",
      match: "and",
      status: "open",
      min_budget: "10000000",
      max_budget: "100000000",
      organization: "서울시",
      category_id: "1",
      deadline_from: "2026-12-01",
      deadline_to: "2026-12-31",
      sort: "deadline",
      page_size: 50,
    });

    const result = parseSearchParams(
      buildUrlParams(filters, 3),
    );

    expect(result.filters).toEqual(filters);
    expect(result.page).toBe(3);
    expect(result.error).toBeNull();
  });

  it("normalizes restored keywords", () => {
    const params = new URLSearchParams({
      keyword: " SIEM , Splunk ",
    });

    const result = parseSearchParams(params);

    expect(result.filters.keyword).toBe("SIEM,Splunk");
    expect(result.error).toBeNull();
  });

  it.each([
    "0",
    "-1",
    "1.5",
    "abc",
    "",
    "1000001",
    "9007199254740992",
    "1e3",
  ])("rejects invalid page: %s", (page) => {
    const result = parseSearchParams(
      new URLSearchParams({ page }),
    );

    expect(result.page).toBe(1);
    expect(result.filters).toEqual(DEFAULT_FILTERS);
    expect(result.error).toBe(
      "잘못된 페이지 번호입니다.",
    );
  });

  it("accepts maximum page", () => {
    const result = parseSearchParams(
      new URLSearchParams({ page: "1000000" }),
    );

    expect(result.page).toBe(1000000);
    expect(result.error).toBeNull();
  });

  it.each([
    "status=invalid",
    "sort=invalid",
    "match=invalid",
    "page_size=15",
    "min_budget=-1",
    "category_id=0",
    "deadline_from=2026-02-30",
  ])("rejects invalid URL filters: %s", (query) => {
    const result = parseSearchParams(
      new URLSearchParams(query),
    );

    expect(result.error).not.toBeNull();
    expect(result.page).toBe(1);
    expect(result.filters).toEqual(DEFAULT_FILTERS);
  });

  it("ignores unknown URL parameters", () => {
    const result = parseSearchParams(
      new URLSearchParams({
        unknown_parameter: "test",
      }),
    );

    expect(result.filters).toEqual(DEFAULT_FILTERS);
    expect(result.error).toBeNull();
  });
});


describe("buildSearchParams", () => {
  it("includes default API parameters", () => {
    const params = buildSearchParams(createFilters());

    expect(params.get("page")).toBe("1");
    expect(params.get("page_size")).toBe("20");
    expect(params.get("match")).toBe("or");
    expect(params.get("status")).toBe("all");
    expect(params.get("sort")).toBe("latest");
  });

  it("includes selected search filters", () => {
    const params = buildSearchParams(
      createFilters({
        keyword: "정보보안",
        status: "open",
        min_budget: "10000000",
        page_size: 50,
      }),
      2,
    );

    expect(params.get("keyword")).toBe("정보보안");
    expect(params.get("status")).toBe("open");
    expect(params.get("min_budget")).toBe("10000000");
    expect(params.get("page_size")).toBe("50");
    expect(params.get("page")).toBe("2");
  });

  it("converts starting date to KST", () => {
    const params = buildSearchParams(
      createFilters({
        deadline_from: "2026-12-13",
      }),
    );

    expect(params.get("deadline_from")).toBe(
      "2026-12-13T00:00:00+09:00",
    );
  });

  it("converts ending date to KST", () => {
    const params = buildSearchParams(
      createFilters({
        deadline_to: "2026-12-13",
      }),
    );

    expect(params.get("deadline_to")).toBe(
      "2026-12-13T23:59:59.999999+09:00",
    );
  });

  it("omits empty optional parameters", () => {
    const params = buildSearchParams(createFilters());

    expect(params.has("keyword")).toBe(false);
    expect(params.has("deadline_from")).toBe(false);
    expect(params.has("deadline_to")).toBe(false);
  });
});


describe("buildListHref", () => {
  it("creates default list URL", () => {
    expect(buildListHref(createFilters())).toBe(
      "/bids",
    );
  });

  it("creates paginated list URL", () => {
    expect(buildListHref(createFilters(), 2)).toBe(
      "/bids?page=2",
    );
  });

  it("encodes Korean search keywords", () => {
    const href = buildListHref(
      createFilters({ keyword: "정보보안" }),
    );

    const url = new URL(href, "http://localhost");

    expect(url.pathname).toBe("/bids");
    expect(url.searchParams.get("keyword")).toBe(
      "정보보안",
    );
  });
});


describe("getSafeReturnPath", () => {
  it.each([null, ""])(
    "handles missing return path: %s",
    (value) => {
      expect(getSafeReturnPath(value)).toBe("/bids");
    },
  );

  it("accepts bid list path", () => {
    expect(getSafeReturnPath("/bids")).toBe("/bids");
  });

  it("preserves valid search parameters", () => {
    expect(
      getSafeReturnPath("/bids?page=2&keyword=SIEM"),
    ).toBe("/bids?page=2&keyword=SIEM");
  });

  it("removes unknown parameters", () => {
    expect(
      getSafeReturnPath(
        "/bids?page=2&unknown=test",
      ),
    ).toBe("/bids?page=2");
  });

  it("removes URL fragment", () => {
    expect(
      getSafeReturnPath("/bids?page=2#test"),
    ).toBe("/bids?page=2");
  });

  it.each([
    "https://evil.example/bids",
    "//evil.example/bids",
    "https://localhost/bids",
    "http://localhost:3000/bids",
    "http://localhost.evil.example/bids",
    "javascript:alert(1)",
    "data:text/html,test",
    "/admin",
    "/recommendations",
    "/bids/1",
    "/bids?page=0",
    "/bids?status=invalid",
    "/bids?min_budget=-1",
    "http://[",
  ])("rejects unsafe return path: %s", (value) => {
    expect(getSafeReturnPath(value)).toBe("/bids");
  });
});


describe("buildBidDetailHref", () => {
  it("creates default detail URL", () => {
    expect(buildBidDetailHref(1)).toBe(
      "/bids/1?returnTo=%2Fbids",
    );
  });

  it("preserves search conditions", () => {
    const href = buildBidDetailHref(
      123,
      "/bids?page=2&keyword=SIEM",
    );

    const url = new URL(href, "http://localhost");

    expect(url.pathname).toBe("/bids/123");

    expect(url.searchParams.get("returnTo")).toBe(
      "/bids?page=2&keyword=SIEM",
    );
  });

  it("sanitizes external return URL", () => {
    const href = buildBidDetailHref(
      123,
      "https://evil.example/bids",
    );

    const url = new URL(href, "http://localhost");

    expect(url.searchParams.get("returnTo")).toBe(
      "/bids",
    );
  });
});