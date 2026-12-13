import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Database } from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";

function renderCard(value = "1,066") {
  return render(
    <StatCard
      title="전체 유효 공고"
      value={value}
      description="최신 유효 입찰공고 기준"
      icon={Database}
    />,
  );
}

describe("StatCard", () => {
  it("renders the title and description", () => {
    renderCard();

    expect(
      screen.getByText("전체 유효 공고"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("최신 유효 입찰공고 기준"),
    ).toBeInTheDocument();
  });

  it("renders a formatted numeric value", () => {
    renderCard();

    expect(
      screen.getByText("1,066"),
    ).toBeInTheDocument();
  });

  it("renders a zero value", () => {
    renderCard("0");

    expect(
      screen.getByText("0"),
    ).toBeInTheDocument();
  });

  it("renders the supplied icon", () => {
    const { container } = renderCard();

    expect(
      container.querySelector("svg"),
    ).toBeInTheDocument();
  });
});