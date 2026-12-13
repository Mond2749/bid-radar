export function getSafeExternalUrl(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);

    if (url.protocol !== "https:") {
      return null;
    }

    if (url.username || url.password) {
      return null;
    }

    const hostname = url.hostname.toLowerCase();

    const allowedDomains = [
      "g2b.go.kr",
    ];

    const allowed = allowedDomains.some(
      (domain) =>
        hostname === domain ||
        hostname.endsWith(`.${domain}`),
    );

    if (!allowed) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}