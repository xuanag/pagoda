"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronUp, ChevronDown, Plus, Trash2, Check, Sparkles } from "lucide-react";
import { STATIONS, PRESETS, stationById, type StationId } from "@/lib/stations";
import { useLifeStore, planProgress } from "@/store/useLifeStore";
import { useUiStore } from "@/store/useUiStore";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Progress } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Pick and order the stations of "My Life Roadmap", or start from a preset. */
export function LifeRoadmapBuilder({ compact = false }: { compact?: boolean }) {
  const saved = useLifeStore((s) => s.roadmap);
  const completed = useLifeStore((s) => s.completed);
  const setRoadmap = useLifeStore((s) => s.setRoadmap);
  const showToast = useUiStore((s) => s.showToast);
  const [draft, setDraft] = useState<StationId[]>(saved);
  const dirty = draft.join() !== saved.join();
  const pct = Math.round(planProgress({ roadmap: saved, completed }) * 100);

  const move = (i: number, d: -1 | 1) => setDraft((r) => { const n = [...r]; const j = i + d; if (j < 0 || j >= n.length) return r; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const save = () => { setRoadmap(draft); showToast(`Đã lưu Bản Đồ Kế Hoạch Kiếp Này: ${draft.length} trạm`); };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <Card>
        <CardTitle>Gói kịch bản có sẵn</CardTitle>
        <div className="grid gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setDraft(p.route)}
              className={cn("rounded-xl border p-3 text-left transition hover:border-amber-400", draft.join() === p.route.join() ? "border-amber-400 bg-amber-400/10" : "border-stone-800 bg-stone-900")}
            >
              <div className="flex items-center gap-1.5 font-bold text-amber-100"><Sparkles className="h-4 w-4 text-amber-300" /> {p.name}</div>
              <div className="text-sm text-stone-400">{p.desc}</div>
            </button>
          ))}
        </div>
        {!compact && (
          <>
            <CardTitle className="mt-4">Hoặc tự chọn từng trạm</CardTitle>
            <div className="flex flex-wrap gap-1.5">
              {STATIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setDraft((r) => [...r, st.id])}
                  className="flex items-center gap-1 rounded-full border border-stone-700 px-2.5 py-1 text-sm text-stone-200 hover:border-amber-400"
                >
                  <Plus className="h-3.5 w-3.5" /> {st.name}
                </button>
              ))}
            </div>
          </>
        )}
      </Card>

      <Card>
        <div className="mb-2 flex items-center justify-between gap-2">
          <CardTitle className="mb-0">Bản Đồ Kế Hoạch Kiếp Này</CardTitle>
          <span className="text-sm font-bold text-violet-200">{saved.length ? `${pct}% hoàn thành` : "Chưa lưu"}</span>
        </div>
        {saved.length > 0 && <Progress value={pct} className="mb-3" barClassName="bg-violet-400" />}
        {draft.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-700 p-6 text-center text-sm text-stone-400">Chọn một gói kịch bản hoặc thêm từng trạm để lập lộ trình.</p>
        ) : (
          <ol className="grid gap-1.5">
            {draft.map((id, i) => {
              const st = stationById(id), Icon = st.icon, done = completed.includes(id);
              return (
                <li key={`${id}-${i}`} className="flex items-center gap-2 rounded-xl bg-stone-800/60 px-2 py-1.5">
                  <span className="w-5 text-center text-xs font-bold text-stone-500 tabular-nums">{i + 1}</span>
                  <Icon className={cn("h-4 w-4", done ? "text-emerald-400" : "text-amber-300")} />
                  <Link href={st.href} className="flex-1 truncate text-sm font-semibold text-stone-100 hover:underline">{st.name}</Link>
                  {done && <Check className="h-4 w-4 text-emerald-400" aria-label="đã hoàn thành" />}
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Lên" onClick={() => move(i, -1)} disabled={i === 0}><ChevronUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Xuống" onClick={() => move(i, 1)} disabled={i === draft.length - 1}><ChevronDown className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Bỏ" onClick={() => setDraft((r) => r.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                </li>
              );
            })}
          </ol>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={save} disabled={!dirty || draft.length === 0}>Lưu kế hoạch</Button>
          {dirty && <Button variant="ghost" onClick={() => setDraft(saved)}>Hủy thay đổi</Button>}
          {compact && <Link href="/life-planner/"><Button variant="outline">Tự chọn chi tiết</Button></Link>}
        </div>
      </Card>
    </div>
  );
}
