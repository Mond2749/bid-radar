import type { BidDetail } from "@/types/api";

import {
  formatCurrency,
  formatDateTime,
} from "@/lib/format";

interface Props {
  bid: BidDetail;
}

export function BidInformation({ bid }: Props) {
  const items = [
    {
      label: "공고번호",
      value: bid.notice_no,
    },
    {
      label: "공고 차수",
      value: bid.notice_order,
    },
    {
      label: "공고 유형",
      value: bid.notice_type,
    },
    {
      label: "사업 분류",
      value: bid.category_name,
    },
    {
      label: "발주기관",
      value: bid.issuing_org_name,
    },
    {
      label: "수요기관",
      value: bid.demand_org_name,
    },
    {
      label: "계약 방식",
      value: bid.contract_method,
    },
    {
      label: "입찰 방식",
      value: bid.bid_method,
    },
    {
      label: "용역 구분",
      value: bid.service_type,
    },
    {
      label: "사업 예산",
      value: formatCurrency(bid.budget),
    },
    {
      label: "추정 가격",
      value: formatCurrency(
        bid.estimated_price,
      ),
    },
    {
      label: "원본 수정 시각",
      value: formatDateTime(
        bid.source_updated_at,
      ),
    },
    {
      label: "최초 DB 등록",
      value: formatDateTime(bid.created_at),
    },
    {
      label: "최근 DB 갱신",
      value: formatDateTime(bid.updated_at),
    },
  ];

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950 p-6">

      <h2 className="text-lg font-semibold">
        공고 상세정보
      </h2>

      <dl className="mt-6 grid grid-cols-1 gap-x-8 md:grid-cols-2">

        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-start justify-between gap-4 border-b border-slate-800 py-4"
          >
            <dt className="shrink-0 text-sm text-slate-500">
              {item.label}
            </dt>

            <dd className="break-all text-right text-sm text-slate-200">
              {item.value || "미확인"}
            </dd>
          </div>
        ))}

      </dl>

    </section>
  );
}