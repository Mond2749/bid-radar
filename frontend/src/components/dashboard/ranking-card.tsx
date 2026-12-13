import { formatNumber } from "@/lib/format";

interface RankingItem {
  id: number;
  name: string;
  count: number;
}

interface Props {
  title: string;
  items: RankingItem[];
}

export function RankingCard({
  title,
  items,
}: Props) {
  const maxCount = Math.max(
    1,
    ...items.map((item) => item.count),
  );

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950 p-6">
      <h2 className="text-lg font-semibold">
        {title}
      </h2>

      <div className="mt-6 space-y-5">
        {items.length === 0 && (
          <p className="text-sm text-slate-500">
            집계된 데이터가 없습니다.
          </p>
        )}

        {items.map((item, index) => (
          <div key={item.id}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-5 shrink-0 text-sm text-slate-500">
                  {index + 1}
                </span>

                <span
                  className="truncate text-sm"
                  title={item.name}
                >
                  {item.name}
                </span>
              </div>

              <span className="shrink-0 text-sm font-medium">
                {formatNumber(item.count)}건
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-500"
                style={{
                  width: `${
                    (item.count / maxCount) * 100
                  }%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}