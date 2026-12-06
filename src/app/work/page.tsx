"use client";

import { useEffect, useRef, useState } from "react";
import { Toilet, EyeOff, ArrowUpCircle, Briefcase } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { WORK } from "@/components/scene/scenes";
import { HudBar, HudButton } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { useLifeStore } from "@/store/useLifeStore";
import { formatVND } from "@/lib/utils";
import { playCoins } from "@/lib/sound";

const RATE: Record<string, number> = { "Thực tập sinh": 300, "Nhân viên": 800, "Trưởng phòng": 2000, "Giám đốc": 6000, "Phó Tổng": 12000 };
const ORDER = ["Thực tập sinh", "Nhân viên", "Trưởng phòng", "Giám đốc"];
const GOAL_SECONDS = 20;

function BossKeySheet({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const k = () => onClose();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <button type="button" onClick={onClose} className="fixed inset-0 z-[70] cursor-default overflow-hidden bg-white text-left font-mono text-[12px] text-stone-800" aria-label="Thoát Boss Key">
      <div className="border-b bg-emerald-700 px-3 py-1.5 text-white">Book1 - Excel · Bao_cao_doanh_thu_Q4_FINAL_v7.xlsx</div>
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
  const scene = useRef<SceneHandle>(null);
  const [inToilet, setInToilet] = useState(false);
  const [secs, setSecs] = useState(0);
  const [boss, setBoss] = useState(false);
  const rate = RATE[s.jobTitle] ?? 800;

  useEffect(() => {
    if (!inToilet) return;
    const t = setInterval(() => setSecs((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [inToilet]);

  function goToilet() { setSecs(0); setInToilet(true); scene.current?.move("toilet"); scene.current?.say("Em đi toilet chút nha 🚽"); }
  function back() {
    setInToilet(false);
    scene.current?.move(null);
    const got = secs * rate;
    if (got > 0) {
      playCoins();
      scene.current?.emit("💰", { count: Math.min(14, 3 + Math.floor(secs / 3)) });
      s.addStats({ money: got, energy: 5, salt: 2 }, `Lương toilet: +${formatVND(got)} ảo`);
      if (secs >= GOAL_SECONDS) setTimeout(() => finishStation("work"), 900);
      else scene.current?.say(`Mới ${secs}s, lần sau ngồi lâu hơn (cần ${GOAL_SECONDS}s)`);
    }
    setSecs(0);
  }
  function promote() {
    const i = ORDER.indexOf(s.jobTitle);
    if (i < 0 || i >= ORDER.length - 1) return;
    s.setProfile({ jobTitle: ORDER[i + 1] });
    s.addStats({ energy: -25, salt: 8 }, `Thăng chức: ${ORDER[i + 1]} (đổi bằng 25% sinh lực)`);
    scene.current?.emit("⬆️", { count: 6 });
    scene.current?.say(`Lên chức ${ORDER[i + 1]} rồi!`);
  }

  return (
    <StationShell id="work">
      {boss && <BossKeySheet onClose={() => setBoss(false)} />}
      <Scene ref={scene} config={WORK} label="Văn phòng: đồng nghiệp ảo gõ phím, sếp đi tuần, cửa toilet bên phải">
        <div className="pointer-events-none absolute right-2 top-11 z-10 sm:top-2 rounded-2xl border border-white/15 bg-black/65 px-3 py-2 text-right backdrop-blur">
          <div className="flex items-center justify-end gap-1 text-[11px] text-stone-300"><Briefcase className="h-3 w-3" /> {s.jobTitle} · {formatVND(rate)}/giây toilet</div>
          <div className="text-2xl font-extrabold text-yellow-300 tabular-nums">{formatVND(secs * rate)}</div>
          <div className="text-[11px] text-stone-400">{inToilet ? `🚽 ${secs}/${GOAL_SECONDS} giây` : "Đang ngồi bàn"}</div>
        </div>
        <HudBar hint={inToilet ? "Ngồi đủ 20 giây rồi quay lại để nhận lương và hoàn thành trạm" : "Mỗi giây trong toilet là một giây có lương"}>
          {inToilet ? (
            <HudButton tone="primary" onClick={back}>Về bàn &amp; nhận lương</HudButton>
          ) : (
            <HudButton tone="primary" onClick={goToilet}><Toilet className="h-4 w-4" /> Đi toilet</HudButton>
          )}
          <HudButton onClick={() => { setBoss(true); scene.current?.say("Em đang làm báo cáo ạ!"); }}><EyeOff className="h-4 w-4" /> Boss Key</HudButton>
          <HudButton onClick={promote} disabled={ORDER.indexOf(s.jobTitle) < 0 || ORDER.indexOf(s.jobTitle) >= ORDER.length - 1 || s.energy < 25}><ArrowUpCircle className="h-4 w-4" /> Thăng chức</HudButton>
          <FastTrackButton compact label="Nghỉ hưu non" title="Mua ghế Phó Tổng / Gói Nghỉ Hưu Non Tuổi 25" perk="+100.000.000đ tài sản ảo, chức Phó Tổng, mở khóa trạm Đi Chữa Lành" memo="NGHI HUU NON"
            onConfirm={() => {
              scene.current?.emit("💸", { count: 14 });
              s.addStats({ money: 100_000_000 }, "Nhận gói nghỉ hưu non: +100.000.000đ ảo");
              s.setProfile({ jobTitle: "Phó Tổng" });
              s.grantPerk("healing");
              s.addTitle("Nghỉ Hưu Non Tuổi 25");
              finishStation("work");
            }} />
        </HudBar>
      </Scene>
    </StationShell>
  );
}
