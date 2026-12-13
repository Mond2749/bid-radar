"use client";

import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import type { DailyStatistics } from "@/types/api";

interface Props {
  data: DailyStatistics[];
}

export function DailyTrendChart({ data }: Props) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950 p-6">
      <h2 className="text-lg font-semibold">
        최근 30일 입찰공고 등록 추이
      </h2>

      <p className="mt-1 text-xs text-slate-500">
        한국 시간 기준 일별 공고 등록 건수
      </p>

      <div className="mt-6 h-72 min-w-0">
        <ResponsiveContainer
          width="100%"
          height="100%"
        >
          <BarChart data={data}>
            <CartesianGrid
              stroke="#1e293b"
              strokeDasharray="3 3"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              stroke="#64748b"
              fontSize={12}
              tickFormatter={(value: string) =>
                value.slice(5)
              }
            />

            <YAxis
              stroke="#64748b"
              fontSize={12}
              allowDecimals={false}
            />

            <Tooltip
              cursor={{ fill: "#1e293b" }}
              contentStyle={{
                backgroundColor: "#020617",
                border: "1px solid #334155",
                borderRadius: "8px",
                color: "#f1f5f9",
              }}
              labelStyle={{
                color: "#94a3b8",
              }}
              itemStyle={{
                color: "#60a5fa",
              }}
            />

            <Bar
              dataKey="count"
              name="공고 건수"
              fill="#3b82f6"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}