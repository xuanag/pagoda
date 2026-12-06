"use client";

import { useState } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { Bell } from "lucide-react";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { LegacyFrame } from "@/components/LegacyFrame";
import { Card, CardTitle, Progress } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { playBell, playMo } from "@/lib/sound";

const ROUND = 108;   // một tràng hạt

export default function TemplePage() {
  const s = useLifeStore();
  const [taps, setTaps] = useState(0);
  const [floats, setFloats] = useState<number[]>([]);
  const mo = useAnimationControls();

  function knock() {
    playMo();
    void mo.start({ scale: [1, 0.9, 1], transition: { duration: 0.15 } });
    const n = taps + 1;
    setTaps(n);
    setFloats((f) => [...f.slice(-6), n]);
    if (n % ROUND === 0) {
      playBell(true);
      s.addStats({ karma: 1 + 18 }, `Gõ đủ ${ROUND} tiếng mõ: +18 công đức thưởng`);
      finishStation("temple");
    } else {
      s.addStats({ karma: 1 });
    }
  }

  return (
    <StationShell id="temple">
      <div className="mb-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card className="text-center">
          <CardTitle className="text-left">Gõ mõ tích công đức</CardTitle>
          <p className="mb-2 text-left text-sm text-stone-400">Mỗi tiếng mõ +1 công đức. Đủ một tràng {ROUND} tiếng được thưởng thêm và hoàn thành trạm.</p>
          <div className="relative mx-auto my-4 h-44 w-44">
            {floats.map((n) => (
              <motion.span key={n} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -70 }} transition={{ duration: 0.9 }} className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 font-bold text-amber-300">
                +1 công đức
              </motion.span>
            ))}
            <motion.button
              type="button"
              animate={mo}
              onClick={knock}
              aria-label="Gõ mõ"
              className="grid h-full w-full place-items-center rounded-[45%] bg-gradient-to-br from-amber-700 via-amber-800 to-amber-950 text-6xl shadow-[inset_0_-10px_20px_rgba(0,0,0,.4),0_10px_30px_rgba(0,0,0,.5)] outline-offset-4"
            >
              🪵
            </motion.button>
          </div>
          <div className="mb-1 text-sm text-stone-300">Tràng hạt: <b className="tabular-nums">{taps % ROUND}</b>/{ROUND} · tổng {taps} tiếng</div>
          <Progress value={((taps % ROUND) / ROUND) * 100} className="mb-3" />
          <Button variant="outline" onClick={() => playBell(true)}><Bell className="h-4 w-4" /> Thỉnh chuông</Button>
        </Card>

        <Card>
          <CardTitle>Gói công đức siêu tốc</CardTitle>
          <p className="mb-3 text-sm text-stone-300">Thay vì gõ mõ 1.000 cái, ủng hộ người làm web để cộng thẳng điểm công đức trong app.</p>
          <FastTrackButton
            title="Gói Công Đức Siêu Tốc"
            perk="+500 điểm công đức (ảo) trong app"
            memo="CONG DUC SIEU TOC"
            onConfirm={() => s.addStats({ karma: 500 }, "Gói Công Đức Siêu Tốc: +500 công đức (ảo)")}
          />
          <p className="mt-3 text-xs text-stone-500">Điểm trong app chỉ để vui. Công đức thật đến từ việc thiện, lòng từ bi và sự tỉnh thức, không mua được bằng tiền. 🙏</p>
        </Card>
      </div>
      <LegacyFrame app="temple" storageKey="congduc" title="Chánh Điện Online" />
    </StationShell>
  );
}
