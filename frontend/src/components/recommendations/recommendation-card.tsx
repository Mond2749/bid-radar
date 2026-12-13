import Link from "next/link";

import {
  Building2,
  Wallet,
  Clock,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

import type {
  RecommendedBid,
} from "@/types/recommendation";

import {
  formatCurrency,
  formatDateTime,
} from "@/lib/format";

import {
  ScoreBreakdown,
} from "@/components/recommendations/score-breakdown";

interface Props {
  item: RecommendedBid;
}

function getScoreColor(score: number): string {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-blue-400";
  if (score >= 40) return "text-amber-400";

  return "text-slate-400";
}

export function RecommendationCard({
  item,
}: Props) {
  const { bid, score } = item;

  const scoreColor = getScoreColor(score);

  return (
    <article className="space-y-6 rounded-xl border border-slate-800 bg-slate-950 p-6">

      <div className="flex items-start justify-between gap-5">
        <div className="min-w-0 flex-1">
          <p className={`text-xs font-semibold ${scoreColor}`}>
            {item.grade}
          </p>

          <Link
            href={`/bids/${bid.id}`}
            className="mt-2 block text-lg font-semibold leading-relaxed text-blue-400 hover:underline"
          >
            {bid.title}
          </Link>

          <p className="mt-2 text-xs text-slate-500">
            {bid.notice_no}-{bid.notice_order}
          </p>
        </div>

        <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border-4 border-slate-700 bg-slate-900">
          <span className={`text-2xl font-bold ${scoreColor}`}>
            {score}
          </span>

          <span className="text-xs text-slate-500">
            적합도
          </span>
        </div>
      </div>

      <div className="space-y-3 rounded-lg bg-slate-900 p-4 text-sm">
        <div className="flex items-center gap-3">
          <Building2 className="h-4 w-4 shrink-0 text-slate-500" />

          <span className="text-slate-400">
            {bid.issuing_org_name ?? "발주기관 미확인"}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Wallet className="h-4 w-4 shrink-0 text-slate-500" />

          <span className="font-medium text-slate-200">
            {formatCurrency(bid.budget)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Clock className="h-4 w-4 shrink-0 text-slate-500" />

          <span className="text-slate-400">
            마감: {formatDateTime(bid.bid_end_at)}
          </span>
        </div>
      </div>

      <ScoreBreakdown breakdown={item.breakdown} />

      <div className="space-y-4 border-t border-slate-800 pt-5">
        {item.matched_business_keywords.length > 0 && (
          <div>
            <p className="mb-2 text-xs text-slate-500">
              일치하는 사업 분야
            </p>

            <div className="flex flex-wrap gap-2">
              {item.matched_business_keywords.map((word) => (
                <span
                  key={word}
                  className="rounded-md bg-blue-500/15 px-2 py-1 text-xs text-blue-400"
                >
                  {word}
                </span>
              ))}
            </div>
          </div>
        )}

        {item.matched_technology_keywords.length > 0 && (
          <div>
            <p className="mb-2 text-xs text-slate-500">
              일치하는 보유 기술
            </p>

            <div className="flex flex-wrap gap-2">
              {item.matched_technology_keywords.map((word) => (
                <span
                  key={word}
                  className="rounded-md bg-teal-500/15 px-2 py-1 text-xs text-teal-400"
                >
                  {word}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold">
          추천 근거
        </h3>

        <ul className="space-y-2">
          {item.reasons.map((reason, index) => (
            <li
              key={`${index}-${reason}`}
              className="flex items-start gap-2 text-xs leading-relaxed text-slate-400"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />

              {reason}
            </li>
          ))}
        </ul>
      </div>

      <Link
        href={`/bids/${bid.id}`}
        className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-3 text-sm text-blue-400 hover:bg-slate-800"
      >
        공고 상세보기
        <ArrowRight className="h-4 w-4" />
      </Link>

    </article>
  );
}