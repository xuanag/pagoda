"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CloudRain, Wind, Square } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { HEALING } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { startRain } from "@/lib/sound";

// 4-7-8 breathing
const PHASES = [
  { label: "Hít vào", secs: 4, scale: 1.35 },
  { label: "Giữ hơi", secs: 7, scale: 1.35 },
  { label: "Thở ra", secs: 8, scale: 0.8 },
];

export default function HealingPage() {
  const s = useLifeStore();
  const [sound, setSound] = useState<"rain" | "forest" | null>(null);
  const [breathing, setBreathing] = useState(false);
  const [phase, setPhase] = useState(0);
  const [cycles, setCycles] = useState(0);
  const stopRef = useRef<() => void>(() => {});
  const scene = useRef<SceneHandle>(null);

  useEffect(() => {
    stopRef.current();
    stopRef.current = sound ? startRain(sound === "forest") : () => {};
    return () => stopRef.current();
  }, [sound]);

  useEffect(() => {
    if (!breathing) return;
    const t = setTimeout(() => {
      const next = (phase + 1) % PHASES.length;
      setPhase(next);
      if (next === 0) {
        const c = cycles + 1;
        setCycles(c);
        s.addStats({ energy: 6, salt: -4 });
        scene.current?.emit("🌿", { count: 5 });
        if (c === 3) { s.log("Thở 4-7-8 đủ 3 vòng, lòng nhẹ hẳn"); finishStation("healing"); }
      }
    }, PHASES[phase].secs * 1000);
    return () => clearTimeout(t);
  }, [breathing, phase, cycles, s]);

  const p = PHASES[phase];
  return (
    <StationShell id="healing">
      <Scene ref={scene} config={HEALING} vars={{ rain: sound === "rain" }} label="Rừng chữa lành: lửa trại giữa rừng, người ảo ngồi quanh lửa, lều trại hai bên" />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card className="text-center">
          <CardTitle className="text-left">Bỏ phố về rừng</CardTitle>
          <p className="mb-3 text-left text-sm text-stone-400">Bật tiếng mưa hoặc gió rừng, rồi thở theo nhịp 4-7-8. Mỗi vòng thở hồi sinh lực và giảm độ mặn. Đủ 3 vòng là hoàn thành trạm.</p>
          <div className="mb-4 flex flex-wrap justify-center gap-2">
            <Button variant={sound === "rain" ? "default" : "secondary"} onClick={() => setSound(sound === "rain" ? null : "rain")}><CloudRain className="h-4 w-4" /> Mưa rừng</Button>
            <Button variant={sound === "forest" ? "default" : "secondary"} onClick={() => setSound(sound === "forest" ? null : "forest")}><Wind className="h-4 w-4" /> Gió núi</Button>
            {sound && <Button variant="ghost" onClick={() => setSound(null)}><Square className="h-4 w-4" /> Tắt tiếng</Button>}
          </div>
          <div className="relative mx-auto my-6 grid h-52 w-52 place-items-center">
            <motion.div
              className="absolute inset-6 rounded-full bg-gradient-to-br from-emerald-400/40 to-sky-500/30 blur-[2px]"
              animate={{ scale: breathing ? p.scale : 1 }}
              transition={{ duration: breathing ? p.secs : 0.5, ease: "easeInOut" }}
            />
            <div className="relative text-center">
              <div className="text-xl font-bold text-emerald-100">{breathing ? p.label : "Sẵn sàng"}</div>
              <div className="text-sm text-stone-400">{breathing ? `${p.secs} giây` : "🌲"}</div>
            </div>
          </div>
          <div className="mb-2 text-sm text-stone-300">Đã thở {cycles} vòng</div>
          <Button size="lg" onClick={() => { setBreathing((b) => !b); setPhase(0); }}>{breathing ? "Dừng" : "Bắt đầu thở 4-7-8"}</Button>
        </Card>

        <Card>
          <CardTitle>Góp quỹ đi chill</CardTitle>
          <p className="mb-3 text-sm text-stone-300">Chữa lành cấp tốc: ủng hộ người làm web, sinh lực trong app hồi đầy ngay.</p>
          <FastTrackButton
            title="Góp Quỹ Đi Chill"
            perk="Hồi 100% sinh lực, độ mặn về 0 (ảo)"
            memo="QUY DI CHILL"
            onConfirm={() => { scene.current?.emit("✨", { count: 14 }); s.addStats({ energy: 100, salt: -100 }, "Góp quỹ đi chill: sinh lực đầy, hết mặn"); finishStation("healing"); }}
          />
        </Card>
      </div>
    </StationShell>
  );
}
