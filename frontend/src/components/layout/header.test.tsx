import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import { Header } from "./header";

const navigation = vi.hoisted(() => ({
  pathname: "/",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
}));

describe("Header", () => {
  beforeEach(() => {
    navigation.pathname = "/";
  });

  it("renders the dashboard header", () => {
    render(<Header />);

    expect(
      screen.getByRole("banner"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Workspace"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("대시보드"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("개발 환경"),
    ).toBeInTheDocument();
  });

  it("renders the bid header for list and detail routes", () => {
    navigation.pathname = "/bids";

    const { rerender } = render(<Header />);

    expect(
      screen.getByText("입찰공고"),
    ).toBeInTheDocument();

    navigation.pathname = "/bids/123";

    rerender(<Header />);

    expect(
      screen.getByText("입찰공고"),
    ).toBeInTheDocument();

    expect(
      screen.queryByText("대시보드"),
    ).not.toBeInTheDocument();
  });

  it("renders the recommendation header", () => {
    navigation.pathname = "/recommendations";

    render(<Header />);

    expect(
      screen.getByText("맞춤 추천"),
    ).toBeInTheDocument();

    expect(
      screen.queryByText("대시보드"),
    ).not.toBeInTheDocument();
  });

  it("uses the default title for an unknown route", () => {
    navigation.pathname = "/unknown";

    render(<Header />);

    expect(
      screen.getByText("대시보드"),
    ).toBeInTheDocument();
  });
});