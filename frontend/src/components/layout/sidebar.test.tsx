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
  within,
} from "@testing-library/react";

import { Sidebar } from "./sidebar";

const navigation = vi.hoisted(() => ({
  pathname: "/",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
}));

const ACTIVE_CLASS = "text-blue-400";

describe("Sidebar", () => {
  beforeEach(() => {
    navigation.pathname = "/";
  });

  it("renders branding and version information", () => {
    render(<Sidebar />);

    expect(
      screen.getByRole("heading", {
        name: "Bid Radar",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Business Intelligence"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("v0.3.0-dev"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "Bid Radar Business Intelligence",
      }),
    ).toHaveAttribute("href", "/");
  });

  it("renders all available navigation links", () => {
    render(<Sidebar />);

    const nav = within(
      screen.getByRole("navigation"),
    );

    expect(
      nav.getAllByRole("link"),
    ).toHaveLength(3);

    expect(
      nav.getByRole("link", {
        name: "대시보드",
      }),
    ).toHaveAttribute("href", "/");

    expect(
      nav.getByRole("link", {
        name: "입찰공고",
      }),
    ).toHaveAttribute("href", "/bids");

    expect(
      nav.getByRole("link", {
        name: "맞춤 추천",
      }),
    ).toHaveAttribute(
      "href",
      "/recommendations",
    );
  });

  it("highlights the dashboard on the root path", () => {
    render(<Sidebar />);

    expect(
      screen.getByRole("link", {
        name: "대시보드",
      }),
    ).toHaveClass(ACTIVE_CLASS);

    expect(
      screen.getByRole("link", {
        name: "입찰공고",
      }),
    ).not.toHaveClass(ACTIVE_CLASS);

    expect(
      screen.getByRole("link", {
        name: "맞춤 추천",
      }),
    ).not.toHaveClass(ACTIVE_CLASS);
  });

  it("highlights bid navigation on list and detail paths", () => {
    navigation.pathname = "/bids";

    const { rerender } = render(<Sidebar />);

    expect(
      screen.getByRole("link", {
        name: "입찰공고",
      }),
    ).toHaveClass(ACTIVE_CLASS);

    navigation.pathname = "/bids/123";

    rerender(<Sidebar />);

    expect(
      screen.getByRole("link", {
        name: "입찰공고",
      }),
    ).toHaveClass(ACTIVE_CLASS);

    expect(
      screen.getByRole("link", {
        name: "대시보드",
      }),
    ).not.toHaveClass(ACTIVE_CLASS);
  });

  it("highlights recommendation navigation", () => {
    navigation.pathname = "/recommendations";

    render(<Sidebar />);

    expect(
      screen.getByRole("link", {
        name: "맞춤 추천",
      }),
    ).toHaveClass(ACTIVE_CLASS);

    expect(
      screen.getByRole("link", {
        name: "입찰공고",
      }),
    ).not.toHaveClass(ACTIVE_CLASS);
  });

  it("renders upcoming features without navigation links", () => {
    render(<Sidebar />);

    expect(
      screen.getByText("COMING SOON"),
    ).toBeInTheDocument();

    const upcoming = [
      "관심 공고",
      "영업 관리",
      "문서 관리",
      "설정",
    ];

    for (const name of upcoming) {
      expect(
        screen.getByText(name).parentElement,
      ).toHaveClass("cursor-not-allowed");

      expect(
        screen.queryByRole("link", { name }),
      ).not.toBeInTheDocument();
    }
  });
});