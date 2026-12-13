import {
  FileText,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";

import type { BidAttachment } from "@/types/api";

import { getSafeExternalUrl } from "@/lib/security";

interface Props {
  attachments: BidAttachment[];
}

export function BidAttachments({
  attachments,
}: Props) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950 p-6">

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          첨부파일
        </h2>

        <span className="text-sm text-slate-500">
          {attachments.length}개
        </span>
      </div>

      {attachments.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">
          등록된 첨부파일이 없습니다.
        </p>
      ) : (
        <div className="mt-5 space-y-3">

          {attachments.map((file) => {
            const safeUrl = getSafeExternalUrl(
              file.file_url,
            );

            return (
              <div
                key={file.file_sequence}
                className="flex items-center gap-4 rounded-lg border border-slate-800 bg-slate-900 p-4"
              >
                <FileText className="h-6 w-6 shrink-0 text-blue-400" />

                <div className="min-w-0 flex-1">
                  <p className="break-all text-sm font-medium">
                    {file.file_name ??
                      `첨부파일 ${file.file_sequence}`}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    나라장터 첨부파일
                  </p>
                </div>

                {safeUrl ? (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="첨부파일 열기"
                    className="rounded-lg p-2 text-blue-400 hover:bg-slate-800"
                  >
                    <ExternalLink className="h-5 w-5" />
                  </a>
                ) : (
                  <div
                    title="허용되지 않은 외부 링크"
                    className="p-2 text-amber-400"
                  >
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                )}

              </div>
            );
          })}

        </div>
      )}

      <p className="mt-5 text-xs text-slate-500">
        첨부파일은 나라장터에서 직접 제공됩니다.
        파일의 안전성은 별도로 검사하지 않습니다.
      </p>

    </section>
  );
}