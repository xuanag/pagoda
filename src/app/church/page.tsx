"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Flame } from "lucide-react";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { LegacyFrame } from "@/components/LegacyFrame";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { pick } from "@/lib/utils";
import { playBell } from "@/lib/sound";

const PENANCE = [
  "Đọc một kinh Lạy Cha và một kinh Kính Mừng.",
  "Làm một việc tốt cho người thân trong hôm nay.",
  "Gọi điện hỏi thăm một người lâu rồi chưa liên lạc.",
  "Tha thứ cho một người đã làm bạn buồn.",
];
const PRAYERS = ["Lạy Chúa, xin ban bình an cho gia đình con", "Xin cho thế giới được hòa bình", "Xin cho người bệnh được chữa lành", "Lạy Chúa, con cảm tạ Chúa vì ngày hôm nay"];

export default function ChurchPage() {
  const s = useLifeStore();
  const [sin, setSin] = useState("");
  const [burnt, setBurnt] = useState<string | null>(null);

  function confess(e: React.FormEvent) {
    e.preventDefault();
    if (!sin.trim()) return;
    // the confession is never stored or sent anywhere: it is shown burning, then dropped
    setBurnt(pick(PENANCE));
    setSin("");
    playBell();
    s.addStats({ karma: 15, energy: 5 }, "Xưng tội xong, lòng nhẹ nhõm");
    finishStation("church");
  }

  return (
    <StationShell id="church">
      <div className="mb-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardTitle>Phòng xưng tội ảo</CardTitle>
          <p className="mb-2 text-sm text-stone-400">Viết ra điều bạn muốn sám hối. Nội dung <b className="text-stone-200">không được lưu và không gửi đi đâu</b>: bấm xong, tờ giấy cháy thành tro.</p>
          <form onSubmit={confess} className="grid gap-2">
            <textarea value={sin} onChange={(e) => setSin(e.target.value.slice(0, 500))} rows={4} placeholder="Thưa Cha, con đã…" className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100" />
            <Button type="submit" disabled={!sin.trim()}><Flame className="h-4 w-4" /> Xưng tội &amp; đốt giấy</Button>
          </form>
          <AnimatePresence>
            {burnt && (
              <motion.div key={burnt} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-100">
                🔥 Tờ giấy đã cháy. Việc đền tội của bạn: <b>{burnt}</b>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="mt-4 flex flex-wrap gap-2">
            {PRAYERS.map((p) => (
              <Button key={p} size="sm" variant="secondary" onClick={() => { playBell(); s.addStats({ karma: 2 }, `Cầu nguyện: ${p}`); }}>🙏 {p}</Button>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle>Dâng hiến</CardTitle>
          <p className="mb-3 text-sm text-stone-300">Ủng hộ người làm web để cộng thẳng điểm bình an trong app.</p>
          <FastTrackButton
            title="Gói Bình An Siêu Tốc"
            perk="+500 điểm bình an (ảo) vào công đức chung"
            memo="BINH AN SIEU TOC"
            onConfirm={() => s.addStats({ karma: 500 }, "Gói Bình An Siêu Tốc: +500 điểm (ảo)")}
          />
          <p className="mt-3 text-xs text-stone-500">Điểm trong app chỉ để vui, không thay thế việc tham dự Thánh lễ và lãnh nhận các Bí tích.</p>
        </Card>
      </div>
      <LegacyFrame app="church" storageKey="hoathieng" title="Thánh Đường Online" />
    </StationShell>
  );
}
