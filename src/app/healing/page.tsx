"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CloudRain, Wind, Leaf as Breath, VolumeX } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { HEALING } from "@/components/scene/scenes";
import { HudBar, HudButton } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { useLifeStore } from "@/store/useLifeStore";
import { startRain } from "@/lib/sound";

// 4-7-8 breathing
const PHASES = [
  { label: "Hít vào", secs: 4, scale: 1.35 },
  { label: "Giữ hơi", secs: 7, scale: 1.35 },
  { label: "Thở ra", secs: 8, scale: 0.8 },
];
const GOAL = 3;

export default function HealingPage() {
  const s = useLifeStore();
  const scene = useRef<SceneHandle>(null);
  const [sound, setSound] = useState<"rain" | "forest" | null>(null);
  const [breathing, setBreathing] = useState(false);
  const [phase, setPhase] = useState(0);
  const [cycles, setCycles] = useState(0);
  const stopRef = useRef<() => void>(() => {});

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
        if (c === GOAL) { s.log("Thở 4-7-8 đủ 3 vòng, lòng nhẹ hẳn"); setBreathing(false); scene.current?.say("Nhẹ cả người 🌿"); setTimeout(() => finishStation("healing"), 900); }
      }
    }, PHASES[phase].secs * 1000);
    return () => clearTimeout(t);
  }, [breathing, phase, cycles, s]);

  const p = PHASES[phase];
  return (
    <StationShell id="healing">
      <Scene ref={scene} config={HEALING} label="Rừng chữa lành: lửa trại giữa rừng, người ảo ngồi quanh lửa, lều trại hai bên" vars={{ rain: sound === "rain" }}>
        {breathing && (
          <div className="pointer-events-none absolute inset-x-0 top-[16%] z-10 flex justify-center">
            <div className="relative grid h-40 w-40 place-items-center">
              <motion.div className="absolute inset-4 rounded-full bg-gradient-to-br from-emerald-300/50 to-sky-400/40 blur-[1px]" animate={{ scale: p.scale }} transition={{ duration: p.secs, ease: "easeInOut" }} />
              <div className="relative text-center drop-shadow">
                <div className="text-xl font-bold text-white">{p.label}</div>
                <div className="text-sm text-emerald-100">{p.secs} giây · vòng {cycles + 1}/{GOAL}</div>
              </div>
            </div>
          </div>
        )}
        <HudBar hint={breathing ? "Thở theo vòng tròn" : `Thở 4-7-8 đủ ${GOAL} vòng để hoàn thành trạm · đã thở ${cycles} vòng`}>
          <HudButton tone="primary" onClick={() => { setBreathing((b) => !b); setPhase(0); }}><Breath className="h-4 w-4" /> {breathing ? "Dừng thở" : "Thở 4-7-8"}</HudButton>
          <HudButton active={sound === "rain"} onClick={() => setSound(sound === "rain" ? null : "rain")}><CloudRain className="h-4 w-4" /> Mưa</HudButton>
          <HudButton active={sound === "forest"} onClick={() => setSound(sound === "forest" ? null : "forest")}><Wind className="h-4 w-4" /> Gió núi</HudButton>
          {sound && <HudButton onClick={() => setSound(null)} aria-label="Tắt tiếng"><VolumeX className="h-4 w-4" /></HudButton>}
          <FastTrackButton compact label="Quỹ đi chill" title="Góp Quỹ Đi Chill" perk="Hồi 100% sinh lực, độ mặn về 0 (ảo)" memo="QUY DI CHILL"
            onConfirm={() => { scene.current?.emit("✨", { count: 14 }); s.addStats({ energy: 100, salt: -100 }, "Góp quỹ đi chill: sinh lực đầy, hết mặn"); finishStation("healing"); }} />
        </HudBar>
      </Scene>
    </StationShell>
  );
}
