"use client";

import { useState, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, X, ScanSearch } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { DATING } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { pick } from "@/lib/utils";
import { playBuzz, playDing } from "@/lib/sound";

const NAMES = ["Minh Anh", "Gia Huy", "Thảo Vy", "Đức Thịnh", "Ngọc Hân", "Quốc Bảo", "Khánh Linh", "Hoàng Nam", "Bảo Trâm", "Tuấn Kiệt"];
const BIOS = ["Thích du lịch, cà phê và những điều bình dị", "Gym 6 buổi/tuần, buổi còn lại cũng gym", "Tìm người cùng nuôi mèo", "Đang học thạc sĩ ngành… ngủ", "Yêu là cưới, không yêu cũng cưới", "Nấu ăn ngon, rửa bát dở"];
const RED = ["Vẫn còn follow người yêu cũ 37 tài khoản", "Mượn tiền từ lần hẹn đầu", "Rep tin nhắn sau 3 ngày 'bận quá'", "Gọi mẹ là 'người phụ nữ duy nhất'", "Đang 'tìm hiểu' 5 người cùng lúc", "Hỏi lương trước khi hỏi tên"];
const GREEN = ["Nhắn chúc ngủ ngon đều đặn", "Nhớ ngày sinh nhật bạn", "Biết nói xin lỗi", "Tự giác rửa bát", "Đúng giờ hẹn"];

interface Profile { id: number; name: string; age: number; bio: string; flags: { text: string; red: boolean }[] }

function makeProfile(id: number): Profile {
  const reds = Math.random() < 0.75 ? 1 + Math.floor(Math.random() * 2) : 0;   // most profiles hide red flags
  const flags = [
    ...Array.from({ length: reds }, () => ({ text: pick(RED), red: true })),
    ...Array.from({ length: 2 - Math.min(reds, 1) }, () => ({ text: pick(GREEN), red: false })),
  ].sort(() => Math.random() - 0.5);
  return { id, name: pick(NAMES), age: 20 + Math.floor(Math.random() * 12), bio: pick(BIOS), flags };
}

export default function DatingPage() {
  const s = useLifeStore();
  const [p, setP] = useState<Profile>(() => makeProfile(1));
  const [scanned, setScanned] = useState(false);
  const [msg, setMsg] = useState("");
  const scene = useRef<SceneHandle>(null);

  const next = () => { setP((x) => makeProfile(x.id + 1)); setScanned(false); };

  function like() {
    const red = p.flags.some((f) => f.red);
    if (red) {
      playBuzz();
      scene.current?.emit("🚩", { count: 6 });
      s.addStats({ salt: 6, energy: -5 }, `Quẹt phải ${p.name}… dính Red Flag`);
      setMsg(`${p.name} hóa ra có Red Flag: "${p.flags.find((f) => f.red)!.text}". Độ mặn tăng.`);
    } else if (Math.random() < 0.6) {
      playDing(true);
      scene.current?.emit("❤️", { count: 14 });
      scene.current?.say(`Hẹn được ${p.name} rồi! 💕`);
      s.setProfile({ partner: p.name });
      s.addStats({ karma: 10, energy: 10 }, `Tương hợp với ${p.name}!`);
      setMsg(`Tương hợp! ${p.name} đã nhận lời đi cà phê. Bạn đã có người yêu.`);
      finishStation("dating");
    } else {
      playBuzz();
      scene.current?.emit("💔", { count: 4 });
      s.addStats({ salt: 3 }, `${p.name} seen không rep`);
      setMsg(`${p.name} đã xem và… không trả lời.`);
    }
    next();
  }

  return (
    <StationShell id="dating">
      <Scene ref={scene} config={DATING} label="Quán cà phê: các cặp đôi ảo đang hẹn hò, bạn ngồi một mình ở bàn giữa" />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardTitle>Quẹt hồ sơ</CardTitle>
          {s.partner && <p className="mb-2 text-sm text-emerald-300">Đang hẹn hò với <b>{s.partner}</b> 💕</p>}
          <AnimatePresence mode="wait">
            <motion.div
              key={p.id}
              initial={{ opacity: 0, x: 40, rotate: 4 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              exit={{ opacity: 0, x: -40, rotate: -4 }}
              className="mb-3 rounded-2xl bg-gradient-to-br from-rose-500/20 to-violet-500/20 p-5"
            >
              <div className="mb-1 text-4xl">{p.age % 2 ? "🧑" : "👩"}</div>
              <div className="text-xl font-extrabold text-stone-50">{p.name}, {p.age}</div>
              <div className="mb-3 text-stone-300">{p.bio}</div>
              <div className="flex flex-wrap gap-1.5">
                {p.flags.map((f, i) => (
                  <Badge key={i} className={scanned ? (f.red ? "border-rose-500 bg-rose-500/20 text-rose-200" : "border-emerald-500 bg-emerald-500/15 text-emerald-200") : "blur-sm"}>
                    {scanned ? (f.red ? "🚩 " : "✅ ") : ""}{f.text}
                  </Badge>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={next}><X className="h-4 w-4" /> Bỏ qua</Button>
            <Button variant="outline" onClick={() => { setScanned(true); s.addStats({ energy: -2 }); scene.current?.emit("🔍", { count: 3 }); }} disabled={scanned}><ScanSearch className="h-4 w-4" /> Quét Red Flag (-2 sinh lực)</Button>
            <Button onClick={like}><Heart className="h-4 w-4" /> Quẹt phải</Button>
          </div>
          {msg && <p className="mt-3 rounded-xl bg-stone-800/70 p-3 text-sm text-stone-200">{msg}</p>}
        </Card>

        <Card>
          <CardTitle>Bùa thoát ế</CardTitle>
          <p className="mb-3 text-sm text-stone-300">Quẹt mãi toàn Red Flag? Bỏ qua giai đoạn tìm hiểu, có người yêu ngay và mở đường sang kịch bản Đám Cưới.</p>
          <FastTrackButton
            title="Mua Bùa Yêu Cấp Tốc / Bỏ Qua Giai Đoạn Tìm Hiểu"
            perk="Có người yêu ngay (không Red Flag) + danh hiệu Thoát Ế"
            memo="BUA YEU"
            onConfirm={() => {
              const partner = pick(NAMES);
              scene.current?.emit("💘", { count: 14 });
              s.setProfile({ partner });
              s.addTitle("Thoát Ế Cấp Tốc");
              s.addStats({ salt: -20, energy: 15 }, `Bùa yêu linh nghiệm: hẹn hò với ${partner}`);
              finishStation("dating");
            }}
          />
        </Card>
      </div>
    </StationShell>
  );
}
