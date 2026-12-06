"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TrendingUp, TrendingDown, Flame, Siren } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { INVEST } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { cn, formatVND } from "@/lib/utils";
import { playBell, playBuzz, playCoins } from "@/lib/sound";

const START = 100;          // giá khởi điểm của mã "ẢO"
const POINTS = 60;

// a believable recent history instead of a flat line
function seedPrices() {
  const p = [START];
  for (let i = 1; i < POINTS; i++) p.push(Math.max(5, +(p[i - 1] * (1 + (Math.random() - 0.5) * 0.05)).toFixed(2)));
  return p;
}

function Sparkline({ data }: { data: number[] }) {
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${40 - ((v - min) / span) * 36 - 2}`).join(" ");
  const up = data[data.length - 1] >= data[0];
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-40 w-full" role="img" aria-label="Biểu đồ giá mã ẢO">
      <polyline points={pts} fill="none" stroke={up ? "#34d399" : "#f43f5e"} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function InvestPage() {
  const s = useLifeStore();
  const router = useRouter();
  const [prices, setPrices] = useState<number[]>(seedPrices);
  const [luck, setLuck] = useState(0);      // khấn tổ nghề: nghiêng nhẹ xu hướng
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
  const scene = useRef<SceneHandle>(null);

  function buy() {
    if (pos || budget < 1000) return;
    setPos({ qty: budget / price, cost: budget });
    scene.current?.emit("📈", { count: 6 });
    scene.current?.say("Bắt đáy! All-in nửa tài sản!");
    s.addStats({ money: -budget }, `Bắt đáy mã ẢO giá ${price.toFixed(2)} với ${formatVND(budget)} ảo`);
  }
  function sell(mult = 1) {
    if (!pos) return;
    const back = mult === 1 ? value : pos.cost + Math.abs(pnl) * mult;
    playCoins();
    scene.current?.emit(back >= pos.cost ? "💰" : "📉", { count: 8 });
    s.addStats({ money: back, salt: back < pos.cost ? 10 : -5 }, `Chốt mã ẢO: ${back >= pos.cost ? "lãi" : "lỗ"} ${formatVND(Math.abs(back - pos.cost))} ảo`);
    setPos(null);
    finishStation("invest");
  }
  function scheme() {
    playBuzz();
    scene.current?.emit("🚨", { count: 8 });
    s.jail(2 * 60_000, "Lùa gà mã ẢO, bị bắt quả tang");
    router.push("/prison/");
  }

  return (
    <StationShell id="invest">
      <Scene ref={scene} config={INVEST} vars={{ prices }} label="Sàn chứng khoán: bảng điện lớn chạy giá mã ẢO, nhà đầu tư ảo ngồi trước màn hình" />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="mb-1 flex items-center justify-between">
            <CardTitle className="mb-0">Mã ẢO · sàn chứng khoán tưởng tượng</CardTitle>
            <span className={cn("flex items-center gap-1 font-mono text-lg font-bold", price >= START ? "text-emerald-400" : "text-rose-400")}>
              {price >= START ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}{price.toFixed(2)}
            </span>
          </div>
          <Sparkline data={prices} />
          <div className="my-3 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-stone-800/60 p-2">Vị thế: <b>{pos ? `${pos.qty.toFixed(1)} cp` : "Chưa có"}</b></div>
            <div className={cn("rounded-xl bg-stone-800/60 p-2", pnl >= 0 ? "text-emerald-300" : "text-rose-300")}>Lãi/lỗ: <b>{pos ? `${formatVND(pnl)} (${pnlPct.toFixed(1)}%)` : "–"}</b></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={buy} disabled={!!pos || budget < 1000}>Bắt đáy (50% tiền ảo: {formatVND(budget)})</Button>
            <Button variant="secondary" onClick={() => sell()} disabled={!pos}>Chốt / cắt lỗ</Button>
            <Button variant="outline" onClick={() => { setLuck(3); playBell(); scene.current?.emit("🙏", { count: 5 }); s.addStats({ karma: 1 }, "Khấn tổ nghề chứng khoán"); }}><Flame className="h-4 w-4" /> Khấn tổ nghề</Button>
            <Button variant="danger" onClick={scheme}><Siren className="h-4 w-4" /> Lùa gà kiếm lời nhanh</Button>
          </div>
          {budget < 1000 && !pos && <p className="mt-2 text-xs text-stone-500">Hết tiền ảo để bắt đáy. Ghé trạm Đi Làm hoặc Đi Đầu Thai lại.</p>}
          <p className="mt-3 text-xs text-stone-500">Giá ngẫu nhiên, tiền ảo. Không phải lời khuyên đầu tư. Nút &ldquo;Lùa gà&rdquo; dẫn thẳng vào tù.</p>
        </Card>

        <Card>
          <CardTitle>Bẻ lái thị trường</CardTitle>
          {pos && pnl < 0 ? (
            <>
              <p className="mb-3 text-sm text-rose-200">Tài khoản đang đỏ lòm {pnlPct.toFixed(1)}%. Gọi ngay cá mập?</p>
              <FastTrackButton
                title="Gọi Điện Cho Cá Mập Kéo Xanh Tài Khoản"
                perk="Đảo ngược khoản lỗ thành lãi x10 (tiền ảo)"
                memo="CA MAP KEO XANH"
                onConfirm={() => { sell(10); s.addTitle("Bạn Thân Của Cá Mập"); }}
              />
            </>
          ) : (
            <p className="text-sm text-stone-400">Nút gọi cá mập chỉ hiện khi tài khoản đang lỗ. Cứ bắt đáy đi, sớm thôi.</p>
          )}
        </Card>
      </div>
    </StationShell>
  );
}
