import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BidAttachments } from "@/components/bids/bid-attachments";

describe("BidAttachments", () => {
  it("renders an empty attachment message", () => {
    render(<BidAttachments attachments={[]} />);

    expect(
      screen.getByText("등록된 첨부파일이 없습니다."),
    ).toBeInTheDocument();

    expect(screen.getByText("0개")).toBeInTheDocument();
  });

  it("renders attachment names and count", () => {
    render(
      <BidAttachments
        attachments={[
          {
            file_sequence: 1,
            file_name: "제안요청서.pdf",
            file_url: "https://www.g2b.go.kr/rfp.pdf",
          },
          {
            file_sequence: 2,
            file_name: "과업지시서.pdf",
            file_url: "https://www.g2b.go.kr/task.pdf",
          },
        ]}
      />,
    );

    expect(
      screen.getByText("제안요청서.pdf"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("과업지시서.pdf"),
    ).toBeInTheDocument();

    expect(screen.getByText("2개")).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("uses a fallback name for unnamed attachments", () => {
    render(
      <BidAttachments
        attachments={[
          {
            file_sequence: 3,
            file_name: null,
            file_url: "https://www.g2b.go.kr/file.pdf",
          },
        ]}
      />,
    );

    expect(
      screen.getByText("첨부파일 3"),
    ).toBeInTheDocument();
  });

  it("renders safe external link attributes", () => {
    const url = "https://www.g2b.go.kr/rfp.pdf";

    render(
      <BidAttachments
        attachments={[
          {
            file_sequence: 1,
            file_name: "제안요청서.pdf",
            file_url: url,
          },
        ]}
      />,
    );

    const link = screen.getByRole("link", {
      name: "첨부파일 열기",
    });

    expect(link).toHaveAttribute("href", url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it.each([
    "http://www.g2b.go.kr/file.pdf",
    "https://evil.example/file.pdf",
    "https://g2b.go.kr.evil.example/file.pdf",
    "javascript:alert(1)",
    "data:text/html,test",
  ])("blocks unsafe attachment URL: %s", (url) => {
    render(
      <BidAttachments
        attachments={[
          {
            file_sequence: 1,
            file_name: "테스트.pdf",
            file_url: url,
          },
        ]}
      />,
    );

    expect(
      screen.queryByRole("link"),
    ).not.toBeInTheDocument();

    expect(
      screen.getByTitle("허용되지 않은 외부 링크"),
    ).toBeInTheDocument();
  });

  it("displays the file safety disclaimer", () => {
    render(<BidAttachments attachments={[]} />);

    expect(
      screen.getByText(/파일의 안전성은 별도로 검사하지 않습니다/),
    ).toBeInTheDocument();
  });
});