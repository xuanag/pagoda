"use client";

import { useRef, useState } from "react";
import { Search } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { HOSPITAL } from "@/components/scene/scenes";
import { HudBar, HudButton, HudPanel } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { useLifeStore } from "@/store/useLifeStore";
import { cn, pick } from "@/lib/utils";
import { playBuzz } from "@/lib/sound";

const SYMPTOMS = ["Đau đầu", "Mỏi mắt", "Buồn ngủ sau ăn trưa", "Đau lưng", "Hay quên mật khẩu", "Lười đi làm thứ Hai", "Thèm trà sữa"];
const VERDICTS = [
  "97% bạn mắc \"Hội chứng thứ Hai\". Không có thuốc, chỉ có thứ Sáu.",
  "Triệu chứng khớp với 214 bệnh nan y. Hoảng nhẹ là đúng quy trình.",
  "Thiếu ngủ trầm trọng do lướt Google lúc 2 giờ sáng.",
  "Diễn đàn bảo bạn còn 3 ngày. Diễn đàn đó cũng bảo Trái Đất phẳng.",
  "\"Nghiện trà sữa thể nặng\". Phác đồ: giảm đường còn 30%.",
];

export default function HospitalPage() {
  const s = useLifeStore();
  const scene = useRef<SceneHandle>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<string | null>(null);
  const [asked, setAsked] = useState(0);

  function ask() {
    playBuzz();
    const v = pick(VERDICTS);
    setVerdict(v);
    setAsked((n) => n + 1);
    scene.current?.say("Google ơi, tôi bị gì vậy?");
    scene.current?.emit("😱", { count: 5 });
    s.addStats({ energy: -8, salt: 5 }, `Tra Google ${picked.length} triệu chứng, hoảng loạn nhẹ`);
    setTimeout(() => finishStation("hospital"), 2200);
  }

  return (
    <StationShell id="hospital">
      <Scene ref={scene} config={HOSPITAL} label="Phòng chờ bệnh viện: bảng gọi số, y tá ở quầy tiếp nhận, bệnh nhân ảo ngồi chờ" vars={{ number: 27 + asked }}>
        <HudPanel position="bottom" title="Bác sĩ Google · chọn triệu chứng">
          <div className="mb-2 flex flex-wrap gap-1">
            {SYMPTOMS.map((x) => (
              <button key={x} type="button" onClick={() => setPicked((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x]))}
                className={cn("rounded-full border px-2.5 py-1 text-xs", picked.includes(x) ? "border-sky-300 bg-sky-400/25 text-sky-50" : "border-white/20 text-stone-200 hover:border-white/40")}>
                {x}
              </button>
            ))}
          </div>
          {verdict && <p className="rounded-xl bg-rose-500/15 p-2 text-sm text-rose-100">🩺 Bác sĩ Google: {verdict}</p>}
          <p className="mt-1 text-[11px] text-amber-200/80">Chỉ để đùa, không phải tư vấn y tế. Có triệu chứng thật hãy đi khám, khẩn cấp gọi 115.</p>
        </HudPanel>
        <HudBar>
          <HudButton tone="primary" onClick={ask} disabled={!picked.length}><Search className="h-4 w-4" /> Hỏi Bác sĩ Google</HudButton>
          <FastTrackButton compact label="Cải tử hoàn sinh" title="Mua Gói Cải Tử Hoàn Sinh / Bồi Bổ Nguyên Khí" perk="Xóa sạch bệnh án ảo, sinh lực về 100%" memo="CAI TU HOAN SINH"
            onConfirm={() => { scene.current?.emit("✨", { count: 14 }); setVerdict(null); s.addStats({ energy: 100, salt: -20 }, "Cải tử hoàn sinh: bệnh án ảo được xóa sạch"); s.addTitle("Người Được Hồi Sinh"); finishStation("hospital"); }} />
        </HudBar>
      </Scene>
    </StationShell>
  );
}
