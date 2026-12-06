"use client";

import { useRef, useState } from "react";
import { PenLine, Scissors, DoorOpen, Siren } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { PRISON } from "@/components/scene/scenes";
import { HudBar, HudButton, HudPanel } from "@/components/scene/Hud";
import { StationShell, finishStation, isJailed } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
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
  const scene = useRef<SceneHandle>(null);
  const now = useNow(500);
  const jailed = isJailed(s, now);
  const [marks, setMarks] = useState(0);
  const left = s.jailUntil ? Math.max(0, s.jailUntil - now) : 0;
  const served = !!s.jailUntil && !jailed;

  function enter(c: (typeof CRIMES)[number]) {
    playBuzz();
    scene.current?.emit("🚨", { count: 8 });
    scene.current?.say(`Tôi bị bắt vì ${c.label.toLowerCase()}…`);
    setMarks(0);
    s.jail(c.minutes * 60_000, c.label);
  }
  function walkOut(reason: string) {
    playBell(true);
    scene.current?.emit("🕊️", { count: 10 });
    scene.current?.say("Tự do rồi!");
    s.release(reason);
    setTimeout(() => finishStation("prison"), 900);
  }

  const mm = String(Math.floor(left / 60000)).padStart(2, "0"), ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");

  return (
    <StationShell id="prison">
      <Scene ref={scene} config={PRISON} label="Trại giam: các phòng giam có song sắt, phạm nhân ảo mặc áo sọc, quản giáo đi tuần" vars={{ jailed }}>
        {jailed && (
          <div className="pointer-events-none absolute right-2 top-11 z-10 sm:top-2 rounded-2xl border border-rose-400/40 bg-black/75 px-4 py-2 text-center backdrop-blur">
            <div className="text-[11px] uppercase tracking-widest text-rose-300">Thời gian thụ án</div>
            <div className="font-mono text-3xl font-extrabold text-rose-200 tabular-nums">{mm}:{ss}</div>
            <div className="max-w-[160px] break-all font-mono text-xs tracking-widest text-stone-300">{"|".repeat(marks) || "…"}</div>
          </div>
        )}
        {!jailed && !served && (
          <HudPanel position="bottom" title="Bạn đang tự do. Thử cảm giác bị khóa cả app?">
            <div className="grid gap-1.5">
              {CRIMES.map((c) => <HudButton key={c.label} onClick={() => enter(c)}><Siren className="h-4 w-4" /> {c.label} · {c.minutes} phút</HudButton>)}
            </div>
          </HudPanel>
        )}
        <HudBar hint={jailed ? "Mọi trạm khác đang bị khóa. Chờ mãn hạn hoặc nộp tiền bảo lãnh" : served ? "Đã mãn hạn, cửa đã mở" : "Chọn một tội danh ảo để vào tù"}>
          {served && <HudButton tone="primary" onClick={() => walkOut("Mãn hạn tù")}><DoorOpen className="h-4 w-4" /> Bước ra ngoài</HudButton>}
          {jailed && (
            <>
              <HudButton onClick={() => { setMarks((m) => Math.min(m + 1, 99)); scene.current?.emit("✏️", { count: 2 }); }}><PenLine className="h-4 w-4" /> Vạch một ngày</HudButton>
              <HudButton onClick={() => { s.addStats({ energy: -3, karma: 2 }, "Học nghề may trong trại"); scene.current?.emit("🧵", { count: 3 }); }}><Scissors className="h-4 w-4" /> Học nghề may</HudButton>
              <FastTrackButton compact label="Bảo lãnh" title="Nộp Tiền Bảo Lãnh Tại Ngoại (Đặc Xá Ngay)" perk="Ra tù ngay lập tức, mở khóa toàn bộ app" memo="BAO LANH TAI NGOAI" onConfirm={() => walkOut("Nộp tiền bảo lãnh, đặc xá ngay")} />
            </>
          )}
        </HudBar>
      </Scene>
    </StationShell>
  );
}
