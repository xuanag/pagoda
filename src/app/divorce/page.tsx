"use client";

import { useState, useRef } from "react";
import { Gavel } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { DIVORCE } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { cn, formatVND, pick } from "@/lib/utils";
import { playBuzz, playDing } from "@/lib/sound";

const ASSETS = ["Căn nhà (còn nợ ngân hàng 20 năm)", "Chiếc xe máy", "Quyền nuôi con mèo", "Tài khoản Netflix", "Nồi cơm điện", "Bộ sofa", "Mật khẩu Wi-Fi", "Cây cảnh bonsai", "Bộ sưu tập ly trà sữa", "Quyền giữ nhóm chat gia đình"];
const VERDICTS = [
  "Tòa xử: tài sản này thuộc về người khóc to hơn.",
  "Tòa xử: chia đôi. Mỗi người giữ một nửa.",
  "Tòa xử: thuộc về con mèo, vì con mèo không có ý kiến.",
  "Tòa xử: thuộc về bên ngoại, vì bên ngoại đã có mặt từ sớm.",
];

type Owner = "me" | "them" | "half";
// the court's whim: kept outside the component so render stays pure
function rollOwner(): Owner {
  const r = Math.random();
  return r < 0.35 ? "me" : r < 0.8 ? "them" : "half";
}

export default function DivorcePage() {
  const s = useLifeStore();
  const [split, setSplit] = useState<Record<string, Owner>>({});
  const [verdict, setVerdict] = useState("");
  const left = ASSETS.filter((a) => !split[a]);
  const scene = useRef<SceneHandle>(null);

  function claim(a: string) {
    const owner = rollOwner();
    if (owner === "me") { playDing(); scene.current?.emit("🎉", { count: 5 }); } else { playBuzz(); scene.current?.emit(owner === "half" ? "✂️" : "😤", { count: 4 }); }
    setSplit((x) => ({ ...x, [a]: owner }));
    setVerdict(owner === "half" ? `${a}: ${VERDICTS[1]}` : `${a}: ${owner === "me" ? "về tay bạn." : "về tay người kia."} ${pick(VERDICTS)}`);
  }

  function settle() {
    const half = Math.round(s.money / 2);
    const mine = Object.values(split).filter((o) => o === "me").length;
    s.addStats({ money: -half, salt: 25 - mine * 2, energy: -15 }, `Ly hôn: chia đôi ${formatVND(half * 2)} ảo, giữ được ${mine} món`);
    s.setProfile({ partner: null });
    scene.current?.emit("📄", { count: 6 });
    scene.current?.say("Ký xong rồi, làm lại từ đầu thôi.");
    finishStation("divorce");
  }

  const label: Record<Owner, string> = { me: "Của bạn", them: "Của người kia", half: "Chia đôi" };

  return (
    <StationShell id="divorce">
      <Scene ref={scene} config={DIVORCE} label="Tòa án: thẩm phán ngồi giữa, hai bên tranh chấp, người dự khán ảo ngồi băng ghế" />
      <Card>
        <CardTitle>Chia tài sản tại tòa (hài hước)</CardTitle>
        <p className="mb-3 text-sm text-stone-400">
          {s.partner ? <>Đang làm thủ tục ly hôn với <b className="text-stone-200">{s.partner}</b>.</> : "Bạn chưa có người yêu, nhưng tòa vẫn xử cho vui."} Bấm từng món để tòa phán.
        </p>
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          {ASSETS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => claim(a)}
              disabled={!!split[a]}
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm",
                !split[a] ? "border-stone-700 hover:border-amber-400" : split[a] === "me" ? "border-emerald-500/50 bg-emerald-500/10" : split[a] === "half" ? "border-sky-500/50 bg-sky-500/10" : "border-rose-500/50 bg-rose-500/10",
              )}
            >
              <span>{a}</span>
              <span className="text-xs font-bold text-stone-400">{split[a] ? label[split[a]] : <Gavel className="h-4 w-4" />}</span>
            </button>
          ))}
        </div>
        {verdict && <p className="mb-3 rounded-xl bg-stone-800/70 p-3 text-sm text-stone-200">⚖️ {verdict}</p>}
        <Button onClick={settle} disabled={left.length > 0 || s.completed.includes("divorce")}>
          {left.length ? `Còn ${left.length} món chưa chia` : "Ký đơn, chia đôi tiền ảo và bước tiếp"}
        </Button>
      </Card>
    </StationShell>
  );
}
