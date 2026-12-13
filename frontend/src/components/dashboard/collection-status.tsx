import {
  Database,
  CheckCircle2,
  XCircle,
  History,
  HelpCircle,
} from "lucide-react";

import type {
  CollectionStatistics,
} from "@/types/api";

import { formatNumber } from "@/lib/format";

interface CollectionStatusProps {
  data: CollectionStatistics;
}

export function CollectionStatus({
  data,
}: CollectionStatusProps) {
  const items = [
    {
      title: "전체 수집 레코드",
      value: data.total_records,
      icon: Database,
      color: "text-blue-400",
    },
    {
      title: "최신 유효 공고",
      value: data.valid_notices,
      icon: CheckCircle2,
      color: "text-emerald-400",
    },
    {
      title: "최신 취소 공고",
      value: data.cancelled_notices,
      icon: XCircle,
      color: "text-red-400",
    },
    {
      title: "이전 차수 공고",
      value: data.superseded_notices,
      icon: History,
      color: "text-amber-400",
    },
    {
      title: "미확인 공고 유형",
      value: data.unknown_notices,
      icon: HelpCircle,
      color: "text-slate-400",
    },
  ];

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950 p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-100">
          데이터 수집 현황
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          수집된 공고의 상태 및 유효성 관리 현황
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-lg border border-slate-800 bg-slate-900 p-4"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {item.title}
                </span>

                <Icon
                  className={`h-4 w-4 ${item.color}`}
                />
              </div>

              <p className="text-2xl font-semibold text-slate-100">
                {formatNumber(item.value)}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}