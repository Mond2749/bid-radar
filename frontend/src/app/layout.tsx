import type { Metadata } from "next";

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

          <Sidebar />

          <div className="flex min-w-0 flex-1 flex-col">

            <Header />

            <main className="flex-1 bg-slate-900 p-8">
              {children}
            </main>

          </div>

        </div>

      </body>
    </html>
  );
}