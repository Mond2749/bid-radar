import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { BidSummary } from "@/types/api";

import { buildBidDetailHref } from "@/lib/search";

import {
  formatCompactCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/format";

interface Props {
  bids: BidSummary[];
  returnTo?: string;
}

export function BidTable({
  bids,
  returnTo = "/bids",
}: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
      <table className="w-full min-w-[950px] text-left text-sm">
        <thead className="border-b border-slate-800 bg-slate-900 text-xs text-slate-400">
          <tr>
            <th className="px-5 py-4">공고명</th>
            <th className="px-5 py-4">발주기관</th>
            <th className="px-5 py-4">사업 예산</th>
            <th className="px-5 py-4">등록일</th>
            <th className="px-5 py-4">마감일</th>
            <th className="px-5 py-4">상세</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-800">
          {bids.map((bid) => (
            <tr
              key={bid.id}
              className="transition-colors hover:bg-slate-900"
            >
              <td className="max-w-md px-5 py-5">
                <Link
                  href={buildBidDetailHref(bid.id, returnTo)}
                  className="font-medium text-blue-400 hover:underline"
                >
                  {bid.title}
                </Link>

                <p className="mt-2 text-xs text-slate-500">
                  {bid.notice_no}-{bid.notice_order}
                </p>

                {bid.category_name && (
                  <span className="mt-2 inline-block rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-400">
                    {bid.category_name}
                  </span>
                )}
              </td>

              <td className="px-5 py-5 text-slate-300">
                {bid.issuing_org_name ?? "미확인"}
              </td>

              <td className="whitespace-nowrap px-5 py-5 font-medium text-slate-200">
                {formatCompactCurrency(bid.budget)}
              </td>

              <td className="whitespace-nowrap px-5 py-5 text-slate-400">
                {formatDate(bid.announced_at)}
              </td>

              <td className="whitespace-nowrap px-5 py-5 text-slate-400">
                {formatDateTime(bid.bid_end_at)}
              </td>

              <td className="px-5 py-5">
                <Link
                  href={buildBidDetailHref(bid.id, returnTo)}
                  aria-label={`${bid.title} 상세 보기`}
                  className="inline-flex rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {bids.length === 0 && (
        <div className="py-20 text-center text-sm text-slate-500">
          검색 조건에 해당하는 공고가 없습니다.
        </div>
      )}
    </div>
  );
}