"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Crown, Download, RefreshCcw } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { BURIAL } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { Card, CardTitle, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { useUiStore } from "@/store/useUiStore";
import { cn, formatVND } from "@/lib/utils";
import { playBell } from "@/lib/sound";

const ROWS = 5, COLS = 8;
const LOT_PRICE = 5_000_000;
// VIP lots: the sea-view front row and the four corners
const isVip = (r: number, c: number) => r === 0 || ((r === ROWS - 1) && (c === 0 || c === COLS - 1));
const lotName = (r: number, c: number) => `${String.fromCharCode(65 + r)}${c + 1}`;

export default function BurialPage() {
  const s = useLifeStore();
  const router = useRouter();
  const openDonate = useUiStore((u) => u.openDonate);
  const [will, setWill] = useState("");
  const myLot = s.items.find((i) => i.startsWith("Lô đất "))?.replace("Lô đất ", "").split(" ")[0] ?? null;
  const redBook = s.items.includes("Sổ Đỏ Âm Phủ");
  const scene = useRef<SceneHandle>(null);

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
    if (s.money < LOT_PRICE) return;
    s.addStats({ money: -LOT_PRICE }, `Mua lô ${name}: ${formatVND(LOT_PRICE)} ảo`);
    s.addItem(`Lô đất ${name}`);
    scene.current?.emit("🪦", { count: 4 });
    finishStation("burial");
  }

  function downloadWill() {
    const text = `DI CHÚC SỐ\nNgười lập: ${s.name || "Vô danh"} (kiếp thứ ${s.lives})\nNgày: ${new Date().toLocaleDateString("vi-VN")}\n\n${will}\n\nTài sản ảo để lại: ${formatVND(s.money)}\nCông đức: ${s.karma}\nDanh hiệu: ${s.titles.join(", ") || "không"}\n`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    a.download = "di-chuc-so.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function reincarnate() {
    if (!confirm("Khép lại kiếp này và đầu thai kiếp mới? 10% công đức sẽ theo bạn sang kiếp sau.")) return;
    playBell(true);
    scene.current?.emit("🕊️", { count: 12 });
    s.newLife();
    router.push("/reincarnation/");
  }

  return (
    <StationShell id="burial">
      <Scene ref={scene} config={BURIAL} label="Nghĩa trang view biển lúc hoàng hôn: người ảo thắp nhang viếng mộ" />
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="mb-0">Sơ đồ nghĩa trang</CardTitle>
            {myLot ? <Badge className="border-emerald-500/40 text-emerald-300">Lô của bạn: {myLot}</Badge> : <Badge>Lô thường {formatVND(LOT_PRICE)} ảo</Badge>}
          </div>
          <div className="mb-2 rounded-lg bg-sky-900/40 py-1 text-center text-xs text-sky-200">🌊 Biển 🌊</div>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}>
            {Array.from({ length: ROWS }, (_, r) =>
              Array.from({ length: COLS }, (_, c) => {
                const name = lotName(r, c), vip = isVip(r, c), mine = myLot === name;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => choose(r, c)}
                    disabled={!!myLot && !mine}
                    title={vip ? "Lô VIP: cần đặt cọc" : `Lô ${name}`}
                    className={cn(
                      "grid aspect-square place-items-center rounded-lg border text-[11px] font-bold transition",
                      mine ? "border-emerald-400 bg-emerald-500/30 text-emerald-100" : vip ? "border-amber-400/60 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20" : "border-stone-700 bg-stone-800/60 text-stone-400 hover:border-stone-500",
                      myLot && !mine && "opacity-40",
                    )}
                  >
                    {mine ? "🪦" : vip ? <Crown className="h-4 w-4" /> : name}
                  </button>
                );
              }),
            )}
          </div>
          <p className="mt-2 text-xs text-stone-500">Lô có vương miện là lô VIP view biển, bị khóa: bấm vào để đặt cọc. {s.money < LOT_PRICE && !myLot && "Bạn chưa đủ tiền ảo cho lô thường."}</p>
          {redBook && <Badge className="mt-2 border-rose-500/40 text-rose-200">📕 Đã có Sổ Đỏ Âm Phủ</Badge>}
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardTitle>Di chúc số</CardTitle>
            <textarea value={will} onChange={(e) => setWill(e.target.value.slice(0, 2000))} rows={5} placeholder="Tôi để lại mật khẩu Wi-Fi cho…" className="mb-2 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100" />
            <Button variant="secondary" onClick={downloadWill} disabled={!will.trim()}><Download className="h-4 w-4" /> Tải di chúc (.txt)</Button>
            <p className="mt-2 text-xs text-stone-500">Di chúc chỉ nằm trên máy bạn, tải về dạng file văn bản. Không có giá trị pháp lý.</p>
          </Card>
          <Card>
            <CardTitle>Khép lại kiếp này</CardTitle>
            <p className="mb-3 text-sm text-stone-300">Kiếp thứ {s.lives}: {s.karma.toLocaleString("vi-VN")} công đức, {formatVND(s.money)} ảo, {s.completed.length}/14 trạm.</p>
            <Button onClick={reincarnate}><RefreshCcw className="h-4 w-4" /> Đầu thai kiếp mới</Button>
          </Card>
        </div>
      </div>
    </StationShell>
  );
}
