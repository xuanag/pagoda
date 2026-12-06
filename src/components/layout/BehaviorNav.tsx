"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, Home, Map } from "lucide-react";
import { STATIONS } from "@/lib/stations";
import { useLifeStore } from "@/store/useLifeStore";
import { useHasMounted, useNow } from "@/hooks/useHasMounted";
import { stationLock, isJailed } from "@/components/layout/StationShell";
import { cn } from "@/lib/utils";

/** Menu of the 14 stations. While the visitor is in prison every station except Đi Tù is locked. */
export function BehaviorNav() {
  const path = usePathname() || "/";
  const mounted = useHasMounted();
  const now = useNow(1000);
  const s = useLifeStore();
  const norm = (h: string) => h.replace(/\/+$/, "") || "/";
  const here = norm(path);

  const item = "flex flex-none items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold transition";
  const jailed = mounted && isJailed(s, now);
  const top = (href: string, label: string, Icon: typeof Home, on: string) =>
    jailed && here !== norm(href) ? (
      <span aria-disabled="true" title="Đang ở tù" className={cn(item, "cursor-not-allowed border-stone-900 text-stone-600")}><Lock className="h-4 w-4 text-rose-400" /> {label}</span>
    ) : (
      <Link href={href} className={cn(item, here === norm(href) ? on : "border-stone-800 text-stone-300 hover:border-stone-600")}><Icon className="h-4 w-4" /> {label}</Link>
    );
  return (
    <nav aria-label="14 trạm vòng đời" className="border-b border-stone-800 bg-stone-950/70">
      <div className="mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
        {top("/", "Trang chủ", Home, "border-amber-400 bg-amber-400/15 text-amber-200")}
        {top("/life-planner/", "Kế hoạch", Map, "border-violet-400 bg-violet-400/15 text-violet-200")}
        {STATIONS.map((st) => {
          const active = here === norm(st.href);
          const lock = mounted ? stationLock(st.id, s, now) : null;
          const done = mounted && s.completed.includes(st.id);
          const Icon = st.icon;
          const inner = (
            <>
              <span className="text-[10px] font-bold text-stone-500 tabular-nums">{String(st.no).padStart(2, "0")}</span>
              {lock ? <Lock className="h-4 w-4 text-rose-400" /> : <Icon className="h-4 w-4" />}
              {st.short}
              {done && <span className="text-emerald-400" aria-label="đã hoàn thành">✓</span>}
            </>
          );
          return lock && !active ? (
            <span key={st.id} aria-disabled="true" title={lock} className={cn(item, "cursor-not-allowed border-stone-900 text-stone-600")}>
              {inner}
            </span>
          ) : (
            <Link
              key={st.id}
              href={st.href}
              aria-current={active ? "page" : undefined}
              className={cn(item, active ? "border-amber-400 bg-amber-400/15 text-amber-200" : "border-stone-800 text-stone-300 hover:border-stone-600")}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
