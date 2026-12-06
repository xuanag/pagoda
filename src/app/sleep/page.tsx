"use client";

import { useState, useRef } from "react";
import { BedDouble } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { SLEEP } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { playDing } from "@/lib/sound";

const DREAMS: Record<string, string> = {
  "Rụng răng": "Sắp phải đi nha sĩ thật. Hoặc sắp có người hỏi vay tiền.",
  "Bị rượt đuổi": "Deadline đang đuổi theo bạn ngoài đời.",
  "Rơi tự do": "Ngủ tư thế chưa chuẩn. Kê lại gối.",
  "Thi trượt": "Dù đã tốt nghiệp 10 năm, não vẫn chưa tốt nghiệp.",
  "Gặp người yêu cũ": "Não đang dọn rác bộ nhớ. Đừng nhắn tin.",
  "Bay lượn": "Bạn đang cần một kỳ nghỉ. Ghé trạm Đi Chữa Lành.",
};

// sleep cycles of 90 minutes plus ~15 minutes to fall asleep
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
  const [wake, setWake] = useState("06:30");
  const [sheep, setSheep] = useState(0);
  const [dream, setDream] = useState<string | null>(null);
  const scene = useRef<SceneHandle>(null);

  function count() {
    const n = sheep + 1;
    setSheep(n);
    scene.current?.emit("🐑", { count: 1 });
    if (n % 10 === 0) { s.addStats({ energy: 3 }); playDing(); scene.current?.emit("💤", { count: 4 }); }
    if (n === 100) { s.log("Đếm đủ 100 con cừu và ngủ thiếp đi"); finishStation("sleep"); }
  }

  return (
    <StationShell id="sleep">
      <Scene ref={scene} config={SLEEP} label="Phòng ngủ tập thể ban đêm: người ảo ngủ trên các giường, trăng ngoài cửa sổ" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Chu kỳ ngủ 90 phút</CardTitle>
          <label className="mb-3 block text-sm text-stone-300">Muốn thức dậy lúc
            <input type="time" value={wake} onChange={(e) => setWake(e.target.value)} className="ml-2 rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-stone-100" />
          </label>
          <div className="grid gap-2">
            {bedtimes(wake).map((b) => (
              <div key={b.cycles} className="flex items-center justify-between rounded-xl bg-stone-800/60 px-3 py-2">
                <span className="text-stone-300">Đi ngủ lúc</span>
                <span className="font-mono text-xl font-bold text-indigo-200">{b.time}</span>
                <span className="text-xs text-stone-400">{b.cycles} chu kỳ · {(b.cycles * 1.5).toLocaleString("vi-VN")} giờ</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-stone-500">Đã cộng 15 phút để chìm vào giấc ngủ.</p>
        </Card>

        <Card className="text-center">
          <CardTitle className="text-left">Đếm cừu</CardTitle>
          <div className="my-3 text-6xl" aria-hidden>🐑</div>
          <div className="mb-3 text-3xl font-extrabold tabular-nums text-stone-100">{sheep}</div>
          <Button size="lg" onClick={count}><BedDouble className="h-5 w-5" /> Một con cừu nhảy qua rào</Button>
          <p className="mt-2 text-xs text-stone-500">Cứ 10 con +3 sinh lực. Đủ 100 con là ngủ thiếp đi (hoàn thành trạm).</p>
        </Card>

        <Card>
          <CardTitle>Giải mã giấc mơ</CardTitle>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {Object.keys(DREAMS).map((d) => (
              <Button key={d} size="sm" variant={dream === d ? "default" : "secondary"} onClick={() => setDream(d)}>{d}</Button>
            ))}
          </div>
          {dream && <p className="rounded-xl bg-stone-800/70 p-3 text-sm text-stone-200">🔮 <b>{dream}:</b> {DREAMS[dream]}</p>}
        </Card>

        <Card>
          <CardTitle>Bảo hiểm giấc ngủ</CardTitle>
          <p className="mb-3 text-sm text-stone-300">Không muốn đếm cừu? Mua bảo hiểm, ngủ một giấc là sinh lực đầy.</p>
          <FastTrackButton
            title="Mua Bảo Hiểm Chống Bóng Đè & Mơ Thấy Số Đẹp"
            perk="Hồi đầy 100% sinh lực (ảo)"
            memo="BAO HIEM BONG DE"
            onConfirm={() => { scene.current?.emit("🛡️", { count: 10 }); s.addStats({ energy: 100 }, "Bảo hiểm chống bóng đè: ngủ một mạch, sinh lực đầy"); finishStation("sleep"); }}
          />
          <p className="mt-3 text-xs text-stone-500">Chỉ là trò vui trong app: không có số đẹp nào được hứa hẹn.</p>
        </Card>
      </div>
    </StationShell>
  );
}
