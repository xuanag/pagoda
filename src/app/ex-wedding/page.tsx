"use client";

import { useRef, useState } from "react";
import { Gift, PenLine } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { EX_WEDDING } from "@/components/scene/scenes";
import { HudBar, HudButton, HudPanel } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { useLifeStore } from "@/store/useLifeStore";
import { compactVND, formatVND } from "@/lib/utils";
import { playCoins } from "@/lib/sound";

const ENVELOPES = [
  { amount: 200_000, note: "vừa đủ để không bị nói" },
  { amount: 500_000, note: "chuẩn mực xã hội" },
  { amount: 2_000_000, note: "để người ta tiếc" },
];

export default function ExWeddingPage() {
  const s = useLifeStore();
  const scene = useRef<SceneHandle>(null);
  const [ex, setEx] = useState("");
  const [spouse, setSpouse] = useState("");
  const [card, setCard] = useState<{ ex: string; spouse: string } | null>(null);
  const [given, setGiven] = useState<number | null>(null);

  function give(amount: number) {
    if (s.money < amount || given) return;
    playCoins();
    setGiven(amount);
    scene.current?.emit("🧧", { count: 8 });
    scene.current?.say("Chúc hai bạn trăm năm hạnh phúc… 🥲");
    s.addStats({ money: -amount, salt: amount >= 2_000_000 ? -10 : 15, karma: 5 }, `Mừng cưới NYC ${card?.ex ?? ""}: ${formatVND(amount)} ảo`);
    setTimeout(() => finishStation("ex-wedding"), 1300);
  }

  return (
    <StationShell id="ex-wedding">
      <Scene ref={scene} config={EX_WEDDING} label="Tiệc cưới: cô dâu chú rể trên sân khấu, khách mời ảo ngồi các bàn tròn" vars={{ couple: card ? `${card.ex} ❤ ${card.spouse}` : "Cô dâu ❤ Chú rể" }}>
        {!card && (
          <HudPanel title="Thiệp cưới người yêu cũ" position="bottom">
            <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); if (ex.trim() && spouse.trim()) { setCard({ ex: ex.trim(), spouse: spouse.trim() }); scene.current?.say("Ủa… đám cưới người yêu cũ hả trời 😶"); } }}>
              <input value={ex} onChange={(e) => setEx(e.target.value.slice(0, 30))} required placeholder="Tên người yêu cũ" className="w-full rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-stone-100" />
              <input value={spouse} onChange={(e) => setSpouse(e.target.value.slice(0, 30))} required placeholder="Tên vợ/chồng mới của họ" className="w-full rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-stone-100" />
              <HudButton type="submit" tone="primary"><PenLine className="h-4 w-4" /> In tên lên sân khấu</HudButton>
              <p className="text-[11px] text-stone-500">Tên chỉ hiện trên máy bạn, không lưu, không gửi đi đâu.</p>
            </form>
          </HudPanel>
        )}
        <HudBar hint={!card ? "Nhập tên để mở thiệp" : given ? `Đã mừng ${formatVND(given)} ảo` : `Chọn phong bì (đang có ${formatVND(s.money)} ảo)`}>
          {card && ENVELOPES.map((e) => (
            <HudButton key={e.amount} onClick={() => give(e.amount)} disabled={s.money < e.amount || !!given} title={e.note}>
              <Gift className="h-4 w-4" /> {compactVND(e.amount)}
            </HudButton>
          ))}
          <FastTrackButton compact label="Phông bạt" title="Thuê Siêu Xe Đón Dâu Ké / Mừng Phong Bì Dày Cộp" perk="Danh hiệu Người Yêu Cũ Đỉnh Nhất Vịnh Bắc Bộ + 200 Karma" memo="PHONG BI DAY"
            onConfirm={() => {
              scene.current?.emit("🏎️", { count: 10 });
              s.addTitle("Người Yêu Cũ Đỉnh Nhất Vịnh Bắc Bộ");
              s.addStats({ karma: 200, salt: -30 }, "Phông bạt cực đại ở đám cưới NYC");
              finishStation("ex-wedding");
            }} />
        </HudBar>
      </Scene>
      {card && s.money < ENVELOPES[0].amount && !given && <p className="text-center text-xs text-stone-500">Không đủ tiền ảo? Ghé trạm Đi Làm kiếm lương toilet.</p>}
    </StationShell>
  );
}
