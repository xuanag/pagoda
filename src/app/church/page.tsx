"use client";

import { useState } from "react";
import { Flame, HandHeart, Zap, X } from "lucide-react";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { LegacyFrame, SideButton } from "@/components/LegacyFrame";
import { useLifeStore } from "@/store/useLifeStore";
import { useUiStore } from "@/store/useUiStore";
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
  const openDonate = useUiStore((u) => u.openDonate);
  const showToast = useUiStore((u) => u.showToast);
  const [open, setOpen] = useState(false);
  const [sin, setSin] = useState("");
  const [penance, setPenance] = useState<string | null>(null);

  function confess(e: React.FormEvent) {
    e.preventDefault();
    if (!sin.trim()) return;
    // the confession is never stored or sent anywhere
    setPenance(pick(PENANCE));
    setSin("");
    playBell();
    s.addStats({ karma: 15, energy: 5 }, "Xưng tội xong, lòng nhẹ nhõm");
    setTimeout(() => finishStation("church"), 2500);
  }

  return (
    <StationShell id="church">
      <LegacyFrame app="church" storageKey="hoathieng" title="Thánh Đường Online">
        <SideButton label="Xưng tội" onClick={() => { setOpen(true); setPenance(null); }}><Flame className="h-4 w-4" /></SideButton>
        <SideButton label="Cầu nguyện" onClick={() => { const p = pick(PRAYERS); playBell(); s.addStats({ karma: 2 }, `Cầu nguyện: ${p}`); showToast(`🙏 ${p}`); }}><HandHeart className="h-4 w-4" /></SideButton>
        <SideButton label="Bình an siêu tốc" gold onClick={() => openDonate({
          title: "Gói Bình An Siêu Tốc", perk: "+500 điểm bình an (ảo) vào công đức chung", memo: "BINH AN SIEU TOC",
          onConfirm: () => s.addStats({ karma: 500 }, "Gói Bình An Siêu Tốc: +500 điểm (ảo)"),
        })}><Zap className="h-4 w-4" /></SideButton>

        {open && (
          <div className="pointer-events-auto absolute right-14 top-1/2 w-[min(78vw,340px)] -translate-y-1/2 rounded-2xl border border-white/15 bg-stone-950/92 p-3 text-stone-100 shadow-2xl backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-sm font-bold text-amber-200">Phòng xưng tội ảo</div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Đóng" className="rounded-lg p-1 text-stone-400 hover:bg-white/10"><X className="h-4 w-4" /></button>
            </div>
            {penance ? (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2 text-sm text-amber-100">🔥 Tờ giấy đã cháy. Việc đền tội: <b>{penance}</b></p>
            ) : (
              <form onSubmit={confess} className="grid gap-2">
                <textarea value={sin} onChange={(e) => setSin(e.target.value.slice(0, 500))} rows={3} placeholder="Thưa Cha, con đã…" className="w-full rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-sm" />
                <button type="submit" disabled={!sin.trim()} className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-amber-400 text-sm font-bold text-stone-950 disabled:opacity-50"><Flame className="h-4 w-4" /> Xưng tội &amp; đốt giấy</button>
                <p className="text-[11px] text-stone-500">Không lưu, không gửi đi đâu: bấm xong tờ giấy cháy thành tro.</p>
              </form>
            )}
          </div>
        )}
      </LegacyFrame>
      <p className="text-center text-xs text-stone-500">Vào thánh đường, rồi bấm Xưng tội (nút bên phải) để hoàn thành trạm. Điểm trong thánh đường tự cộng vào công đức chung. Không thay thế việc tham dự Thánh lễ và lãnh nhận các Bí tích.</p>
    </StationShell>
  );
}
