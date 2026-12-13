"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Radar,
  LayoutDashboard,
  Search,
  Sparkles,
  Bookmark,
  BriefcaseBusiness,
  Files,
  Settings,
} from "lucide-react";

const navigation = [
  {
    name: "대시보드",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    name: "입찰공고",
    href: "/bids",
    icon: Search,
  },
  {
    name: "맞춤 추천",
    href: "/recommendations",
    icon: Sparkles,
  },
];

const upcoming = [
  { name: "관심 공고", icon: Bookmark },
  { name: "영업 관리", icon: BriefcaseBusiness },
  { name: "문서 관리", icon: Files },
  { name: "설정", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex min-h-screen w-60 shrink-0 flex-col border-r border-slate-800 bg-slate-950">

      <Link
        href="/"
        className="flex h-20 items-center gap-3 px-6"
      >
        <Radar className="h-8 w-8 text-blue-400" />

        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Bid Radar
          </h1>

          <p className="text-xs text-slate-500">
            Business Intelligence
          </p>
        </div>
      </Link>

      <nav className="flex-1 space-y-8 px-3 py-6">

        <div>
          <p className="mb-3 px-3 text-xs font-semibold tracking-wider text-slate-500">
            WORKSPACE
          </p>

          <div className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;

              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(item.href + "/");

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${
                    active
                      ? "bg-blue-500/15 font-medium text-blue-400"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-3 px-3 text-xs font-semibold tracking-wider text-slate-500">
            COMING SOON
          </p>

          <div className="space-y-1">
            {upcoming.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.name}
                  className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-600"
                >
                  <Icon className="h-5 w-5" />

                  <span>{item.name}</span>
                </div>
              );
            })}
          </div>
        </div>

      </nav>

      <div className="border-t border-slate-800 p-5">
        <p className="text-sm font-medium text-slate-300">
          Bid Radar
        </p>

        <p className="mt-1 text-xs text-slate-500">
          v0.3.0-dev
        </p>
      </div>

    </aside>
  );
}