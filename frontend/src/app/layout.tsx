import type { Metadata } from "next";
import { Suspense } from "react";

import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";

import "./globals.css";

export const metadata: Metadata = {
  title: "Bid Radar",
  description: "입찰정보 검색 및 맞춤형 사업 기회 추천 플랫폼",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="dark">
      <body className="bg-slate-950 text-slate-100 antialiased">

        <div className="flex min-h-screen">

          <Suspense
            fallback={
              <aside className="min-h-screen w-60 shrink-0 animate-pulse border-r border-slate-800 bg-slate-950" />
            }
          >
            <Sidebar />
          </Suspense>

          <div className="flex min-w-0 flex-1 flex-col">

            <Suspense
              fallback={
                <header className="h-16 shrink-0 animate-pulse border-b border-slate-800 bg-slate-950" />
              }
            >
              <Header />
            </Suspense>

            <main className="flex-1 bg-slate-900 p-8">

              <Suspense
                fallback={
                  <div className="flex h-64 items-center justify-center text-sm text-slate-400">
                    페이지를 불러오고 있습니다.
                  </div>
                }
              >
                {children}
              </Suspense>

            </main>

          </div>

        </div>

      </body>
    </html>
  );
}