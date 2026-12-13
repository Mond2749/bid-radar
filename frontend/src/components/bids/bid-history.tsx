import Link from "next/link";

import { buildBidDetailHref } from "@/lib/search";

import {
  History,
  FileText,
  FileX,
  ChevronRight,
} from "lucide-react";

import type { BidDetail } from "@/types/api";

import {
  formatCurrency,
  formatDateTime,
} from "@/lib/format";

interface Props {
  bid: BidDetail;
  returnTo?: string;
}

export function BidHistory({
  bid,
  returnTo = "/bids",
}: Props) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950 p-6">
      <div className="mb-6 flex items-center gap-3">
        <History className="h-5 w-5 text-blue-400" />

        <div>
          <h2 className="text-lg font-semibold">
            공고 변경 이력
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            수집된 공고 차수 {bid.history.length}건
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {bid.history.map((item) => {
          const isCurrent = item.id === bid.id;

          const isLatest =
            item.id === bid.latest_bid_id;

          const isCancelled =
            item.notice_type === "취소공고";

          const Icon = isCancelled
            ? FileX
            : FileText;

          return (
            <div
              key={item.id}
              className={`rounded-lg border p-4 ${
                isCurrent
                  ? "border-blue-500/50 bg-blue-950/20"
                  : "border-slate-800 bg-slate-900"
              }`}
            >
              <div className="flex items-start gap-3">
                <Icon
                  className={`mt-1 h-5 w-5 shrink-0 ${
                    isCancelled
                      ? "text-red-400"
                      : "text-slate-400"
                  }`}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">
                      {item.notice_order}차
                    </span>

                    <span
                      className={`rounded px-2 py-1 text-xs ${
                        isCancelled
                          ? "bg-red-950 text-red-300"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {item.notice_type ?? "미확인"}
                    </span>

                    {isLatest && (
                      <span className="rounded bg-blue-950 px-2 py-1 text-xs text-blue-300">
                        최신 공고
                      </span>
                    )}

                    {isCurrent && (
                      <span className="rounded bg-slate-700 px-2 py-1 text-xs text-white">
                        현재 조회
                      </span>
                    )}
                  </div>

                  <p className="mt-3 break-words text-sm text-slate-200">
                    {item.title}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
                    <span>
                      공고일:{" "}
                      {formatDateTime(item.announced_at)}
                    </span>

                    <span>
                      예산:{" "}
                      {formatCurrency(item.budget)}
                    </span>

                    <span>
                      마감:{" "}
                      {formatDateTime(item.bid_end_at)}
                    </span>
                  </div>
                </div>

                {!isCurrent && (
                  <Link
                    href={buildBidDetailHref(item.id, returnTo)}
                    aria-label={`${item.notice_order}차 공고 상세 보기`}
                    className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}