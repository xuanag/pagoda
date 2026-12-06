"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Zap } from "lucide-react";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { LegacyFrame, SideButton } from "@/components/LegacyFrame";
import { useLifeStore } from "@/store/useLifeStore";
import { useUiStore } from "@/store/useUiStore";
import { playBell, playMo } from "@/lib/sound";

const ROUND = 27;   // một phần tư tràng hạt 108

export default function TemplePage() {
  const s = useLifeStore();
  const openDonate = useUiStore((u) => u.openDonate);
  const [taps, setTaps] = useState(0);
  const [pop, setPop] = useState(0);

  function knock() {
    playMo();
    const n = taps + 1;
    setTaps(n); setPop(n);
    if (n === ROUND) {
      playBell(true);
      s.addStats({ karma: 1 + 10 }, `Gõ đủ ${ROUND} tiếng mõ: +10 công đức thưởng`);
      setTimeout(() => finishStation("temple"), 600);
    } else s.addStats({ karma: 1 });
  }

  return (
    <StationShell id="temple">
      <LegacyFrame app="temple" storageKey="congduc" title="Chánh Điện Online">
        <div className="pointer-events-auto relative">
          <AnimatePresence>
            {pop > 0 && (
              <motion.span key={pop} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -40 }} transition={{ duration: 0.8 }} className="pointer-events-none absolute -top-2 right-12 whitespace-nowrap text-sm font-bold text-amber-300 drop-shadow">+1 công đức</motion.span>
            )}
          </AnimatePresence>
          <SideButton label={`Gõ mõ ${Math.min(taps, ROUND)}/${ROUND}`} onClick={knock} badge={taps < ROUND ? ROUND - taps : "✓"}>🪵</SideButton>
        </div>
        <SideButton label="Thỉnh chuông" onClick={() => playBell(true)}><Bell className="h-4 w-4" /></SideButton>
        <SideButton label="Công đức siêu tốc" gold onClick={() => openDonate({
          title: "Gói Công Đức Siêu Tốc", perk: "+500 điểm công đức (ảo) trong app", memo: "CONG DUC SIEU TOC",
          onConfirm: () => s.addStats({ karma: 500 }, "Gói Công Đức Siêu Tốc: +500 công đức (ảo)"),
        })}><Zap className="h-4 w-4" /></SideButton>
      </LegacyFrame>
      <p className="text-center text-xs text-stone-500">
        Bấm Vào chánh điện, rồi gõ mõ 🪵 (nút bên phải) đủ {ROUND} tiếng để hoàn thành trạm. Trong chánh điện còn có an tọa, dâng lễ, phóng sanh, rút quẻ. Điểm trong chánh điện tự cộng vào công đức chung.
        Điểm trong app chỉ để vui: công đức thật đến từ việc thiện, không mua được bằng tiền. 🙏
      </p>
    </StationShell>
  );
}
