"use client";

import Link from "next/link";

import {
  useParams,
  useSearchParams,
} from "next/navigation";

import { getSafeReturnPath } from "@/lib/search";
import { useEffect, useState } from "react";

import {
  ArrowLeft,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import {
  ApiError,
  getBidDetail,
} from "@/lib/api";

import type { BidDetail } from "@/types/api";

import { BidOverview } from "@/components/bids/bid-overview";
import { BidInformation } from "@/components/bids/bid-information";
import { BidTimeline } from "@/components/bids/bid-timeline";
import { BidAttachments } from "@/components/bids/bid-attachments";
import { BidNoticeStatus } from "@/components/bids/bid-notice-status";
import { BidHistory } from "@/components/bids/bid-history";

interface DetailState {
  id: string;
  bid: BidDetail | null;
  error: string | null;
}

export default function BidDetailPage() {
  const params = useParams<{ id: string }>();

  const searchParams = useSearchParams();

    const returnTo = getSafeReturnPath(
  searchParams.get("returnTo"),
    );

  const id = params.id;

  const [state, setState] =
    useState<DetailState | null>(null);

  const numericId = Number(id);

  const validId =
    /^[1-9]\d*$/.test(id) &&
    Number.isSafeInteger(numericId);

  useEffect(() => {
    if (!validId) {
      return;
    }

    let cancelled = false;

    async function loadDetail() {
      try {
        const result = await getBidDetail(
          numericId,
        );

        if (!cancelled) {
          setState({
            id,
            bid: result,
            error: null,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            id,
            bid: null,
            error:
              error instanceof ApiError &&
              error.status === 404
                ? "존재하지 않는 입찰공고입니다."
                : "공고 정보를 불러오지 못했습니다.",
          });
        }
      }
    }

    void loadDetail();

    return () => {
      cancelled = true;
    };
  }, [id, numericId, validId]);

  const currentState =
    state?.id === id ? state : null;

  const loading =
    validId && currentState === null;

  const bid = currentState?.bid;

  const error = !validId
    ? "잘못된 공고 ID입니다."
    : currentState?.error;

  return (
    <div className="space-y-6">

      <Link
        href={returnTo}
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        입찰공고 목록
      </Link>

      {loading && (
        <div className="flex h-64 items-center justify-center gap-3 text-slate-400">
          <LoaderCircle className="h-5 w-5 animate-spin" />
          공고 정보를 불러오고 있습니다.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-red-900 bg-red-950/30 p-5 text-red-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />

          <p className="text-sm">
            {error}
          </p>
        </div>
      )}

      {bid && (
        <>
          <BidNoticeStatus
            bid={bid}
            returnTo={returnTo}
          />

          <BidOverview bid={bid} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

            <div className="xl:col-span-2">
              <BidInformation bid={bid} />
            </div>

            <BidTimeline bid={bid} />

          </div>

          <BidHistory
            bid={bid}
            returnTo={returnTo}
          />

          <BidAttachments
            attachments={bid.attachments}
          />
        </>
      )}

    </div>
  );
}