import { describe, expect, it } from "vitest";

import { getSafeExternalUrl } from "@/lib/security";


describe("getSafeExternalUrl", () => {
  it.each([
    "https://g2b.go.kr/",
    "https://www.g2b.go.kr/",
    "https://www.g2b.go.kr/test.pdf",
    "https://www.g2b.go.kr/link/PNPE027_01/single/?bidPbancNo=TEST001",
    "https://sub.g2b.go.kr/test",
  ])("allows trusted URL: %s", (url) => {
    expect(getSafeExternalUrl(url)).toBe(url);
  });

  it.each([
    null,
    undefined,
    "",
    "   ",
  ])("rejects missing URL: %s", (url) => {
    expect(getSafeExternalUrl(url)).toBeNull();
  });

  it.each([
    "http://www.g2b.go.kr/",
    "ftp://www.g2b.go.kr/test.pdf",
    "javascript:alert(1)",
    "data:text/html,test",
    "file:///C:/test.txt",
    "blob:https://www.g2b.go.kr/test",
  ])("rejects unsafe protocol: %s", (url) => {
    expect(getSafeExternalUrl(url)).toBeNull();
  });

  it.each([
    "https://example.com/",
    "https://g2b.go.kr.example.com/",
    "https://fakeg2b.go.kr/",
    "https://www.g2b.go.kr.evil.com/",
    "https://g2b-go.kr/",
    "https://127.0.0.1/",
    "https://localhost/",
  ])("rejects untrusted hostname: %s", (url) => {
    expect(getSafeExternalUrl(url)).toBeNull();
  });

  it.each([
    "https://user@www.g2b.go.kr/",
    "https://user:password@www.g2b.go.kr/",
    "https://www.g2b.go.kr@evil.com/",
  ])("rejects embedded credentials: %s", (url) => {
    expect(getSafeExternalUrl(url)).toBeNull();
  });

  it.each([
    "invalid-url",
    "/test.pdf",
    "//www.g2b.go.kr/test.pdf",
    "https://",
  ])("rejects malformed URL: %s", (url) => {
    expect(getSafeExternalUrl(url)).toBeNull();
  });
});