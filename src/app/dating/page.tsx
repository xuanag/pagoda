"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, X, ScanSearch } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { DATING } from "@/components/scene/scenes";
import { HudBar, HudButton } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { useLifeStore } from "@/store/useLifeStore";
import { pick } from "@/lib/utils";
import { playBuzz, playDing } from "@/lib/sound";

const NAMES = ["Minh Anh", "Gia Huy", "Thảo Vy", "Đức Thịnh", "Ngọc Hân", "Quốc Bảo", "Khánh Linh", "Hoàng Nam", "Bảo Trâm", "Tuấn Kiệt"];
const BIOS = ["Thích du lịch, cà phê và những điều bình dị", "Gym 6 buổi/tuần, buổi còn lại cũng gym", "Tìm người cùng nuôi mèo", "Đang học thạc sĩ ngành… ngủ", "Yêu là cưới, không yêu cũng cưới", "Nấu ăn ngon, rửa bát dở"];
const RED = ["Vẫn follow người yêu cũ 37 tài khoản", "Mượn tiền từ lần hẹn đầu", "Rep tin nhắn sau 3 ngày", "Gọi mẹ là 'người phụ nữ duy nhất'", "Đang 'tìm hiểu' 5 người", "Hỏi lương trước khi hỏi tên"];
const GREEN = ["Nhắn chúc ngủ ngon đều đặn", "Nhớ ngày sinh nhật bạn", "Biết nói xin lỗi", "Tự giác rửa bát", "Đúng giờ hẹn"];

interface Profile { id: number; name: string; age: number; bio: string; flags: { text: string; red: boolean }[] }

function makeProfile(id: number): Profile {
  const reds = Math.random() < 0.75 ? 1 + Math.floor(Math.random() * 2) : 0;
  const flags = [
    ...Array.from({ length: reds }, () => ({ text: pick(RED), red: true })),
    ...Array.from({ length: 2 - Math.min(reds, 1) }, () => ({ text: pick(GREEN), red: false })),
  ].sort(() => Math.random() - 0.5);
  return { id, name: pick(NAMES), age: 20 + Math.floor(Math.random() * 12), bio: pick(BIOS), flags };
}
const likeOutcome = () => Math.random() < 0.6;

export default function DatingPage() {
  const s = useLifeStore();
  const scene = useRef<SceneHandle>(null);
  const [p, setP] = useState<Profile>(() => makeProfile(1));
  const [scanned, setScanned] = useState(false);

  const next = () => { setP((x) => makeProfile(x.id + 1)); setScanned(false); };

  function like() {
    const red = p.flags.find((f) => f.red);
    if (red) {
      playBuzz();
      scene.current?.emit("🚩", { count: 6 });
      scene.current?.say(`Hóa ra ${p.name}: "${red.text}" 😵`);
      s.addStats({ salt: 6, energy: -5 }, `Quẹt phải ${p.name}… dính Red Flag`);
    } else if (likeOutcome()) {
      playDing(true);
      scene.current?.emit("❤️", { count: 14 });
      scene.current?.say(`Hẹn được ${p.name} rồi! 💕`);
      s.setProfile({ partner: p.name });
      s.addStats({ karma: 10, energy: 10 }, `Tương hợp với ${p.name}!`);
      setTimeout(() => finishStation("dating"), 1200);
    } else {
      playBuzz();
      scene.current?.emit("💔", { count: 4 });
      scene.current?.say(`${p.name} seen không rep…`);
      s.addStats({ salt: 3 }, `${p.name} seen không rep`);
    }
    next();
  }

  return (
    <StationShell id="dating">
      <Scene ref={scene} config={DATING} label="Quán cà phê: các cặp đôi ảo đang hẹn hò, bạn ngồi một mình ở bàn giữa">
        <AnimatePresence mode="wait">
          <motion.div key={p.id} initial={{ opacity: 0, x: 40, rotate: 5 }} animate={{ opacity: 1, x: 0, rotate: 0 }} exit={{ opacity: 0, x: -60, rotate: -6 }}
            className="absolute right-2 top-11 z-10 sm:top-2 w-[min(64%,280px)] rounded-2xl border border-rose-300/40 bg-gradient-to-br from-rose-950/90 to-violet-950/90 p-3 shadow-2xl backdrop-blur">
            <div className="flex items-center gap-2">
              <div className="text-3xl">{p.age % 2 ? "🧑" : "👩"}</div>
              <div><div className="font-extrabold text-stone-50">{p.name}, {p.age}</div><div className="text-xs text-stone-300">{p.bio}</div></div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {p.flags.map((f, i) => (
                <span key={i} className={`rounded-full border px-2 py-0.5 text-[11px] ${scanned ? (f.red ? "border-rose-400 bg-rose-500/25 text-rose-100" : "border-emerald-400 bg-emerald-500/20 text-emerald-100") : "border-white/20 blur-[3px]"}`}>
                  {scanned ? (f.red ? "🚩 " : "✅ ") : ""}{f.text}
                </span>
              ))}
            </div>
            {s.partner && <div className="mt-2 text-[11px] text-emerald-300">Đang hẹn hò với {s.partner} 💕</div>}
          </motion.div>
        </AnimatePresence>
        <HudBar hint="Quét Red Flag trước khi quẹt phải. Tương hợp là hoàn thành trạm">
          <HudButton onClick={next}><X className="h-4 w-4" /> Bỏ qua</HudButton>
          <HudButton onClick={() => { setScanned(true); s.addStats({ energy: -2 }); scene.current?.emit("🔍", { count: 3 }); }} disabled={scanned}><ScanSearch className="h-4 w-4" /> Quét Red Flag</HudButton>
          <HudButton tone="primary" onClick={like}><Heart className="h-4 w-4" /> Quẹt phải</HudButton>
          <FastTrackButton compact label="Bùa yêu" title="Mua Bùa Yêu Cấp Tốc / Bỏ Qua Giai Đoạn Tìm Hiểu" perk="Có người yêu ngay (không Red Flag) + danh hiệu Thoát Ế" memo="BUA YEU"
            onConfirm={() => {
              const partner = pick(NAMES);
              scene.current?.emit("💘", { count: 14 });
              s.setProfile({ partner });
              s.addTitle("Thoát Ế Cấp Tốc");
              s.addStats({ salt: -20, energy: 15 }, `Bùa yêu linh nghiệm: hẹn hò với ${partner}`);
              finishStation("dating");
            }} />
        </HudBar>
      </Scene>
    </StationShell>
  );
}
