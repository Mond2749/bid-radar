import {
  Database,
  FileText,
  CalendarDays,
  Clock,
  ChartNoAxesCombined,
} from "lucide-react";

const statistics = [
  {
    title: "전체 공고",
    value: "—",
    description: "수집된 전체 입찰공고",
    icon: Database,
  },
  {
    title: "접수 중",
    value: "—",
    description: "현재 입찰 가능한 공고",
    icon: FileText,
  },
  {
    title: "오늘 등록",
    value: "—",
    description: "오늘 등록된 신규 공고",
    icon: CalendarDays,
  },
  {
    title: "마감 임박",
    value: "—",
    description: "7일 이내 마감 예정",
    icon: Clock,
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">

      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          입찰정보 대시보드
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          새로운 사업 기회를 발견하고 관리하세요.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">

        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-xl border border-slate-800 bg-slate-950 p-6"
            >

              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-400">
                  {item.title}
                </p>

                <Icon className="h-5 w-5 text-blue-400" />
              </div>

              <p className="mt-4 text-3xl font-bold">
                {item.value}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                {item.description}
              </p>

            </div>
          );
        })}

      </div>

      <section className="rounded-xl border border-slate-800 bg-slate-950 p-6">

        <h2 className="text-lg font-semibold">
          입찰공고 등록 추이
        </h2>

        <div className="flex h-64 flex-col items-center justify-center gap-4">

          <ChartNoAxesCombined className="h-12 w-12 text-slate-600" />

          <p className="text-sm text-slate-500">
            통계 API 연동 예정
          </p>

        </div>

      </section>

    </div>
  );
}