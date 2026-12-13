export function formatNumber(value: number): string {
  return new Intl.NumberFormat("ko-KR").format(value);
}

export function formatCurrency(
  value: number | null,
): string {
  if (value === null) {
    return "미확인";
  }

  return `${formatNumber(value)}원`;
}

export function formatCompactCurrency(
  value: number | null,
): string {
  if (value === null) {
    return "미확인";
  }

  if (value >= 100000000) {
    return `${(value / 100000000).toFixed(1)}억원`;
  }

  if (value >= 10000) {
    return `${formatNumber(
      Math.round(value / 10000),
    )}만원`;
  }

  return formatCurrency(value);
}

export function formatDate(
  value: string | null,
): string {
  if (!value) {
    return "미확인";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

export function formatDateTime(
  value: string | null,
): string {
  if (!value) {
    return "미확인";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}