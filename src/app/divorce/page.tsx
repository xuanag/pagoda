"use client";

import { useRef, useState } from "react";
import { Gavel, FileSignature } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { DIVORCE } from "@/components/scene/scenes";
import { HudBar, HudButton, HudPanel } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { useLifeStore } from "@/store/useLifeStore";
import { cn, formatVND, pick } from "@/lib/utils";
import { playBuzz, playDing } from "@/lib/sound";

const ASSETS = ["🏠 Căn nhà (nợ 20 năm)", "🛵 Xe máy", "🐈 Con mèo", "📺 Netflix", "🍚 Nồi cơm điện", "🛋️ Bộ sofa", "📶 Mật khẩu Wi-Fi", "🌳 Cây bonsai"];
const VERDICTS = ["Tòa xử: thuộc về người khóc to hơn.", "Tòa xử: thuộc về con mèo, vì nó không có ý kiến.", "Tòa xử: thuộc về bên ngoại, có mặt từ sớm.", "Tòa xử: ai giữ hóa đơn thì người đó thắng."];

type Owner = "me" | "them" | "half";
// the court's whim: kept outside the component so render stays pure
function rollOwner(): Owner {
  const r = Math.random();
  return r < 0.35 ? "me" : r < 0.8 ? "them" : "half";
}
const LABEL: Record<Owner, string> = { me: "Của bạn", them: "Người kia", half: "Chia đôi" };

export default function DivorcePage() {
  const s = useLifeStore();
  const scene = useRef<SceneHandle>(null);
  const [split, setSplit] = useState<Record<string, Owner>>({});
  const left = ASSETS.filter((a) => !split[a]);

  function claim(a: string) {
    if (split[a]) return;
    const owner = rollOwner();
    setSplit((x) => ({ ...x, [a]: owner }));
    if (owner === "me") { playDing(); scene.current?.emit("🎉", { count: 5 }); scene.current?.say(`${a} về tay tôi!`); }
    else { playBuzz(); scene.current?.emit(owner === "half" ? "✂️" : "😤", { count: 4 }); scene.current?.say(owner === "half" ? `${a}: chia đôi…` : `${a}: ${pick(VERDICTS)}`); }
  }

  function settle() {
    const half = Math.round(s.money / 2);
    const mine = Object.values(split).filter((o) => o === "me").length;
    s.addStats({ money: -half, salt: 25 - mine * 2, energy: -15 }, `Ly hôn: chia đôi ${formatVND(half * 2)} ảo, giữ được ${mine} món`);
    s.setProfile({ partner: null });
    scene.current?.emit("📄", { count: 6 });
    scene.current?.say("Ký xong rồi, làm lại từ đầu thôi.");
    setTimeout(() => finishStation("divorce"), 1200);
  }

  return (
    <StationShell id="divorce">
      <Scene ref={scene} config={DIVORCE} label="Tòa án: thẩm phán ngồi giữa, hai bên tranh chấp, người dự khán ảo ngồi băng ghế">
        <HudPanel position="bottom" title={s.partner ? `Chia tài sản với ${s.partner}` : "Chia tài sản (tòa xử cho vui)"}>
          <div className="grid grid-cols-2 gap-1.5">
            {ASSETS.map((a) => (
              <button key={a} type="button" onClick={() => claim(a)} disabled={!!split[a]}
                className={cn("flex items-center justify-between gap-1 rounded-xl border px-2 py-1.5 text-left text-xs",
                  !split[a] ? "border-white/20 bg-white/5 hover:border-amber-300" : split[a] === "me" ? "border-emerald-400/60 bg-emerald-500/20" : split[a] === "half" ? "border-sky-400/60 bg-sky-500/20" : "border-rose-400/60 bg-rose-500/20")}>
                <span className="truncate">{a}</span>
                <span className="flex-none text-[10px] font-bold text-stone-300">{split[a] ? LABEL[split[a]] : <Gavel className="h-3.5 w-3.5" />}</span>
              </button>
            ))}
          </div>
        </HudPanel>
        <HudBar hint={left.length ? `Bấm từng món để tòa phán · còn ${left.length} món` : "Chia xong. Ký đơn để kết thúc"}>
          <HudButton tone="primary" onClick={settle} disabled={left.length > 0 || s.completed.includes("divorce")}><FileSignature className="h-4 w-4" /> Ký đơn &amp; chia đôi tiền ảo</HudButton>
        </HudBar>
      </Scene>
    </StationShell>
  );
}
