"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, Download, RefreshCcw, Map as MapIcon, ScrollText } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { BURIAL } from "@/components/scene/scenes";
import { HudBar, HudButton, HudPanel } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { useLifeStore } from "@/store/useLifeStore";
import { useUiStore } from "@/store/useUiStore";
import { cn, compactVND, formatVND } from "@/lib/utils";
import { playBell } from "@/lib/sound";

const ROWS = 4, COLS = 6;
const LOT_PRICE = 5_000_000;
const isVip = (r: number, c: number) => r === 0 || (r === ROWS - 1 && (c === 0 || c === COLS - 1));
const lotName = (r: number, c: number) => `${String.fromCharCode(65 + r)}${c + 1}`;

export default function BurialPage() {
  const s = useLifeStore();
  const router = useRouter();
  const scene = useRef<SceneHandle>(null);
  const openDonate = useUiStore((u) => u.openDonate);
  const [panel, setPanel] = useState<"map" | "will" | null>("map");
  const [will, setWill] = useState("");
  const myLot = s.items.find((i) => i.startsWith("Lô đất "))?.replace("Lô đất ", "").split(" ")[0] ?? null;

  function choose(r: number, c: number) {
    const name = lotName(r, c);
    if (myLot) return;
    if (isVip(r, c)) {
      openDonate({
        title: "Đặt Cọc Lô VIP View Biển & Đốt Vàng Mã Siêu Xe",
        perk: `Lô VIP ${name} + Sổ Đỏ Âm Phủ`,
        memo: `LO VIP ${name}`,
        onConfirm: () => { scene.current?.emit("👑", { count: 12 }); s.addItem(`Lô đất ${name} (VIP view biển)`); s.addItem("Sổ Đỏ Âm Phủ"); s.addTitle("Chủ Lô VIP Nghĩa Trang"); finishStation("burial"); },
      });
      return;
    }
    if (s.money < LOT_PRICE) { scene.current?.say(`Lô thường ${compactVND(LOT_PRICE)}, tôi chưa đủ tiền ảo…`); return; }
    s.addStats({ money: -LOT_PRICE }, `Mua lô ${name}: ${formatVND(LOT_PRICE)} ảo`);
    s.addItem(`Lô đất ${name}`);
    scene.current?.emit("🪦", { count: 4 });
    scene.current?.say(`Lô ${name}, view cũng được đấy.`);
    setTimeout(() => finishStation("burial"), 1000);
  }

  function downloadWill() {
    const text = `DI CHÚC SỐ\nNgười lập: ${s.name || "Vô danh"} (kiếp thứ ${s.lives})\nNgày: ${new Date().toLocaleDateString("vi-VN")}\n\n${will}\n\nTài sản ảo để lại: ${formatVND(s.money)}\nCông đức: ${s.karma}\nDanh hiệu: ${s.titles.join(", ") || "không"}\n`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    a.download = "di-chuc-so.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    scene.current?.emit("📜", { count: 4 });
  }

  function reincarnate() {
    if (!confirm("Khép lại kiếp này và đầu thai kiếp mới? 10% công đức sẽ theo bạn sang kiếp sau.")) return;
    playBell(true);
    scene.current?.emit("🕊️", { count: 12 });
    s.newLife();
    setTimeout(() => router.push("/reincarnation/"), 900);
  }

  return (
    <StationShell id="burial">
      <Scene ref={scene} config={BURIAL} label="Nghĩa trang view biển lúc hoàng hôn: người ảo thắp nhang viếng mộ">
        {panel === "map" && (
          <HudPanel position="bottom" title={myLot ? `Lô của bạn: ${myLot}` : `Chọn lô · thường ${compactVND(LOT_PRICE)} ảo, ♛ VIP view biển`} onClose={() => setPanel(null)}>
            <div className="mb-1 rounded bg-sky-900/50 text-center text-[10px] text-sky-200">🌊 Biển</div>
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}>
              {Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => {
                const name = lotName(r, c), vip = isVip(r, c), mine = myLot === name;
                return (
                  <button key={name} type="button" onClick={() => choose(r, c)} disabled={!!myLot && !mine} title={vip ? "Lô VIP: cần đặt cọc" : `Lô ${name}`}
                    className={cn("grid h-8 place-items-center rounded-md border text-[10px] font-bold",
                      mine ? "border-emerald-400 bg-emerald-500/30" : vip ? "border-amber-300/70 bg-amber-400/15 text-amber-200" : "border-white/15 bg-white/5 text-stone-300 hover:border-white/40",
                      myLot && !mine && "opacity-35")}>
                    {mine ? "🪦" : vip ? <Crown className="h-3.5 w-3.5" /> : name}
                  </button>
                );
              }))}
            </div>
          </HudPanel>
        )}
        {panel === "will" && (
          <HudPanel position="bottom" title="Di chúc số" onClose={() => setPanel(null)}>
            <textarea value={will} onChange={(e) => setWill(e.target.value.slice(0, 2000))} rows={3} placeholder="Tôi để lại mật khẩu Wi-Fi cho…" className="mb-2 w-full rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100" />
            <HudButton onClick={downloadWill} disabled={!will.trim()}><Download className="h-4 w-4" /> Tải về (.txt)</HudButton>
            <p className="mt-1 text-[11px] text-stone-500">Chỉ nằm trên máy bạn, không có giá trị pháp lý.</p>
          </HudPanel>
        )}
        <HudBar hint={`Kiếp thứ ${s.lives}: ${s.karma.toLocaleString("vi-VN")} công đức · ${s.completed.length}/14 trạm`}>
          <HudButton active={panel === "map"} onClick={() => setPanel(panel === "map" ? null : "map")}><MapIcon className="h-4 w-4" /> Chọn lô</HudButton>
          <HudButton active={panel === "will"} onClick={() => setPanel(panel === "will" ? null : "will")}><ScrollText className="h-4 w-4" /> Di chúc</HudButton>
          <HudButton tone="primary" onClick={reincarnate}><RefreshCcw className="h-4 w-4" /> Đầu thai kiếp mới</HudButton>
        </HudBar>
      </Scene>
    </StationShell>
  );
}
