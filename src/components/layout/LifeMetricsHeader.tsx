"use client";

import Link from "next/link";
import { Flower2, Zap, Droplets, Wallet, Map } from "lucide-react";
import { useLifeStore, planProgress } from "@/store/useLifeStore";
import { useHasMounted } from "@/hooks/useHasMounted";
import { Progress } from "@/components/ui/card";
import { compactVND, cn } from "@/lib/utils";

function Metric({ icon: Icon, label, value, className }: { icon: typeof Zap; label: string; value: string; className?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-1 rounded-xl bg-stone-900/80 px-2 py-1.5 sm:gap-1.5 sm:px-2.5" title={label}>
      <Icon className={cn("h-4 w-4 flex-none", className)} aria-hidden />
      <span className="sr-only">{label}:</span>
      <span className="truncate text-[13px] font-bold tabular-nums sm:text-sm">{value}</span>
    </div>
  );
}

/** Real-time stats: Công đức, Sinh lực, Độ mặn, Tài sản ảo, % Kế hoạch cuộc đời. */
export function LifeMetricsHeader() {
  const mounted = useHasMounted();
  const s = useLifeStore();
  const pct = Math.round(planProgress(s) * 100);
  const v = (x: string) => (mounted ? x : "…");

  return (
    <header className="sticky top-0 z-40 border-b border-stone-800 bg-stone-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2">
        <Link href="/" className="mr-1 flex items-center gap-2 font-extrabold text-amber-300">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-400 text-stone-950">∞</span>
          <span className="hidden sm:inline">Vòng Đời 14 Trạm</span>
        </Link>
        {/* phones: the four stats get their own full-width row under the logo and the plan bar */}
        <div className="order-last grid basis-full grid-cols-4 gap-1.5 sm:order-none sm:flex sm:flex-none sm:basis-auto sm:gap-2">
          <Metric icon={Flower2} label="Công đức" value={v(s.karma.toLocaleString("vi-VN"))} className="text-amber-300" />
          <Metric icon={Zap} label="Sinh lực" value={v(`${Math.round(s.energy)}%`)} className="text-emerald-400" />
          <Metric icon={Droplets} label="Độ mặn" value={v(`${Math.round(s.salt)}`)} className="text-sky-300" />
          <Metric icon={Wallet} label="Tài sản ảo" value={v(compactVND(s.money))} className="text-yellow-300" />
        </div>
        <Link href="/life-planner/" className="flex min-w-[150px] flex-1 items-center gap-2 rounded-xl bg-stone-900/80 px-2.5 py-1.5 sm:max-w-[240px]" title="% Hoàn thành Kế hoạch Cuộc đời">
          <Map className="h-4 w-4 flex-none text-violet-300" aria-hidden />
          <div className="min-w-0 flex-1">
            <div className="flex justify-between text-[11px] text-stone-400">
              <span>Kế hoạch cuộc đời</span>
              <span className="font-bold text-stone-100 tabular-nums">{mounted ? (s.roadmap.length ? `${pct}%` : "Chưa lập") : "…"}</span>
            </div>
            <Progress value={mounted ? pct : 0} className="h-1.5" barClassName="bg-violet-400" />
          </div>
        </Link>
      </div>
    </header>
  );
}
