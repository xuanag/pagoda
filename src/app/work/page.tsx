"use client";

import { useEffect, useRef, useState } from "react";
import { Toilet, EyeOff } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { WORK } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { formatVND } from "@/lib/utils";
import { playCoins } from "@/lib/sound";

const RATE: Record<string, number> = { "Thực tập sinh": 300, "Nhân viên": 800, "Trưởng phòng": 2000, "Giám đốc": 6000, "Phó Tổng": 12000 };

function BossKeySheet({ onClose }: { onClose: () => void }) {
  // looks like a boring spreadsheet; any key or click closes it
  useEffect(() => {
    const k = () => onClose();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <button type="button" onClick={onClose} className="fixed inset-0 z-[70] cursor-default overflow-hidden bg-white text-left font-mono text-[12px] text-stone-800" aria-label="Thoát Boss Key">
      <div className="flex gap-4 border-b bg-emerald-700 px-3 py-1.5 text-white">Book1 - Excel · Bao_cao_doanh_thu_Q4_FINAL_v7.xlsx</div>
      <table className="w-full border-collapse">
        <tbody>
          {Array.from({ length: 40 }, (_, r) => (
            <tr key={r}>
              <td className="w-10 border bg-stone-100 px-1 text-center text-stone-500">{r + 1}</td>
              {Array.from({ length: 8 }, (_, c) => (
                <td key={c} className="border px-2">{r === 0 ? ["Mã", "Khách hàng", "Q1", "Q2", "Q3", "Q4", "Tổng", "Ghi chú"][c] : c === 1 ? `KH-${1000 + r * 7}` : c > 1 && c < 7 ? ((r * 37 + c * 91) % 900 + 100) * 1000 : c === 0 ? r : ""}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </button>
  );
}

export default function WorkPage() {
  const s = useLifeStore();
  const [inToilet, setInToilet] = useState(false);
  const [earned, setEarned] = useState(0);
  const [boss, setBoss] = useState(false);
  const earnedRef = useRef(0);
  const rate = RATE[s.jobTitle] ?? 800;
  const scene = useRef<SceneHandle>(null);

  useEffect(() => {
    if (!inToilet) return;
    const t = setInterval(() => { earnedRef.current += rate; setEarned(earnedRef.current); }, 1000);
    return () => clearInterval(t);
  }, [inToilet, rate]);

  function leaveToilet() {
    setInToilet(false);
    scene.current?.move(null);
    const got = earnedRef.current;
    earnedRef.current = 0; setEarned(0);
    if (got > 0) {
      playCoins();
      scene.current?.emit("💰", { count: Math.min(14, 3 + Math.floor(got / rate / 3)) });
      s.addStats({ money: got, energy: 5, salt: 2 }, `Lương toilet: +${formatVND(got)} ảo`);
      if (got >= rate * 20) finishStation("work");
    }
  }

  function promote() {
    const order = ["Thực tập sinh", "Nhân viên", "Trưởng phòng", "Giám đốc"];
    const i = order.indexOf(s.jobTitle);
    if (i < 0 || i >= order.length - 1) return;
    s.setProfile({ jobTitle: order[i + 1] });
    scene.current?.emit("⬆️", { count: 6 });
    scene.current?.say(`Lên chức ${order[i + 1]} rồi!`);
    s.addStats({ energy: -25, salt: 8 }, `Thăng chức: ${order[i + 1]} (đổi bằng 25% sinh lực)`);
  }

  return (
    <StationShell id="work">
      <Scene ref={scene} config={WORK} label="Văn phòng: đồng nghiệp ảo gõ phím, sếp đi tuần, cửa toilet bên phải" />
      {boss && <BossKeySheet onClose={() => setBoss(false)} />}
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="mb-0">Toilet Salary</CardTitle>
            <Badge className="border-amber-500/40 text-amber-200">{s.jobTitle} · {formatVND(rate)}/giây toilet</Badge>
          </div>
          <p className="mb-4 text-sm text-stone-400">Mỗi giây trong toilet là một giây được trả lương. Ngồi đủ 20 giây để hoàn thành trạm.</p>
          <div className="mb-4 rounded-2xl bg-stone-950 p-6 text-center">
            <div className="text-xs uppercase tracking-widest text-stone-500">Đang kiếm được</div>
            <div className="text-4xl font-extrabold text-yellow-300 tabular-nums">{formatVND(earned)}</div>
            <div className="mt-1 text-sm text-stone-500">{inToilet ? "🚽 Đang \"giải quyết công việc\"…" : "Đang ngồi bàn làm việc"}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            {inToilet ? (
              <Button size="lg" onClick={leaveToilet}>Quay lại bàn làm việc &amp; nhận lương</Button>
            ) : (
              <Button size="lg" onClick={() => { setInToilet(true); scene.current?.move("toilet"); scene.current?.say("Em đi toilet chút nha 🚽"); }}><Toilet className="h-5 w-5" /> Đi toilet (có lương)</Button>
            )}
            <Button variant="secondary" size="lg" onClick={() => { setBoss(true); scene.current?.say("Em đang làm báo cáo ạ!"); }}><EyeOff className="h-5 w-5" /> Boss Key</Button>
            <Button variant="outline" size="lg" onClick={promote} disabled={!["Thực tập sinh", "Nhân viên", "Trưởng phòng"].includes(s.jobTitle) || s.energy < 25}>Cày thăng chức (-25 sinh lực)</Button>
          </div>
        </Card>

        <Card>
          <CardTitle>Đường tắt công sở</CardTitle>
          <p className="mb-3 text-sm text-stone-300">Lương tăng chậm từng đồng? Mua luôn ghế Phó Tổng hoặc nghỉ hưu non tuổi 25.</p>
          <FastTrackButton
            title="Mua ghế Phó Tổng / Gói Nghỉ Hưu Non Tuổi 25"
            perk="+100.000.000đ tài sản ảo, chức Phó Tổng, mở khóa trạm Đi Chữa Lành"
            memo="NGHI HUU NON"
            onConfirm={() => {
              scene.current?.emit("💸", { count: 14 });
              s.addStats({ money: 100_000_000 }, "Nhận gói nghỉ hưu non: +100.000.000đ ảo");
              s.setProfile({ jobTitle: "Phó Tổng" });
              s.grantPerk("healing");
              s.addTitle("Nghỉ Hưu Non Tuổi 25");
              finishStation("work");
            }}
          />
          <p className="mt-3 text-xs text-stone-500">Nhấn phím bất kỳ để thoát màn hình Boss Key.</p>
        </Card>
      </div>
    </StationShell>
  );
}
