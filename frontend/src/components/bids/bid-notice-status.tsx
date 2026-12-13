import Link from "next/link";
import { buildBidDetailHref } from "@/lib/search";

import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
} from "lucide-react";

import type { BidDetail } from "@/types/api";

interface Props {
  bid: BidDetail;
  returnTo?: string;
}


export function BidNoticeStatus({
  bid,
  returnTo = "/bids",
}: Props) {
  const status = bid.is_cancelled
    ? {
        title: "취소된 입찰공고입니다.",
        description:
          "최신 차수가 취소공고이므로 검색 및 추천 대상에서 제외됩니다.",
        icon: XCircle,
        style:
          "border-red-900 bg-red-950/30 text-red-300",
      }
    : !bid.is_latest
      ? {
          title: "이전 차수의 입찰공고입니다.",
          description:
            "변경된 내용이 있을 수 있으므로 최신 공고를 확인하세요.",
          icon: AlertTriangle,
          style:
            "border-amber-900 bg-amber-950/30 text-amber-300",
        }
      : !bid.is_valid
        ? {
            title: "공고 유형을 확인할 수 없습니다.",
            description:
              "일반 검색 및 추천 대상에서 제외된 공고입니다.",
            icon: AlertTriangle,
            style:
              "border-amber-900 bg-amber-950/30 text-amber-300",
          }
        : {
            title: "최신 유효 공고입니다.",
            description:
              "현재 수집된 데이터 기준 최신 공고입니다. 입찰 기간은 별도로 확인하세요.",
            icon: CheckCircle2,
            style:
              "border-emerald-900 bg-emerald-950/30 text-emerald-300",
          };

  const Icon = status.icon;

  return (
    <section
      className={`rounded-xl border p-5 ${status.style}`}
    >
      <div className="flex items-start gap-3">
        <Icon className="mt-1 h-5 w-5 shrink-0" />

        <div className="flex-1">
          <h2 className="font-semibold">
            {status.title}
          </h2>

          <p className="mt-1 text-sm opacity-80">
            {status.description}
          </p>

          <p className="mt-3 text-xs opacity-70">
            최신 차수: {bid.latest_notice_order}
            {" · "}
            {bid.latest_notice_type ?? "미확인"}
          </p>

          {!bid.is_latest && (
            <Link
              href={buildBidDetailHref(
                bid.latest_bid_id,
                returnTo
              )}
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium hover:underline"
            >
              최신 공고 확인
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}