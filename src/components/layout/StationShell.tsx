"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { CheckCircle2, Lock, ArrowRight } from "lucide-react";
import { stationById, type StationId } from "@/lib/stations";
import { useLifeStore, type LifeData } from "@/store/useLifeStore";
import { useHasMounted, useNow } from "@/hooks/useHasMounted";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { playDing } from "@/lib/sound";

/** Why a station is closed right now, or null when it is open. */
export function stationLock(id: StationId, s: Pick<LifeData, "jailUntil" | "perks" | "completed">, now: number): string | null {
  if (s.jailUntil && s.jailUntil > now && id !== "prison") return "Đang ở tù: mọi trạm khác bị khóa song sắt";
  if (id === "healing" && !s.perks.includes("healing") && !s.completed.includes("work"))
    return "Mở khóa sau khi hoàn thành Đi Làm (hoặc mua Gói Nghỉ Hưu Non)";
  return null;
}

export function isJailed(s: Pick<LifeData, "jailUntil">, now: number) {
  return !!s.jailUntil && s.jailUntil > now;
}

/** Marks a station complete with a small celebration; safe to call more than once. */
export function finishStation(id: StationId) {
  const st = useLifeStore.getState();
  if (st.completed.includes(id)) return;
  st.complete(id);
  st.addStats({ karma: 5 });
  playDing();
  confetti({ particleCount: 60, spread: 60, origin: { y: 0.8 }, zIndex: 9999 });
}

function Bars() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 flex justify-around">
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="h-full w-2.5 rounded-full bg-gradient-to-b from-stone-400 via-stone-600 to-stone-400 shadow-[2px_0_6px_rgba(0,0,0,.6)]" />
      ))}
    </div>
  );
}

export function StationShell({ id, children }: { id: StationId; children: ReactNode }) {
  const st = stationById(id);
  const mounted = useHasMounted();
  const now = useNow(1000);
  const s = useLifeStore();
  const Icon = st.icon;

  useEffect(() => { document.title = `${st.name} · Vòng Đời 14 Trạm`; }, [st.name]);

  const lock = mounted ? stationLock(id, s, now) : null;
  const done = s.completed.includes(id);
  const idx = s.roadmap.indexOf(id);
  const next = idx >= 0 ? s.roadmap.slice(idx + 1).find((x) => !s.completed.includes(x)) : undefined;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-400/15 text-amber-300"><Icon className="h-6 w-6" /></div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-widest text-stone-500">Trạm {String(st.no).padStart(2, "0")}</div>
          <h1 className="text-2xl font-extrabold text-stone-50">{st.name}</h1>
          <p className="text-sm text-stone-400">{st.tagline}</p>
        </div>
        {mounted && (
          <div className="flex flex-wrap gap-1.5">
            {idx >= 0 && <Badge className="border-violet-500/40 text-violet-200">Trong kế hoạch</Badge>}
            {done && <Badge className="border-emerald-500/40 text-emerald-300"><CheckCircle2 className="h-3 w-3" /> Đã hoàn thành</Badge>}
          </div>
        )}
      </div>

      {!mounted ? (
        <Card className="h-64 animate-pulse" />
      ) : lock ? (
        <Card className="relative overflow-hidden py-16 text-center">
          {isJailed(s, now) && <Bars />}
          <div className="relative mx-auto max-w-sm rounded-2xl bg-stone-950/90 p-5">
            <Lock className="mx-auto mb-2 h-8 w-8 text-rose-400" />
            <p className="mb-4 font-semibold text-stone-100">{lock}</p>
            {isJailed(s, now) ? (
              <Link href="/prison/"><Button variant="danger">Về phòng giam</Button></Link>
            ) : (
              <Link href="/work/"><Button variant="outline">Tới trạm Đi Làm</Button></Link>
            )}
          </div>
        </Card>
      ) : (
        <>
          {children}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-stone-800 pt-4">
            {done ? (
              <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-300"><CheckCircle2 className="h-4 w-4" /> Bạn đã hoàn thành trạm này</span>
            ) : (
              <Button variant="secondary" onClick={() => finishStation(id)}><CheckCircle2 className="h-4 w-4" /> Đánh dấu hoàn thành trạm (+5 công đức)</Button>
            )}
            <div className="flex-1" />
            {next ? (
              <Link href={stationById(next).href}><Button variant="outline">Trạm kế tiếp trong kế hoạch: {stationById(next).name} <ArrowRight className="h-4 w-4" /></Button></Link>
            ) : (
              <Link href="/"><Button variant="ghost">Về trang chủ</Button></Link>
            )}
          </div>
        </>
      )}
    </main>
  );
}
