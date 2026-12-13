import { ExternalLink } from "lucide-react";

import type { BidDetail } from "@/types/api";

import {
  formatCurrency,
  formatDateTime,
} from "@/lib/format";

import { getSafeExternalUrl } from "@/lib/security";

interface Props {
  bid: BidDetail;
}

export function BidOverview({ bid }: Props) {
  const noticeUrl = getSafeExternalUrl(
    bid.notice_url,
  );

  return (
    <section className="space-y-6 rounded-xl border border-slate-800 bg-slate-950 p-6">

      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-400">
          나라장터
        </span>

        {bid.notice_type && (
          <span className="rounded-md bg-slate-800 px-3 py-1 text-xs text-slate-300">
            {bid.notice_type}
          </span>
        )}

        {bid.category_name && (
          <span className="rounded-md bg-slate-800 px-3 py-1 text-xs text-slate-300">
            {bid.category_name}
          </span>
        )}
      </div>

      <div>
        <h1 className="break-words text-2xl font-bold leading-relaxed">
          {bid.title}
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          공고번호: {bid.notice_no}-{bid.notice_order}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 border-t border-slate-800 pt-6 md:grid-cols-2 xl:grid-cols-4">

        <div>
          <p className="text-xs text-slate-500">
            사업 예산
          </p>

          <p className="mt-2 text-xl font-bold text-blue-400">
            {formatCurrency(bid.budget)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            입찰 마감
          </p>

          <p className="mt-2 font-semibold">
            {formatDateTime(bid.bid_end_at)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            발주기관
          </p>

          <p className="mt-2 font-semibold">
            {bid.issuing_org_name ?? "미확인"}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            계약 방식
          </p>

          <p className="mt-2 font-semibold">
            {bid.contract_method ?? "미확인"}
          </p>
        </div>

      </div>

      {noticeUrl ? (
        <a
          href={noticeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-500"
        >
          <ExternalLink className="h-4 w-4" />
          나라장터 원본 공고 보기
        </a>
      ) : (
        <p className="text-sm text-slate-500">
          확인된 나라장터 원본 링크가 없습니다.
        </p>
      )}

    </section>
  );
}