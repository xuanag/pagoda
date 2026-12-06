"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { SCHOOL } from "@/components/scene/scenes";
import { HudBar, HudButton, HudPanel } from "@/components/scene/Hud";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { useLifeStore } from "@/store/useLifeStore";
import { cn } from "@/lib/utils";
import { playBuzz, playDing } from "@/lib/sound";

const QUIZ = [
  { q: "Khi cô hỏi \"Ai chưa làm bài tập?\", câu trả lời an toàn nhất:", a: ["Giơ tay thật thà", "Cúi xuống nhặt bút", "\"Bài nào ạ?\"", "Xin ra ngoài"], ok: 1 },
  { q: "Một tiết học dài bao lâu theo cảm nhận học sinh?", a: ["45 phút", "3 tiếng", "Một kiếp người", "Tùy người dạy"], ok: 2 },
  { q: "Đáp án trắc nghiệm hay ra nhất khi bí:", a: ["A", "B", "C", "Theo vibe"], ok: 2 },
  { q: "\"Học thầy không tày học…\"", a: ["bạn", "YouTube", "ChatGPT", "lớp bên"], ok: 0 },
  { q: "Tiếng trống nào nghe hay nhất?", a: ["Vào lớp", "Ra chơi", "Tan trường", "Trường bên"], ok: 2 },
];
const LESSON_SECONDS = 45;

export default function SchoolPage() {
  const s = useLifeStore();
  const scene = useRef<SceneHandle>(null);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState(LESSON_SECONDS);
  const finished = i >= QUIZ.length;
  const over = finished || left <= 0;

  useEffect(() => {
    if (over) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left, over]);

  function answer(k: number) {
    if (picked !== null || over) return;
    setPicked(k);
    const right = k === QUIZ[i].ok;
    if (right) { setScore((x) => x + 1); playDing(); scene.current?.emit("✅", { count: 4 }); }
    else { playBuzz(); scene.current?.emit("❌", { count: 4 }); scene.current?.say("Ơ… sai rồi hả?"); }
    setTimeout(() => {
      setPicked(null);
      const n = i + 1;
      setI(n);
      if (n >= QUIZ.length) {
        const total = score + (right ? 1 : 0);
        s.addStats({ karma: total * 4, energy: -10 }, `Thi trắc nghiệm: ${total}/${QUIZ.length} câu đúng`);
        if (total >= 3) { scene.current?.emit("🎓", { count: 10 }); scene.current?.say("Qua môn rồi!"); setTimeout(() => finishStation("school"), 900); }
        else scene.current?.say("Trượt rồi… thi lại thôi 😭");
      }
    }, 700);
  }

  function retry() { setI(0); setScore(0); setLeft(LESSON_SECONDS); }

  return (
    <StationShell id="school">
      <Scene ref={scene} config={SCHOOL} label="Lớp học: bạn ngồi giữa lớp, cô giáo đứng cạnh bảng đen"
        vars={{ board: over ? (finished ? `Kết quả: ${score}/${QUIZ.length}` : "Hết giờ! Thu bài!") : `Câu ${i + 1}/${QUIZ.length} · còn ${left}s`, sub: `Đúng ${score} câu · cần 3 câu để qua môn` }}>
        {!over ? (
          <HudPanel position="bottom" title={`Câu ${i + 1}/${QUIZ.length} · ${left}s`}>
            <p className="mb-2 text-sm font-semibold">{QUIZ[i].q}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {QUIZ[i].a.map((a, k) => (
                <button key={a} type="button" onClick={() => answer(k)}
                  className={cn("rounded-xl border px-2.5 py-2 text-left text-sm font-medium transition",
                    picked === null ? "border-white/20 bg-white/5 hover:border-amber-300" : k === QUIZ[i].ok ? "border-emerald-400 bg-emerald-500/25" : k === picked ? "border-rose-400 bg-rose-500/25" : "border-white/10 opacity-50")}>
                  {String.fromCharCode(65 + k)}. {a}
                </button>
              ))}
            </div>
          </HudPanel>
        ) : (
          <HudPanel position="bottom">
            <p className="text-center font-bold">{score >= 3 ? "Qua môn! Bố mẹ tạm hài lòng. 🎓" : finished ? `Mới đúng ${score}/${QUIZ.length}. Thi lại nhé!` : "Hết giờ! Thi lại nhé."}</p>
          </HudPanel>
        )}
        <HudBar>
          <HudButton onClick={retry}><RotateCcw className="h-4 w-4" /> Thi lại</HudButton>
          <FastTrackButton compact label="Mua bằng Giỏi" title="Chạy điểm / Mua bằng tốt nghiệp loại Giỏi (Nhảy thẳng sang Đi Làm)" perk="Bằng Giỏi ảo + vào làm ngay chức Giám đốc" memo="BANG GIOI"
            onConfirm={() => {
              scene.current?.emit("🎓", { count: 12 });
              s.addItem("Bằng tốt nghiệp loại Giỏi (ảo)");
              s.setProfile({ jobTitle: "Giám đốc" });
              s.grantPerk("director");
              finishStation("school");
            }} />
        </HudBar>
      </Scene>
      <p className="text-center text-xs text-stone-500">Ngoài đời, bằng giả là vi phạm pháp luật. Ở đây chỉ là trò đùa ảo.</p>
    </StationShell>
  );
}
