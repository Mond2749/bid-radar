import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  ApiError,
  apiFetch,
  getStatistics,
  getBids,
  getBidDetail,
  getOrganizations,
  getCategories,
  getRecentBids,
  getRecommendations,
} from "@/lib/api";

import type {
  RecommendationRequest,
} from "@/types/recommendation";


const fetchMock = vi.fn<typeof fetch>();

const BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://127.0.0.1:8000/api/v1"
).replace(/\/+$/, "");


function mockJson(
  data: unknown,
  status = 200,
) {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(data), {
      status,
      headers: {
        "Content-Type": "application/json",
      },
    }),
  );
}


function getRequest() {
  const call = fetchMock.mock.calls[0];

  return {
    url: new URL(String(call[0])),
    options: call[1] ?? {},
    headers: new Headers(call[1]?.headers),
  };
}


beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});


afterEach(() => {
  vi.unstubAllGlobals();
});


describe("ApiError", () => {
  it("preserves HTTP status and message", () => {
    const error = new ApiError(404, "Not found");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("ApiError");
    expect(error.status).toBe(404);
    expect(error.message).toBe("Not found");
  });
});


describe("apiFetch", () => {
  it("returns parsed JSON response", async () => {
    const data = { status: "ok" };

    mockJson(data);

    const result = await apiFetch("/test");

    expect(result).toEqual(data);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses the configured API base URL", async () => {
    mockJson({});

    await apiFetch("/test");

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${BASE_URL}/test`,
    );
  });

  it("sets JSON Accept header", async () => {
    mockJson({});

    await apiFetch("/test");

    expect(
      getRequest().headers.get("Accept"),
    ).toBe("application/json");
  });

  it("preserves custom request headers", async () => {
    mockJson({});

    await apiFetch("/test", {
      headers: {
        "X-Request-ID": "test-123",
      },
    });

    expect(
      getRequest().headers.get("X-Request-ID"),
    ).toBe("test-123");
  });

  it("sets Content-Type for JSON body", async () => {
    mockJson({});

    await apiFetch("/test", {
      method: "POST",
      body: JSON.stringify({ keyword: "SIEM" }),
    });

    expect(
      getRequest().headers.get("Content-Type"),
    ).toBe("application/json");
  });

  it("does not add Content-Type without body", async () => {
    mockJson({});

    await apiFetch("/test");

    expect(
      getRequest().headers.get("Content-Type"),
    ).toBeNull();
  });

  it("disables request caching", async () => {
    mockJson({});

    await apiFetch("/test");

    expect(
      getRequest().options.cache,
    ).toBe("no-store");
  });

  it("uses a 15-second timeout by default", async () => {
    const timeoutSpy = vi.spyOn(
      AbortSignal,
      "timeout",
    );

    mockJson({});

    await apiFetch("/test");

    expect(timeoutSpy).toHaveBeenCalledWith(15000);

    expect(
      getRequest().options.signal,
    ).toBeDefined();
  });

  it("preserves a caller-provided signal", async () => {
    const controller = new AbortController();

    const timeoutSpy = vi.spyOn(
      AbortSignal,
      "timeout",
    );

    mockJson({});

    await apiFetch("/test", {
      signal: controller.signal,
    });

    expect(
      getRequest().options.signal,
    ).toBe(controller.signal);

    expect(timeoutSpy).not.toHaveBeenCalled();
  });

  it.each([
    400,
    401,
    403,
    404,
    422,
    429,
    500,
    503,
  ])("handles HTTP error %s", async (status) => {
    mockJson({ detail: "Request failed" }, status);

    await expect(
      apiFetch("/test"),
    ).rejects.toMatchObject({
      name: "ApiError",
      status,
      message: `API 요청 실패 (${status})`,
    });
  });

  it("propagates network errors", async () => {
    const error = new TypeError("Failed to fetch");

    fetchMock.mockRejectedValueOnce(error);

    await expect(
      apiFetch("/test"),
    ).rejects.toBe(error);
  });

  it("propagates timeout errors", async () => {
    const error = new DOMException(
      "Request timed out",
      "TimeoutError",
    );

    fetchMock.mockRejectedValueOnce(error);

    await expect(
      apiFetch("/test"),
    ).rejects.toBe(error);
  });

  it("propagates aborted request errors", async () => {
    const error = new DOMException(
      "Request aborted",
      "AbortError",
    );

    fetchMock.mockRejectedValueOnce(error);

    await expect(
      apiFetch("/test"),
    ).rejects.toBe(error);
  });

  it("rejects invalid JSON responses", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("invalid-json", {
        status: 200,
      }),
    );

    await expect(
      apiFetch("/test"),
    ).rejects.toThrow();
  });
});


describe("getStatistics", () => {
  it("requests dashboard statistics", async () => {
    const data = {
      total_bids: 100,
      open_bids: 50,
    };

    mockJson(data);

    expect(await getStatistics()).toEqual(data);

    expect(getRequest().url.pathname).toBe(
      new URL(`${BASE_URL}/statistics`).pathname,
    );
  });
});


describe("getBids", () => {
  it("requests the bid list", async () => {
    const data = {
      total: 0,
      page: 1,
      page_size: 20,
      total_pages: 0,
      items: [],
    };

    mockJson(data);

    expect(await getBids()).toEqual(data);

    expect(getRequest().url.pathname).toBe(
      new URL(`${BASE_URL}/bids`).pathname,
    );
  });

  it("passes search parameters", async () => {
    mockJson({ items: [] });

    await getBids(
      new URLSearchParams({
        keyword: "SIEM",
        status: "open",
        page: "2",
        page_size: "50",
        min_budget: "10000000",
      }),
    );

    const params = getRequest().url.searchParams;

    expect(params.get("keyword")).toBe("SIEM");
    expect(params.get("status")).toBe("open");
    expect(params.get("page")).toBe("2");
    expect(params.get("page_size")).toBe("50");
    expect(params.get("min_budget")).toBe("10000000");
  });

  it("preserves Korean search keywords", async () => {
    mockJson({ items: [] });

    await getBids(
      new URLSearchParams({
        keyword: "정보보안,보안관제",
      }),
    );

    expect(
      getRequest().url.searchParams.get("keyword"),
    ).toBe("정보보안,보안관제");
  });

  it("preserves timezone-aware deadlines", async () => {
    mockJson({ items: [] });

    const deadline = "2026-12-13T00:00:00+09:00";

    await getBids(
      new URLSearchParams({
        deadline_from: deadline,
      }),
    );

    expect(
      getRequest().url.searchParams.get(
        "deadline_from",
      ),
    ).toBe(deadline);
  });
});


describe("getBidDetail", () => {
  it("requests a specific bid", async () => {
    const data = {
      id: 123,
      title: "정보보안 시스템 유지보수",
    };

    mockJson(data);

    expect(await getBidDetail(123)).toEqual(data);

    expect(getRequest().url.pathname).toBe(
      new URL(`${BASE_URL}/bids/123`).pathname,
    );
  });

  it("handles missing bids", async () => {
    mockJson({ detail: "Not found" }, 404);

    await expect(
      getBidDetail(999999),
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    });
  });
});


describe("getOrganizations", () => {
  it("uses the default limit", async () => {
    mockJson([]);

    await getOrganizations();

    const url = getRequest().url;

    expect(url.pathname).toBe(
      new URL(`${BASE_URL}/organizations`).pathname,
    );

    expect(url.searchParams.get("limit")).toBe("100");
    expect(url.searchParams.has("keyword")).toBe(false);
  });

  it("passes organization keyword and limit", async () => {
    mockJson([]);

    await getOrganizations("서울시", 50);

    const params = getRequest().url.searchParams;

    expect(params.get("keyword")).toBe("서울시");
    expect(params.get("limit")).toBe("50");
  });
});


describe("getCategories", () => {
  it("uses the default limit", async () => {
    mockJson([]);

    await getCategories();

    const url = getRequest().url;

    expect(url.pathname).toBe(
      new URL(`${BASE_URL}/categories`).pathname,
    );

    expect(url.searchParams.get("limit")).toBe("100");
  });

  it("passes a custom limit", async () => {
    mockJson([]);

    await getCategories(500);

    expect(
      getRequest().url.searchParams.get("limit"),
    ).toBe("500");
  });
});


describe("getRecentBids", () => {
  it("returns only recent bid items", async () => {
    const items = [
      { id: 1, title: "보안관제 용역" },
      { id: 2, title: "SIEM 유지보수" },
    ];

    mockJson({
      total: 2,
      page: 1,
      page_size: 5,
      total_pages: 1,
      items,
    });

    expect(await getRecentBids()).toEqual(items);
  });

  it("uses default recent bid parameters", async () => {
    mockJson({ items: [] });

    await getRecentBids();

    const params = getRequest().url.searchParams;

    expect(params.get("page")).toBe("1");
    expect(params.get("page_size")).toBe("5");
    expect(params.get("sort")).toBe("latest");
  });

  it("supports a custom recent bid limit", async () => {
    mockJson({ items: [] });

    await getRecentBids(10);

    expect(
      getRequest().url.searchParams.get("page_size"),
    ).toBe("10");
  });

  it("handles an empty bid list", async () => {
    mockJson({ items: [] });

    expect(await getRecentBids()).toEqual([]);
  });
});


describe("getRecommendations", () => {
  const profile: RecommendationRequest = {
    company_name: "테스트 보안기업",
    business_keywords: ["정보보안", "보안관제"],
    technology_keywords: ["SIEM", "Splunk", "QRadar"],
    min_budget: 10000000,
    max_budget: 1000000000,
    preparation_days: 3,
    min_score: 40,
    limit: 20,
  };

  it("requests the recommendation endpoint", async () => {
    mockJson({ items: [] });

    await getRecommendations(profile);

    expect(getRequest().url.pathname).toBe(
      new URL(`${BASE_URL}/recommendations`).pathname,
    );
  });

  it("uses the POST method", async () => {
    mockJson({ items: [] });

    await getRecommendations(profile);

    expect(getRequest().options.method).toBe("POST");
  });

  it("sends the complete company profile", async () => {
    mockJson({ items: [] });

    await getRecommendations(profile);

    expect(
      JSON.parse(String(getRequest().options.body)),
    ).toEqual(profile);
  });

  it("sets JSON request headers", async () => {
    mockJson({ items: [] });

    await getRecommendations(profile);

    const headers = getRequest().headers;

    expect(headers.get("Accept")).toBe(
      "application/json",
    );

    expect(headers.get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("returns recommendation results", async () => {
    const data = {
      company_name: profile.company_name,
      evaluated_count: 100,
      total_recommended: 0,
      items: [],
    };

    mockJson(data);

    expect(
      await getRecommendations(profile),
    ).toEqual(data);
  });

  it("handles profile validation errors", async () => {
    mockJson({ detail: "Invalid profile" }, 422);

    await expect(
      getRecommendations(profile),
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
    });
  });
});