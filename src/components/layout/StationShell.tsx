"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { CheckCircle2, Lock, ArrowRight, SkipForward } from "lucide-react";
import { STATIONS, stationById, type StationId } from "@/lib/stations";
import { useLifeStore, type LifeData } from "@/store/useLifeStore";
import { useUiStore } from "@/store/useUiStore";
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

/**
 * Where to go after `id`: the next unfinished station of the visitor's roadmap, or, without a roadmap
 * (or for a station outside it), the next unfinished station of the life order.
 * null when the roadmap is finished or every station is done.
 */
export function nextStation(id: StationId, s: Pick<LifeData, "roadmap" | "completed">): StationId | null {
  const left = (x: StationId) => !s.completed.includes(x) && x !== id;
  const r = s.roadmap.indexOf(id);
  if (r >= 0) return s.roadmap.slice(r + 1).find(left) ?? null;
  if (s.roadmap.length) { const n = s.roadmap.find(left); if (n) return n; }
  const order = STATIONS.map((x) => x.id), i = order.indexOf(id);
  return [...order.slice(i + 1), ...order.slice(0, i)].find(left) ?? null;
}

/**
 * The visitor reached the station's goal: record it (karma only the first time) and show the
 * "Hoàn thành" card, which moves on to the next station. Reaching the goal again on a station
 * finished earlier also moves on.
 */
export function finishStation(id: StationId) {
  const st = useLifeStore.getState();
  if (!st.completed.includes(id)) { st.complete(id); st.addStats({ karma: 5 }); }
  useUiStore.getState().setFinished(id);
  playDing(true);
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 }, zIndex: 9999 });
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

const ADVANCE_SECONDS = 4;

/** "Hoàn thành!" card that counts down and moves on to the next station. */
function CompletionOverlay({ id, onStay, first }: { id: StationId; onStay: () => void; first: boolean }) {
  const router = useRouter();
  const s = useLifeStore();
  const [left, setLeft] = useState(ADVANCE_SECONDS);
  const next = nextStation(id, s);
  const planDone = !next && s.roadmap.length > 0;

  useEffect(() => {
    if (!next) return;
    if (left <= 0) { router.push(stationById(next).href); return; }
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left, next, router]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[45] grid place-items-center bg-black/55 p-4 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-sm rounded-3xl border border-amber-400/40 bg-stone-950 p-6 text-center shadow-2xl">
        <div className="text-5xl">🎉</div>
        <div className="mt-2 text-xs font-bold uppercase tracking-widest text-amber-400">Hoàn thành trạm</div>
        <div className="text-2xl font-extrabold text-stone-50">{stationById(id).name}</div>
        {first && <div className="mt-1 text-sm text-emerald-300">+5 công đức</div>}
        {next ? (
          <>
            <p className="mt-4 text-stone-300">Tiếp theo: <b className="text-amber-200">{stationById(next).name}</b></p>
            <div className="mx-auto mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-800">
              <motion.div className="h-full bg-amber-400" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: ADVANCE_SECONDS, ease: "linear" }} />
            </div>
            <p className="mt-1 text-xs text-stone-500">Tự chuyển sau {Math.max(0, left)} giây</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={onStay}>Ở lại</Button>
              <Button onClick={() => router.push(stationById(next).href)}>Đi ngay <ArrowRight className="h-4 w-4" /></Button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-4 text-stone-300">{planDone ? "Bạn đã đi hết Bản Đồ Kế Hoạch Kiếp Này! 🎊" : "Bạn đã đi qua mọi trạm của kiếp này."}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={onStay}>Ở lại</Button>
              <Link href={id === "burial" ? "/" : "/burial/"}><Button className="w-full">{id === "burial" ? "Về trang chủ" : "Tới Suất Chôn"}</Button></Link>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

export function StationShell({ id, children }: { id: StationId; children: ReactNode }) {
  const st = stationById(id);
  const mounted = useHasMounted();
  const now = useNow(1000);
  const s = useLifeStore();
  const router = useRouter();
  const Icon = st.icon;
  const done = s.completed.includes(id);
  const finished = useUiStore((u) => u.finished);
  const setFinished = useUiStore((u) => u.setFinished);
  const [openedAt] = useState(() => Date.now());
  const [firstTime] = useState(() => !useLifeStore.getState().completed.includes(id));
  // only goals reached on this visit count (a stale value from another page is ignored)
  const celebrate = !!finished && finished.station === id && finished.at >= openedAt;

  useEffect(() => { document.title = `${st.name} · Vòng Đời 14 Trạm`; }, [st.name]);


  const lock = mounted ? stationLock(id, s, now) : null;
  const next = mounted ? nextStation(id, s) : null;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-3 sm:px-4 sm:py-4">
      <div className="mb-2 flex items-center gap-2.5">
        <div className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-amber-400/15 text-amber-300"><Icon className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold text-stone-50 sm:text-xl"><span className="mr-1.5 text-sm font-bold text-stone-500">{String(st.no).padStart(2, "0")}</span>{st.name}</h1>
          <p className="truncate text-xs text-stone-400 sm:text-sm">{st.tagline}</p>
        </div>
        {mounted && done && <Badge className="flex-none border-emerald-500/40 text-emerald-300"><CheckCircle2 className="h-3 w-3" /> Xong</Badge>}
        {mounted && next && !lock && (
          <Button size="sm" variant="ghost" className="flex-none" onClick={() => router.push(stationById(next).href)} title={`Bỏ qua, sang ${stationById(next).name}`}>
            <SkipForward className="h-4 w-4" /> <span className="hidden sm:inline">Trạm tiếp</span>
          </Button>
        )}
      </div>

      {!mounted ? (
        <Card className="h-[68dvh] animate-pulse sm:aspect-[8/5] sm:h-auto" />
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
        children
      )}

      <AnimatePresence>{celebrate && <CompletionOverlay key="done" id={id} first={firstTime} onStay={() => setFinished(null)} />}</AnimatePresence>
    </main>
  );
}
