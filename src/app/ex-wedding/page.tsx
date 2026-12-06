"use client";

import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Gift } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { EX_WEDDING } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { formatVND } from "@/lib/utils";
import { playCoins } from "@/lib/sound";

const ENVELOPES = [
  { amount: 200_000, note: "Mừng vừa đủ để không bị nói" },
  { amount: 500_000, note: "Mừng chuẩn mực xã hội" },
  { amount: 2_000_000, note: "Mừng để người ta tiếc" },
];

export default function ExWeddingPage() {
  const s = useLifeStore();
  const [ex, setEx] = useState("");
  const [spouse, setSpouse] = useState("");
  const [card, setCard] = useState<{ ex: string; spouse: string } | null>(null);
  const [given, setGiven] = useState<number | null>(null);
  const scene = useRef<SceneHandle>(null);

  function give(amount: number) {
    if (s.money < amount) return;
    playCoins();
    scene.current?.emit("🧧", { count: 8 });
    scene.current?.say("Chúc hai bạn trăm năm hạnh phúc… 🥲");
    setGiven(amount);
    s.addStats({ money: -amount, salt: amount >= 2_000_000 ? -10 : 15, karma: 5 }, `Mừng cưới NYC ${card?.ex}: ${formatVND(amount)} ảo`);
    finishStation("ex-wedding");
  }

  return (
    <StationShell id="ex-wedding">
      <Scene ref={scene} config={EX_WEDDING} vars={{ couple: card ? `${card.ex} ❤ ${card.spouse}` : "Cô dâu ❤ Chú rể" }} label="Tiệc cưới: cô dâu chú rể trên sân khấu, khách mời ảo ngồi các bàn tròn" />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardTitle>Thiệp cưới của người yêu cũ</CardTitle>
          {!card ? (
            <form
              className="grid gap-3"
              onSubmit={(e) => { e.preventDefault(); if (ex.trim() && spouse.trim()) setCard({ ex: ex.trim(), spouse: spouse.trim() }); }}
            >
              <label className="text-sm text-stone-300">Tên người yêu cũ
                <input value={ex} onChange={(e) => setEx(e.target.value.slice(0, 30))} required className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100" />
              </label>
              <label className="text-sm text-stone-300">Tên vợ/chồng mới của họ
                <input value={spouse} onChange={(e) => setSpouse(e.target.value.slice(0, 30))} required className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100" />
              </label>
              <p className="text-xs text-stone-500">Tên chỉ dùng để in thiệp trên máy bạn, không lưu và không gửi đi đâu.</p>
              <Button type="submit">Mở thiệp</Button>
            </form>
          ) : (
            <>
              <motion.div initial={{ rotateX: 80, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} className="mb-4 rounded-2xl border-2 border-rose-300/50 bg-gradient-to-b from-rose-950 to-stone-950 p-6 text-center">
                <div className="text-xs uppercase tracking-[.3em] text-rose-300">Trân trọng kính mời</div>
                <div className="my-2 text-2xl font-extrabold text-rose-100">{card.ex} ❤ {card.spouse}</div>
                <div className="text-sm text-stone-300">tới dự lễ thành hôn. Sự hiện diện của bạn là niềm… khó xử của gia đình chúng tôi.</div>
              </motion.div>
              {given ? (
                <p className="rounded-xl bg-stone-800/70 p-3 text-sm text-stone-200">Bạn đã mừng {formatVND(given)} ảo. {ENVELOPES.find((e) => e.amount === given)?.note}.</p>
              ) : (
                <div className="grid gap-2">
                  <div className="text-sm font-semibold text-stone-300">Chọn phong bì (tiền ảo, đang có {formatVND(s.money)}):</div>
                  {ENVELOPES.map((e) => (
                    <Button key={e.amount} variant="secondary" onClick={() => give(e.amount)} disabled={s.money < e.amount}>
                      <Gift className="h-4 w-4" /> {formatVND(e.amount)} · {e.note}
                    </Button>
                  ))}
                  {s.money < ENVELOPES[0].amount && <p className="text-xs text-stone-500">Không đủ tiền ảo? Ghé trạm Đi Làm kiếm lương toilet.</p>}
                </div>
              )}
            </>
          )}
        </Card>

        <Card>
          <CardTitle>Phông bạt cực đại</CardTitle>
          <p className="mb-3 text-sm text-stone-300">Đến đám cưới người cũ thì phải thật rực rỡ.</p>
          <FastTrackButton
            title="Thuê Siêu Xe Đón Dâu Ké / Mừng Phong Bì Dày Cộp"
            perk="Danh hiệu Người Yêu Cũ Đỉnh Nhất Vịnh Bắc Bộ + 200 Karma"
            memo="PHONG BI DAY"
            onConfirm={() => {
              scene.current?.emit("🏎️", { count: 10 });
              s.addTitle("Người Yêu Cũ Đỉnh Nhất Vịnh Bắc Bộ");
              s.addStats({ karma: 200, salt: -30 }, "Phông bạt cực đại ở đám cưới NYC");
              finishStation("ex-wedding");
            }}
          />
        </Card>
      </div>
    </StationShell>
  );
}
