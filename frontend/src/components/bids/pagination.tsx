import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface Props {
  page: number;
  totalPages: number;
  loading: boolean;
  onChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  loading,
  onChange,
}: Props) {
  if (totalPages <= 1) {
    return null;
  }

  const start = Math.max(
    1,
    Math.min(page - 2, totalPages - 4),
  );

  const end = Math.min(totalPages, start + 4);

  const pages = Array.from(
    { length: end - start + 1 },
    (_, index) => start + index,
  );

  const buttonClass =
    "flex h-9 min-w-9 items-center justify-center rounded-lg border border-slate-700 px-2 text-sm hover:bg-slate-800 disabled:opacity-30";

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button
        className={buttonClass}
        disabled={loading || page === 1}
        onClick={() => onChange(1)}
      >
        처음
      </button>

      <button
        className={buttonClass}
        aria-label="이전 페이지"
        disabled={loading || page === 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {pages.map((number) => (
        <button
          key={number}
          disabled={loading}
          aria-current={
            number === page ? "page" : undefined
          }
          onClick={() => onChange(number)}
          className={`h-9 min-w-9 rounded-lg px-2 text-sm ${
            number === page
              ? "bg-blue-600 text-white"
              : "border border-slate-700 hover:bg-slate-800"
          }`}
        >
          {number}
        </button>
      ))}

      <button
        className={buttonClass}
        aria-label="다음 페이지"
        disabled={loading || page === totalPages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      <button
        className={buttonClass}
        disabled={loading || page === totalPages}
        onClick={() => onChange(totalPages)}
      >
        마지막
      </button>
    </div>
  );
}