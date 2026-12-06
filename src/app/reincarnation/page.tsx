"use client";

import { useRef, useState } from "react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { REINCARNATION } from "@/components/scene/scenes";
import { PLAYER_LOOKS } from "@/components/scene/draw";
import { motion } from "framer-motion";
import { Dices } from "lucide-react";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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

export default function ReincarnationPage() {
  const s = useLifeStore();
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [name, setName] = useState(s.name);
  const golden = s.perks.includes("goldenSpoon");
  const scene = useRef<SceneHandle>(null);

  function settle(i: number) {
    const o = ORIGINS[i];
    scene.current?.emit(i === 3 ? "💎" : i === 0 ? "🌾" : "👶", { count: 10 });
    scene.current?.say(`Con xin đầu thai làm ${o.name}!`);
    s.setProfile({ origin: o.name, name: name.trim() || s.name });
    s.addStats({ money: o.money - s.money }, `Đầu thai: ${o.name}, khởi nghiệp với ${formatVND(o.money)} ảo`);
    if (i === 0) playBuzz(); else playDing(i === 3);
    finishStation("reincarnation");
  }

  function spin() {
    if (spinning) return;
    let r = Math.random() * TOTAL, i = 0;
    while (r >= ORIGINS[i].weight) { r -= ORIGINS[i].weight; i++; }
    // land the pointer (at the top) inside slice i
    const start = ORIGINS.slice(0, i).reduce((a, o) => a + o.weight, 0);
    const mid = ((start + ORIGINS[i].weight * (0.2 + Math.random() * 0.6)) / TOTAL) * 360;
    const target = rot - (rot % 360) + 360 * 5 + (360 - mid);
    setSpinning(true);
    setRot(target);
    setTimeout(() => { setSpinning(false); settle(i); }, 3600);
  }

  return (
    <StationShell id="reincarnation">
      <Scene ref={scene} config={REINCARNATION} label="Cổng Đầu Thai: hàng linh hồn chờ đầu thai trước cổng luân hồi" />
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Card className="flex flex-col items-center">
          <CardTitle className="self-start">Vòng quay nhân phẩm</CardTitle>
          <div className="relative my-3 h-72 w-72 max-w-full">
            <div className="absolute left-1/2 top-[-6px] z-10 h-0 w-0 -translate-x-1/2 border-x-[12px] border-t-[22px] border-x-transparent border-t-amber-300" aria-hidden />
            <motion.div
              className="h-full w-full rounded-full border-4 border-amber-300/70 shadow-[0_0_40px_rgba(251,191,36,.2)]"
              style={{ background: wheelBackground() }}
              animate={{ rotate: rot }}
              transition={{ duration: 3.5, ease: [0.15, 0.85, 0.25, 1] }}
            />
            <div className="absolute inset-0 m-auto grid h-16 w-16 place-items-center rounded-full bg-stone-950 text-2xl">👶</div>
          </div>
          <div className="mb-3 grid w-full grid-cols-2 gap-1.5 text-xs">
            {ORIGINS.map((o) => (
              <div key={o.name} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: o.color }} /> {o.name} ({Math.round((o.weight / TOTAL) * 100)}%)</div>
            ))}
          </div>
          <label className="mb-2 w-full text-sm text-stone-300">
            Tên kiếp này
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 30))}
              onBlur={() => name.trim() && s.setProfile({ name: name.trim() })}
              placeholder="Ví dụ: Tí, Tèo, Minh Anh…"
              className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100"
            />
          </label>
          <div className="mb-3 w-full">
            <div className="mb-1 text-sm text-stone-300">Hình nhân của bạn trong mọi cảnh</div>
            <div className="flex gap-2">
              {PLAYER_LOOKS.map((l, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Hình nhân ${i + 1}`}
                  aria-pressed={s.look === i}
                  onClick={() => s.setProfile({ look: i })}
                  className={`grid h-11 w-11 place-items-center rounded-full border-2 ${s.look === i ? "border-amber-300" : "border-stone-700"}`}
                  style={{ background: `radial-gradient(circle at 50% 35%, ${l.skin} 0 32%, ${l.hair} 33% 45%, ${l.outfit} 46%)` }}
                />
              ))}
            </div>
          </div>
          <Button size="lg" className="w-full" onClick={spin} disabled={spinning}><Dices className="h-5 w-5" /> {spinning ? "Đang quay…" : "Quay đầu thai"}</Button>
          {s.origin && !spinning && <p className="mt-3 text-center text-stone-200">Bạn đã đầu thai làm <b className="text-amber-200">{s.origin}</b>.</p>}
        </Card>

        <Card>
          <CardTitle>Nạp VIP chọn server</CardTitle>
          {golden ? (
            <>
              <p className="mb-3 text-sm text-stone-300">Bạn đã có <b className="text-amber-200">Gói Ngậm Thìa Vàng</b>: tự chọn xuất thân, không cần quay.</p>
              <div className="grid gap-2">
                {ORIGINS.map((o, i) => (
                  <Button key={o.name} variant={i === 3 ? "gold" : "secondary"} onClick={() => settle(i)} disabled={spinning}>{o.name} · {formatVND(o.money)}</Button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="mb-3 text-sm text-stone-300">Quay mãi toàn ra ô <b>Dân cày cuốc</b>? Nạp VIP để tự chọn xuất thân <b>Con Nhà Tài Phiệt</b>.</p>
              <FastTrackButton
                title="Nạp VIP Chọn Gói Ngậm Thìa Vàng"
                perk="Tự chọn xuất thân, kể cả Con Nhà Tài Phiệt"
                memo="NGAM THIA VANG"
                amounts={[20000, 50000, 99000]}
                onConfirm={() => { s.grantPerk("goldenSpoon"); s.addTitle("Ngậm Thìa Vàng"); }}
              />
            </>
          )}
          <p className="mt-4 text-xs text-stone-500">Đã đầu thai {s.lives} kiếp. Muốn đầu thai kiếp mới từ đầu, hãy tới trạm Suất Chôn.</p>
        </Card>
      </div>
    </StationShell>
  );
}
