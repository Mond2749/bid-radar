import {
  CalendarDays,
  Clock,
  FileText,
  Gavel,
} from "lucide-react";

import type { BidDetail } from "@/types/api";

import { formatDateTime } from "@/lib/format";

interface Props {
  bid: BidDetail;
}

export function BidTimeline({ bid }: Props) {
  const events = [
    {
      title: "공고 등록",
      date: bid.announced_at,
      icon: FileText,
    },
    {
      title: "입찰 시작",
      date: bid.bid_start_at,
      icon: CalendarDays,
    },
    {
      title: "입찰 마감",
      date: bid.bid_end_at,
      icon: Clock,
    },
    {
      title: "개찰 예정",
      date: bid.opening_at,
      icon: Gavel,
    },
  ];

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950 p-6">

      <h2 className="text-lg font-semibold">
        입찰 일정
      </h2>

      <p className="mt-1 text-xs text-slate-500">
        한국 표준시(KST) 기준
      </p>

      <div className="mt-6 space-y-6">

        {events.map((event, index) => {
          const Icon = event.icon;

          return (
            <div
              key={event.title}
              className="relative flex items-start gap-4"
            >
              {index < events.length - 1 && (
                <div className="absolute left-5 top-10 h-10 w-px bg-slate-800" />
              )}

              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-900">
                <Icon className="h-5 w-5 text-blue-400" />
              </div>

              <div className="pt-1">
                <p className="text-sm font-medium">
                  {event.title}
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  {formatDateTime(event.date)}
                </p>
              </div>

            </div>
          );
        })}

      </div>

    </section>
  );
}