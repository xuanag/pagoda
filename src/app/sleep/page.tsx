"use client";

import { useRef, useState } from "react";
import { AlarmClock, Sparkles } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { SLEEP } from "@/components/scene/scenes";
import { HudBar, HudButton, HudPanel } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { useLifeStore } from "@/store/useLifeStore";
import { playDing } from "@/lib/sound";

const DREAMS: Record<string, string> = {
  "Rụng răng": "Sắp phải đi nha sĩ thật. Hoặc sắp có người hỏi vay tiền.",
  "Bị rượt đuổi": "Deadline đang đuổi theo bạn ngoài đời.",
  "Rơi tự do": "Ngủ tư thế chưa chuẩn. Kê lại gối.",
  "Thi trượt": "Dù tốt nghiệp 10 năm, não vẫn chưa tốt nghiệp.",
  "Gặp người yêu cũ": "Não đang dọn rác bộ nhớ. Đừng nhắn tin.",
  "Bay lượn": "Bạn cần một kỳ nghỉ. Ghé trạm Đi Chữa Lành.",
};
const GOAL = 50;

function bedtimes(wake: string) {
  const [h, m] = wake.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return [];
  const w = h * 60 + m;
  return [6, 5, 4].map((c) => {
    const t = (((w - c * 90 - 15) % 1440) + 1440) % 1440;
    return { cycles: c, time: `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}` };
  });
}

export default function SleepPage() {
  const s = useLifeStore();
  const scene = useRef<SceneHandle>(null);
  const [wake, setWake] = useState("06:30");
  const [sheep, setSheep] = useState(0);
  const [panel, setPanel] = useState<"dream" | "cycle" | null>(null);
  const [dream, setDream] = useState<string | null>(null);

  function count() {
    const n = sheep + 1;
    setSheep(n);
    scene.current?.emit("🐑", { count: 1 });
    if (n % 10 === 0) { s.addStats({ energy: 3 }); playDing(); scene.current?.emit("💤", { count: 4 }); }
    if (n === GOAL) { s.log(`Đếm đủ ${GOAL} con cừu và ngủ thiếp đi`); scene.current?.say("Zzz… 💤"); setTimeout(() => finishStation("sleep"), 900); }
  }

  return (
    <StationShell id="sleep">
      <Scene ref={scene} config={SLEEP} label="Phòng ngủ tập thể ban đêm: người ảo ngủ trên các giường, trăng ngoài cửa sổ">
        <div className="pointer-events-none absolute right-2 top-11 z-10 sm:top-2 rounded-2xl border border-white/15 bg-black/65 px-3 py-2 text-center backdrop-blur">
          <div className="text-2xl">🐑</div>
          <div className="text-xl font-extrabold tabular-nums text-indigo-100">{sheep}/{GOAL}</div>
        </div>
        {panel === "dream" && (
          <HudPanel position="bottom" title="Giải mã giấc mơ" onClose={() => setPanel(null)}>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {Object.keys(DREAMS).map((d) => <HudButton key={d} active={dream === d} onClick={() => { setDream(d); scene.current?.emit("🔮", { count: 3 }); }} className="min-h-8 text-xs">{d}</HudButton>)}
            </div>
            {dream && <p className="text-sm text-stone-200">🔮 <b>{dream}:</b> {DREAMS[dream]}</p>}
          </HudPanel>
        )}
        {panel === "cycle" && (
          <HudPanel position="bottom" title="Chu kỳ ngủ 90 phút" onClose={() => setPanel(null)}>
            <label className="mb-2 block text-sm text-stone-300">Muốn dậy lúc <input type="time" value={wake} onChange={(e) => setWake(e.target.value)} className="ml-1 rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-stone-100" /></label>
            <div className="grid gap-1">
              {bedtimes(wake).map((b) => (
                <div key={b.cycles} className="flex items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-sm">
                  <span>Ngủ lúc</span><b className="font-mono text-lg text-indigo-200">{b.time}</b><span className="text-xs text-stone-400">{b.cycles} chu kỳ</span>
                </div>
              ))}
            </div>
          </HudPanel>
        )}
        <HudBar hint={`Đếm đủ ${GOAL} con cừu để ngủ thiếp đi · cứ 10 con +3 sinh lực`}>
          <HudButton tone="primary" onClick={count}>🐑 Đếm cừu</HudButton>
          <HudButton active={panel === "dream"} onClick={() => setPanel(panel === "dream" ? null : "dream")}><Sparkles className="h-4 w-4" /> Giải mộng</HudButton>
          <HudButton active={panel === "cycle"} onClick={() => setPanel(panel === "cycle" ? null : "cycle")}><AlarmClock className="h-4 w-4" /> Giờ ngủ</HudButton>
          <FastTrackButton compact label="Bảo hiểm ngủ" title="Mua Bảo Hiểm Chống Bóng Đè & Mơ Thấy Số Đẹp" perk="Hồi đầy 100% sinh lực (ảo)" memo="BAO HIEM BONG DE"
            onConfirm={() => { scene.current?.emit("🛡️", { count: 10 }); s.addStats({ energy: 100 }, "Bảo hiểm chống bóng đè: ngủ một mạch, sinh lực đầy"); finishStation("sleep"); }} />
        </HudBar>
      </Scene>
    </StationShell>
  );
}
