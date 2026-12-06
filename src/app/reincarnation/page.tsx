"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Dices, UserRound, Crown } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { REINCARNATION } from "@/components/scene/scenes";
import { PLAYER_LOOKS } from "@/components/scene/draw";
import { HudBar, HudButton, HudPanel } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { useLifeStore } from "@/store/useLifeStore";
import { formatVND } from "@/lib/utils";
import { playBuzz, playDing } from "@/lib/sound";

// Wheel of fortune: "Dân cày cuốc" takes most of the wheel on purpose.
const ORIGINS = [
  { name: "Dân cày cuốc", money: 2_000_000, weight: 46, color: "#57534e" },
  { name: "Con nhà trung lưu", money: 50_000_000, weight: 30, color: "#0369a1" },
  { name: "Con nhà giàu", money: 500_000_000, weight: 17, color: "#7c3aed" },
  { name: "Con nhà tài phiệt", money: 10_000_000_000, weight: 7, color: "#ca8a04" },
] as const;
const TOTAL = ORIGINS.reduce((a, o) => a + o.weight, 0);

function wheelBackground() {
  let at = 0;
  const stops = ORIGINS.map((o) => { const from = (at / TOTAL) * 360; at += o.weight; return `${o.color} ${from}deg ${(at / TOTAL) * 360}deg`; });
  return `conic-gradient(${stops.join(",")})`;
}

/** Weighted draw: which origin, and where inside its slice the pointer stops (degrees). Outside render on purpose. */
function rollOrigin() {
  let r = Math.random() * TOTAL, i = 0;
  while (r >= ORIGINS[i].weight) { r -= ORIGINS[i].weight; i++; }
  const start = ORIGINS.slice(0, i).reduce((a, o) => a + o.weight, 0);
  return { i, mid: ((start + ORIGINS[i].weight * (0.2 + Math.random() * 0.6)) / TOTAL) * 360 };
}

export default function ReincarnationPage() {
  const s = useLifeStore();
  const scene = useRef<SceneHandle>(null);
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [panel, setPanel] = useState<"profile" | "golden" | null>(s.name ? null : "profile");
  const [name, setName] = useState(s.name);
  const golden = s.perks.includes("goldenSpoon");

  function settle(i: number) {
    const o = ORIGINS[i];
    scene.current?.emit(i === 3 ? "💎" : i === 0 ? "🌾" : "👶", { count: 12 });
    scene.current?.say(`Con xin đầu thai làm ${o.name}!`);
    s.setProfile({ origin: o.name });
    s.addStats({ money: o.money - s.money }, `Đầu thai: ${o.name}, khởi nghiệp với ${formatVND(o.money)} ảo`);
    if (i === 0) playBuzz(); else playDing(i === 3);
    setPanel(null);
    setTimeout(() => finishStation("reincarnation"), 1200);
  }

  function spin() {
    if (spinning) return;
    if (name.trim()) s.setProfile({ name: name.trim() });
    setPanel(null);
    const { i, mid } = rollOrigin();
    setSpinning(true);
    setRot(rot - (rot % 360) + 360 * 5 + (360 - mid));
    setTimeout(() => { setSpinning(false); settle(i); }, 3600);
  }

  return (
    <StationShell id="reincarnation">
      <Scene ref={scene} config={REINCARNATION} label="Cổng Đầu Thai: hàng linh hồn chờ đầu thai trước cổng luân hồi">
        {/* the wheel floats over the scene */}
        <div className="pointer-events-none absolute right-2 top-11 z-10 flex flex-col items-center sm:right-4 sm:top-4">
          <div className="relative h-32 w-32 sm:h-44 sm:w-44">
            <div className="absolute left-1/2 top-[-4px] z-10 h-0 w-0 -translate-x-1/2 border-x-[9px] border-t-[16px] border-x-transparent border-t-amber-300" aria-hidden />
            <motion.div className="h-full w-full rounded-full border-4 border-amber-300/80 shadow-[0_0_30px_rgba(251,191,36,.35)]" style={{ background: wheelBackground() }} animate={{ rotate: rot }} transition={{ duration: 3.5, ease: [0.15, 0.85, 0.25, 1] }} />
            <div className="absolute inset-0 m-auto grid h-10 w-10 place-items-center rounded-full bg-stone-950 text-xl">👶</div>
          </div>
          <div className="mt-1 rounded-lg bg-black/60 px-2 py-0.5 text-[11px] text-stone-200">{s.origin ? `Kiếp này: ${s.origin}` : "Tài phiệt chỉ 7%"}</div>
        </div>

        {panel === "profile" && (
          <HudPanel title="Hồ sơ kiếp này" onClose={() => setPanel(null)} position="bottom">
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 30))} placeholder="Tên kiếp này: Tí, Tèo, Minh Anh…" className="mb-2 w-full rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-stone-100" />
            <div className="mb-1 text-xs text-stone-400">Hình nhân của bạn trong mọi cảnh</div>
            <div className="flex gap-2">
              {PLAYER_LOOKS.map((l, i) => (
                <button key={i} type="button" aria-label={`Hình nhân ${i + 1}`} aria-pressed={s.look === i} onClick={() => s.setProfile({ look: i })}
                  className={`h-11 w-11 rounded-full border-2 ${s.look === i ? "border-amber-300" : "border-stone-700"}`}
                  style={{ background: `radial-gradient(circle at 50% 35%, ${l.skin} 0 32%, ${l.hair} 33% 45%, ${l.outfit} 46%)` }} />
              ))}
            </div>
          </HudPanel>
        )}
        {panel === "golden" && golden && (
          <HudPanel title="Gói Ngậm Thìa Vàng: tự chọn xuất thân" onClose={() => setPanel(null)} position="bottom">
            <div className="grid gap-1.5">
              {ORIGINS.map((o, i) => <HudButton key={o.name} tone={i === 3 ? "primary" : "default"} onClick={() => settle(i)}>{o.name} · {formatVND(o.money)}</HudButton>)}
            </div>
          </HudPanel>
        )}

        <HudBar hint={spinning ? "Vòng quay nhân phẩm đang quay…" : "Quay vòng nhân phẩm để đầu thai"}>
          <HudButton tone="primary" onClick={spin} disabled={spinning}><Dices className="h-4 w-4" /> Quay đầu thai</HudButton>
          <HudButton active={panel === "profile"} onClick={() => setPanel(panel === "profile" ? null : "profile")}><UserRound className="h-4 w-4" /> Hồ sơ</HudButton>
          {golden ? (
            <HudButton active={panel === "golden"} onClick={() => setPanel(panel === "golden" ? null : "golden")}><Crown className="h-4 w-4" /> Chọn xuất thân</HudButton>
          ) : (
            <FastTrackButton compact label="Thìa vàng" title="Nạp VIP Chọn Gói Ngậm Thìa Vàng" perk="Tự chọn xuất thân, kể cả Con Nhà Tài Phiệt" memo="NGAM THIA VANG"
              onConfirm={() => { s.grantPerk("goldenSpoon"); s.addTitle("Ngậm Thìa Vàng"); setPanel("golden"); }} />
          )}
        </HudBar>
      </Scene>
    </StationShell>
  );
}
