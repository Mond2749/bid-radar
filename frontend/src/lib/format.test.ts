import { describe, expect, it } from "vitest";

import {
  formatNumber,
  formatCurrency,
  formatCompactCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/format";


describe("formatNumber", () => {
  it("formats zero", () => {
    expect(formatNumber(0)).toBe("0");
  });

  it("formats thousands", () => {
    expect(formatNumber(1000)).toBe("1,000");
  });

  it("formats millions", () => {
    expect(formatNumber(1000000)).toBe("1,000,000");
  });

  it("formats negative numbers", () => {
    expect(formatNumber(-1000)).toBe("-1,000");
  });
});


describe("formatCurrency", () => {
  it("formats zero budget", () => {
    expect(formatCurrency(0)).toBe("0원");
  });

  it("formats bid budget", () => {
    expect(formatCurrency(50000000)).toBe(
      "50,000,000원"
    );
  });

  it("handles missing budget", () => {
    expect(formatCurrency(null)).toBe("미확인");
  });
});


describe("formatCompactCurrency", () => {
  it("formats small amounts", () => {
    expect(formatCompactCurrency(5000)).toBe(
      "5,000원"
    );
  });

  it("formats ten thousand won", () => {
    expect(formatCompactCurrency(10000)).toBe(
      "1만원"
    );
  });

  it("formats millions", () => {
    expect(formatCompactCurrency(50000000)).toBe(
      "5,000만원"
    );
  });

  it("formats hundred million won", () => {
    expect(formatCompactCurrency(100000000)).toBe(
      "1.0억원"
    );
  });

  it("formats large budgets", () => {
    expect(formatCompactCurrency(150000000)).toBe(
      "1.5억원"
    );
  });

  it("handles missing amounts", () => {
    expect(formatCompactCurrency(null)).toBe(
      "미확인"
    );
  });
});


describe("formatDate", () => {
  it("handles missing dates", () => {
    expect(formatDate(null)).toBe("미확인");
  });

  it("converts UTC date to Korean date", () => {
    const result = formatDate(
      "2026-12-12T16:00:00Z"
    );

    expect(result).toContain("2026");
    expect(result).toMatch(/12\D+13/);
  });

  it("preserves Korean calendar date", () => {
    const result = formatDate(
      "2026-12-13T10:00:00+09:00"
    );

    expect(result).toMatch(/12\D+13/);
  });
});


describe("formatDateTime", () => {
  it("handles missing datetime", () => {
    expect(formatDateTime(null)).toBe("미확인");
  });

  it("converts UTC to KST", () => {
    const result = formatDateTime(
      "2026-12-13T01:30:00Z"
    );

    expect(result).toContain("10:30");
  });

  it("handles date rollover in KST", () => {
    const result = formatDateTime(
      "2026-12-12T16:30:00Z"
    );

    expect(result).toMatch(/12\D+13/);
    expect(result).toContain("01:30");
  });

  it("preserves timezone-aware Korean time", () => {
    const result = formatDateTime(
      "2026-12-13T18:00:00+09:00"
    );

    expect(result).toContain("18:00");
  });
});