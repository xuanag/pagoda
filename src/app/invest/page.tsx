"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TrendingUp, TrendingDown, Flame, Siren, HandCoins } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { INVEST } from "@/components/scene/scenes";
import { HudBar, HudButton } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { useLifeStore } from "@/store/useLifeStore";
import { cn, compactVND, formatVND } from "@/lib/utils";
import { playBell, playBuzz, playCoins } from "@/lib/sound";

const START = 100;
const POINTS = 60;
function seedPrices() {
  const p = [START];
  for (let i = 1; i < POINTS; i++) p.push(Math.max(5, +(p[i - 1] * (1 + (Math.random() - 0.5) * 0.05)).toFixed(2)));
  return p;
}

export default function InvestPage() {
  const s = useLifeStore();
  const router = useRouter();
  const scene = useRef<SceneHandle>(null);
  const [prices, setPrices] = useState<number[]>(seedPrices);
  const [luck, setLuck] = useState(0);
  const [pos, setPos] = useState<{ qty: number; cost: number } | null>(null);
  const luckRef = useRef(luck);
  useEffect(() => { luckRef.current = luck; }, [luck]);

  useEffect(() => {
    const t = setInterval(() => {
      setPrices((p) => {
        const last = p[p.length - 1];
        const drift = (Math.random() - 0.52 + luckRef.current * 0.02) * last * 0.06;
        return [...p.slice(1), Math.max(5, +(last + drift).toFixed(2))];
      });
      setLuck((l) => Math.max(0, l - 0.05));
    }, 700);
    return () => clearInterval(t);
  }, []);

  const price = prices[prices.length - 1];
  const value = pos ? pos.qty * price : 0;
  const pnl = pos ? value - pos.cost : 0;
  const pnlPct = pos ? (pnl / pos.cost) * 100 : 0;
  const budget = Math.max(0, Math.floor(s.money * 0.5));

  function buy() {
    if (pos || budget < 1000) return;
    setPos({ qty: budget / price, cost: budget });
    s.addStats({ money: -budget }, `Bắt đáy mã ẢO giá ${price.toFixed(2)} với ${formatVND(budget)} ảo`);
    scene.current?.emit("📈", { count: 6 });
    scene.current?.say("Bắt đáy! All-in nửa tài sản!");
  }
  function sell(mult = 1) {
    if (!pos) return;
    const back = mult === 1 ? value : pos.cost + Math.abs(pnl) * mult;
    playCoins();
    scene.current?.emit(back >= pos.cost ? "💰" : "📉", { count: 8 });
    scene.current?.say(back >= pos.cost ? "Chốt lời, về bờ!" : "Cắt lỗ… đau quá 😭");
    s.addStats({ money: back, salt: back < pos.cost ? 10 : -5 }, `Chốt mã ẢO: ${back >= pos.cost ? "lãi" : "lỗ"} ${formatVND(Math.abs(back - pos.cost))} ảo`);
    setPos(null);
    setTimeout(() => finishStation("invest"), 1200);
  }
  function scheme() {
    playBuzz();
    scene.current?.emit("🚨", { count: 8 });
    s.jail(2 * 60_000, "Lùa gà mã ẢO, bị bắt quả tang");
    setTimeout(() => router.push("/prison/"), 700);
  }

  return (
    <StationShell id="invest">
      <Scene ref={scene} config={INVEST} label="Sàn chứng khoán: bảng điện lớn chạy giá mã ẢO, nhà đầu tư ảo ngồi trước màn hình" vars={{ prices }}>
        <div className="pointer-events-none absolute right-2 top-11 z-10 sm:top-2 rounded-2xl border border-white/15 bg-black/70 px-3 py-2 text-right backdrop-blur">
          <div className={cn("flex items-center justify-end gap-1 font-mono text-lg font-bold", price >= START ? "text-emerald-400" : "text-rose-400")}>
            {price >= START ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}ẢO {price.toFixed(2)}
          </div>
          <div className="text-[11px] text-stone-300">{pos ? `${pos.qty.toFixed(1)} cp · vốn ${compactVND(pos.cost)}` : "Chưa có vị thế"}</div>
          {pos && <div className={cn("text-sm font-bold tabular-nums", pnl >= 0 ? "text-emerald-300" : "text-rose-300")}>{pnl >= 0 ? "+" : ""}{compactVND(pnl)} ({pnlPct.toFixed(1)}%)</div>}
        </div>
        <HudBar hint={pos ? "Chốt lời hoặc cắt lỗ để hoàn thành trạm" : budget >= 1000 ? `Bắt đáy với 50% tiền ảo (${compactVND(budget)})` : "Hết tiền ảo: ghé Đi Làm kiếm thêm"}>
          {pos ? (
            <HudButton tone="primary" onClick={() => sell()}><HandCoins className="h-4 w-4" /> {pnl >= 0 ? "Chốt lời" : "Cắt lỗ"}</HudButton>
          ) : (
            <HudButton tone="primary" onClick={buy} disabled={budget < 1000}><TrendingUp className="h-4 w-4" /> Bắt đáy</HudButton>
          )}
          <HudButton onClick={() => { setLuck(3); playBell(); scene.current?.emit("🙏", { count: 5 }); s.addStats({ karma: 1 }, "Khấn tổ nghề chứng khoán"); }}><Flame className="h-4 w-4" /> Khấn tổ nghề</HudButton>
          <HudButton tone="danger" onClick={scheme}><Siren className="h-4 w-4" /> Lùa gà</HudButton>
          {pos && pnl < 0 && (
            <FastTrackButton compact label="Gọi cá mập" title="Gọi Điện Cho Cá Mập Kéo Xanh Tài Khoản" perk="Đảo ngược khoản lỗ thành lãi x10 (tiền ảo)" memo="CA MAP KEO XANH"
              onConfirm={() => { sell(10); s.addTitle("Bạn Thân Của Cá Mập"); }} />
          )}
        </HudBar>
      </Scene>
      <p className="text-center text-xs text-stone-500">Giá ngẫu nhiên, tiền ảo. Không phải lời khuyên đầu tư. Nút &ldquo;Lùa gà&rdquo; dẫn thẳng vào tù.</p>
    </StationShell>
  );
}
