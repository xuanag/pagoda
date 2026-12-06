"use client";

import { useState, useRef } from "react";
import { Search, AlertTriangle } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { HOSPITAL } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { cn, pick } from "@/lib/utils";
import { playBuzz } from "@/lib/sound";

const SYMPTOMS = ["Đau đầu", "Mỏi mắt", "Buồn ngủ sau ăn trưa", "Đau lưng", "Hay quên mật khẩu", "Lười đi làm vào thứ Hai", "Thèm trà sữa"];
const VERDICTS = [
  "Bác sĩ Google: 97% bạn mắc \"Hội chứng thứ Hai\". Không có thuốc chữa, chỉ có thứ Sáu.",
  "Bác sĩ Google: triệu chứng khớp với 214 bệnh nan y. Hoảng nhẹ là đúng quy trình.",
  "Bác sĩ Google: thiếu ngủ trầm trọng do lướt Google lúc 2 giờ sáng.",
  "Bác sĩ Google: diễn đàn bảo bạn còn 3 ngày. Diễn đàn đó cũng bảo Trái Đất phẳng.",
  "Bác sĩ Google: bị \"nghiện trà sữa thể nặng\". Phác đồ: giảm đường còn 30%.",
];

export default function HospitalPage() {
  const s = useLifeStore();
  const [picked, setPicked] = useState<string[]>([]);
  const [records, setRecords] = useState<string[]>([]);
  const scene = useRef<SceneHandle>(null);

  function ask() {
    playBuzz();
    scene.current?.say("Google ơi, tôi bị gì vậy?");
    scene.current?.emit("😱", { count: 5 });
    const v = pick(VERDICTS);
    setRecords((r) => [v, ...r].slice(0, 6));
    s.addStats({ energy: -8, salt: 5 }, `Tra Google ${picked.length} triệu chứng, hoảng loạn nhẹ`);
    finishStation("hospital");
  }

  return (
    <StationShell id="hospital">
      <Scene ref={scene} config={HOSPITAL} vars={{ number: 27 + records.length }} label="Phòng chờ bệnh viện: bảng gọi số, y tá ở quầy tiếp nhận, bệnh nhân ảo ngồi chờ" />
      <div className="mb-4 flex gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">
        <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" />
        <p>Trạm này chỉ để đùa. Không phải tư vấn y tế. Nếu có triệu chứng thật, hãy đi khám bác sĩ thật hoặc gọi <b>115</b> khi khẩn cấp.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardTitle>Bác sĩ Google</CardTitle>
          <p className="mb-2 text-sm text-stone-400">Chọn triệu chứng rồi hỏi Google. Kết quả luôn đáng sợ hơn thực tế.</p>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {SYMPTOMS.map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => setPicked((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x]))}
                className={cn("rounded-full border px-3 py-1 text-sm", picked.includes(x) ? "border-sky-400 bg-sky-400/15 text-sky-100" : "border-stone-700 text-stone-300 hover:border-stone-500")}
              >
                {x}
              </button>
            ))}
          </div>
          <Button onClick={ask} disabled={!picked.length}><Search className="h-4 w-4" /> Hỏi Bác sĩ Google</Button>
          {records.length > 0 && (
            <div className="mt-4">
              <div className="mb-1 text-xs font-bold uppercase tracking-widest text-stone-500">Bệnh án (ảo)</div>
              <ul className="grid gap-1.5">
                {records.map((r, i) => <li key={i} className="rounded-xl bg-stone-800/60 p-2.5 text-sm text-stone-200">🩺 {r}</li>)}
              </ul>
            </div>
          )}
        </Card>

        <Card>
          <CardTitle>Cải tử hoàn sinh</CardTitle>
          <p className="mb-3 text-sm text-stone-300">Bác sĩ Google phán bệnh nan y? Xóa sạch bệnh án ảo, bồi bổ nguyên khí trong app.</p>
          <FastTrackButton
            title="Mua Gói Cải Tử Hoàn Sinh / Bồi Bổ Nguyên Khí"
            perk="Xóa sạch bệnh án ảo, sinh lực về 100%"
            memo="CAI TU HOAN SINH"
            onConfirm={() => { scene.current?.emit("✨", { count: 14 }); setRecords([]); s.addStats({ energy: 100, salt: -20 }, "Cải tử hoàn sinh: bệnh án ảo được xóa sạch"); s.addTitle("Người Được Hồi Sinh"); finishStation("hospital"); }}
          />
          {s.titles.includes("Người Được Hồi Sinh") && <Badge className="mt-3 border-emerald-500/40 text-emerald-300">Đã từng cải tử hoàn sinh</Badge>}
        </Card>
      </div>
    </StationShell>
  );
}
