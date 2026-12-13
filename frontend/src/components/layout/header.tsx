"use client";

import { usePathname } from "next/navigation";
import { CircleUserRound } from "lucide-react";

export function Header() {
  const pathname = usePathname();

  let title = "대시보드";

  if (pathname.startsWith("/bids")) {
    title = "입찰공고";
  }

  if (pathname.startsWith("/recommendations")) {
    title = "맞춤 추천";
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950 px-8">

      <div className="flex items-center gap-3 text-sm">
        <span className="text-slate-500">
          Workspace
        </span>

        <span className="text-slate-600">/</span>

        <span className="font-medium text-slate-200">
          {title}
        </span>
      </div>

      <div className="flex items-center gap-5">

        <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">
          개발 환경
        </span>

        <CircleUserRound className="h-6 w-6 text-slate-400" />

      </div>

    </header>
  );
}