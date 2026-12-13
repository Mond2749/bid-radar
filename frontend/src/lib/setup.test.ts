import { describe, expect, it } from "vitest";

describe("Vitest environment", () => {
  it("runs basic assertions", () => {
    expect(1 + 1).toBe(2);
  });

  it("supports browser environment", () => {
    expect(document).toBeDefined();
    expect(window).toBeDefined();
  });
});