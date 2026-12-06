"use client";

import { useState, useRef } from "react";
import { Lock, Unlock, PenLine, Hammer } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { PRISON } from "@/components/scene/scenes";
import { StationShell, finishStation, isJailed } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle, Progress } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { useNow } from "@/hooks/useHasMounted";
import { playBell, playBuzz } from "@/lib/sound";

const CRIMES = [
  { label: "Vượt đèn đỏ ảo", minutes: 1 },
  { label: "Trốn thuế tiền ảo", minutes: 2 },
  { label: "Lùa gà mã ẢO", minutes: 3 },
];

export default function PrisonPage() {
  const s = useLifeStore();
  const now = useNow(500);
  const jailed = isJailed(s, now);
  const [marks, setMarks] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const left = s.jailUntil ? Math.max(0, s.jailUntil - now) : 0;
  const served = !!s.jailUntil && !jailed;
  const scene = useRef<SceneHandle>(null);

  function enter(c: (typeof CRIMES)[number]) {
    playBuzz();
    scene.current?.emit("🚨", { count: 8 });
    setMarks(0); setTotal(c.minutes * 60_000);
    s.jail(c.minutes * 60_000, c.label);
  }
  function walkOut(reason: string) {
    playBell(true);
    scene.current?.emit("🕊️", { count: 10 });
    scene.current?.say("Tự do rồi!");
    s.release(reason);
    setTotal(null);
    finishStation("prison");
  }

  const mm = String(Math.floor(left / 60000)).padStart(2, "0"), ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");

  return (
    <StationShell id="prison">
      <Scene ref={scene} config={PRISON} vars={{ jailed }} label="Trại giam: các phòng giam có song sắt, phạm nhân ảo mặc áo sọc, quản giáo đi tuần" />
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card className="relative overflow-hidden">
          {jailed && (
            <div aria-hidden className="pointer-events-none absolute inset-0 flex justify-around opacity-60">
              {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-full w-2 rounded-full bg-gradient-to-b from-stone-400 via-stone-600 to-stone-400" />)}
            </div>
          )}
          <div className="relative">
            <CardTitle className="flex items-center gap-2">{jailed ? <Lock className="h-4 w-4 text-rose-400" /> : <Unlock className="h-4 w-4" />} Phòng giam số 14</CardTitle>
            {jailed ? (
              <>
                <p className="mb-2 text-sm text-stone-300">Đang thụ án. Mọi trạm khác bị khóa song sắt cho tới khi mãn hạn.</p>
                <div className="mb-2 text-center font-mono text-5xl font-extrabold text-rose-300 tabular-nums">{mm}:{ss}</div>
                {total && <Progress value={100 - (left / total) * 100} className="mb-4" barClassName="bg-rose-500" />}
                <div className="mb-3 rounded-xl bg-stone-950/80 p-3">
                  <div className="mb-1 text-xs text-stone-500">Vạch đếm ngày trên tường</div>
                  <div className="min-h-6 break-all font-mono text-lg tracking-widest text-stone-300">{"|".repeat(marks) || "…"}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => { setMarks((m) => Math.min(m + 1, 99)); scene.current?.emit("✏️", { count: 2 }); }}><PenLine className="h-4 w-4" /> Vạch thêm một ngày</Button>
                  <Button variant="secondary" onClick={() => { s.addStats({ energy: -3, karma: 2 }, "Học nghề may trong trại"); scene.current?.emit("🧵", { count: 3 }); }}><Hammer className="h-4 w-4" /> Học nghề may (+2 công đức)</Button>
                </div>
              </>
            ) : served ? (
              <>
                <p className="mb-3 text-stone-200">Đã mãn hạn. Cửa phòng giam mở rồi.</p>
                <Button size="lg" onClick={() => walkOut("Mãn hạn tù")}>Bước ra ngoài, làm lại cuộc đời</Button>
              </>
            ) : (
              <>
                <p className="mb-3 text-sm text-stone-300">Bạn đang tự do. Muốn trải nghiệm cảm giác bị khóa cả app? Chọn một &ldquo;tội danh&rdquo; ảo:</p>
                <div className="grid gap-2">
                  {CRIMES.map((c) => <Button key={c.label} variant="secondary" onClick={() => enter(c)}>{c.label} · {c.minutes} phút</Button>)}
                </div>
              </>
            )}
          </div>
        </Card>

        <Card>
          <CardTitle>Bảo lãnh tại ngoại</CardTitle>
          {jailed ? (
            <>
              <p className="mb-3 text-sm text-stone-300">Đồng hồ thụ án vẫn chạy, các nút khác bị khóa. Muốn ra ngay?</p>
              <FastTrackButton
                title="Nộp Tiền Bảo Lãnh Tại Ngoại (Đặc Xá Ngay)"
                perk="Ra tù ngay lập tức, mở khóa toàn bộ app"
                memo="BAO LANH TAI NGOAI"
                onConfirm={() => walkOut("Nộp tiền bảo lãnh, đặc xá ngay")}
              />
            </>
          ) : (
            <p className="text-sm text-stone-400">Nút bảo lãnh chỉ hiện khi bạn đang ngồi tù.</p>
          )}
        </Card>
      </div>
    </StationShell>
  );
}
