import type {
  ScoreBreakdown as ScoreBreakdownType,
} from "@/types/recommendation";

interface Props {
  breakdown: ScoreBreakdownType;
}

export function ScoreBreakdown({
  breakdown,
}: Props) {
  const items = [
    {
      label: "사업 분야",
      score: breakdown.business_score,
      max: 40,
      color: "bg-blue-500",
    },
    {
      label: "기술 역량",
      score: breakdown.technology_score,
      max: 30,
      color: "bg-teal-500",
    },
    {
      label: "예산 적합성",
      score: breakdown.budget_score,
      max: 20,
      color: "bg-violet-500",
    },
    {
      label: "준비 기간",
      score: breakdown.deadline_score,
      max: 10,
      color: "bg-amber-500",
    },
  ];

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div key={item.label}>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-slate-400">
              {item.label}
            </span>

            <span className="font-medium text-slate-200">
              {item.score} / {item.max}
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full ${item.color}`}
              style={{
                width: `${Math.min(
                  100,
                  Math.max(
                    0,
                    (item.score / item.max) * 100,
                  ),
                )}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}