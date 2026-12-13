import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Pagination } from "@/components/bids/pagination";


function setup(
  page = 1,
  totalPages = 10,
  loading = false,
) {
  const onChange = vi.fn();
  const user = userEvent.setup();

  const view = render(
    <Pagination
      page={page}
      totalPages={totalPages}
      loading={loading}
      onChange={onChange}
    />,
  );

  return { user, onChange, ...view };
}


describe("Pagination", () => {
  it.each([0, 1])(
    "hides pagination when total pages is %s",
    (totalPages) => {
      const { container } = setup(1, totalPages);

      expect(container).toBeEmptyDOMElement();
    },
  );

  it("renders five page buttons", () => {
    setup();

    for (let page = 1; page <= 5; page++) {
      expect(
        screen.getByRole("button", {
          name: String(page),
        }),
      ).toBeInTheDocument();
    }

    expect(
      screen.queryByRole("button", { name: "6" }),
    ).not.toBeInTheDocument();
  });

  it("renders fewer than five available pages", () => {
    setup(1, 3);

    expect(screen.getAllByRole("button")).toHaveLength(7);
  });

  it("marks the current page", () => {
    setup(3);

    expect(
      screen.getByRole("button", { name: "3" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("centers the page window", () => {
    setup(5);

    for (let page = 3; page <= 7; page++) {
      expect(
        screen.getByRole("button", {
          name: String(page),
        }),
      ).toBeInTheDocument();
    }
  });

  it("adjusts page window near the end", () => {
    setup(10);

    for (let page = 6; page <= 10; page++) {
      expect(
        screen.getByRole("button", {
          name: String(page),
        }),
      ).toBeInTheDocument();
    }
  });

  it("disables previous navigation on first page", () => {
    setup(1);

    expect(
      screen.getByRole("button", { name: "처음" }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "이전 페이지",
      }),
    ).toBeDisabled();
  });

  it("disables next navigation on last page", () => {
    setup(10);

    expect(
      screen.getByRole("button", { name: "마지막" }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "다음 페이지",
      }),
    ).toBeDisabled();
  });

  it("navigates to the first page", async () => {
    const { user, onChange } = setup(5);

    await user.click(
      screen.getByRole("button", { name: "처음" }),
    );

    expect(onChange).toHaveBeenCalledWith(1);
  });

  it("navigates to the previous page", async () => {
    const { user, onChange } = setup(5);

    await user.click(
      screen.getByRole("button", {
        name: "이전 페이지",
      }),
    );

    expect(onChange).toHaveBeenCalledWith(4);
  });

  it("navigates to the next page", async () => {
    const { user, onChange } = setup(5);

    await user.click(
      screen.getByRole("button", {
        name: "다음 페이지",
      }),
    );

    expect(onChange).toHaveBeenCalledWith(6);
  });

  it("navigates to the last page", async () => {
    const { user, onChange } = setup(5);

    await user.click(
      screen.getByRole("button", { name: "마지막" }),
    );

    expect(onChange).toHaveBeenCalledWith(10);
  });

  it("navigates to a selected page", async () => {
    const { user, onChange } = setup(1);

    await user.click(
      screen.getByRole("button", { name: "4" }),
    );

    expect(onChange).toHaveBeenCalledWith(4);
  });

  it("disables all buttons while loading", () => {
    setup(5, 10, true);

    for (const button of screen.getAllByRole("button")) {
      expect(button).toBeDisabled();
    }
  });

  it("prevents navigation while loading", async () => {
    const { user, onChange } = setup(5, 10, true);

    await user.click(
      screen.getByRole("button", {
        name: "다음 페이지",
      }),
    );

    expect(onChange).not.toHaveBeenCalled();
  });
});