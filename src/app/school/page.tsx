"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Timer } from "lucide-react";
import { Scene, type SceneHandle } from "@/components/scene/Scene";
import { SCHOOL } from "@/components/scene/scenes";
import { StationShell, finishStation } from "@/components/layout/StationShell";
import { FastTrackButton } from "@/components/payment/FastTrackButton";
import { Card, CardTitle, Progress } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLifeStore } from "@/store/useLifeStore";
import { cn } from "@/lib/utils";
import { playBuzz, playDing } from "@/lib/sound";

const QUIZ = [
  { q: "Khi cô giáo hỏi \"Ai chưa làm bài tập?\", câu trả lời an toàn nhất là:", a: ["Giơ tay thật thà", "Cúi xuống nhặt bút", "Hỏi lại: \"Bài nào ạ?\"", "Xin ra ngoài"], ok: 1 },
  { q: "Một tiết học kéo dài bao lâu theo cảm nhận của học sinh?", a: ["45 phút", "3 tiếng", "Bằng một kiếp người", "Tùy người dạy"], ok: 2 },
  { q: "Đáp án trắc nghiệm hay ra nhất khi bí là:", a: ["A", "B", "C", "Chọn theo vibe"], ok: 2 },
  { q: "\"Học thầy không tày học…\"", a: ["bạn", "YouTube", "ChatGPT", "lớp bên"], ok: 0 },
  { q: "Tiếng trống nào nghe hay nhất?", a: ["Trống vào lớp", "Trống ra chơi", "Trống tan trường", "Trống trường bên"], ok: 2 },
];
const LESSON_SECONDS = 45;   // một "tiết học" thu gọn còn 45 giây

export default function SchoolPage() {
  const s = useLifeStore();
  const router = useRouter();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState(LESSON_SECONDS);
  const finished = i >= QUIZ.length;
  const scene = useRef<SceneHandle>(null);

  useEffect(() => {
    if (finished || left <= 0) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left, finished]);

  function answer(k: number) {
    if (picked !== null || left <= 0) return;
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
        if (total >= 3) finishStation("school");
      }
    }, 700);
  }

  function retry() { setI(0); setScore(0); setLeft(LESSON_SECONDS); }

  return (
    <StationShell id="school">
      <Scene ref={scene} config={SCHOOL} vars={{ board: finished || left <= 0 ? "Thu bài!" : `Câu ${i + 1}/${QUIZ.length} · còn ${left}s`, sub: `Đúng ${score} câu · Cấm quay cóp` }} label="Lớp học: bạn ngồi giữa lớp, cô giáo đứng cạnh bảng đen" />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <CardTitle className="mb-0">Bài kiểm tra 15 phút (thật ra là 45 giây)</CardTitle>
            <span className={cn("flex items-center gap-1 font-mono font-bold tabular-nums", left <= 10 ? "text-rose-400" : "text-stone-200")}><Timer className="h-4 w-4" /> {left}s</span>
          </div>
          <Progress value={(left / LESSON_SECONDS) * 100} className="mb-4" barClassName={left <= 10 ? "bg-rose-500" : "bg-sky-400"} />
          {finished || left <= 0 ? (
            <div className="py-6 text-center">
              <p className="text-lg font-bold text-stone-100">{left <= 0 && !finished ? "Hết giờ! Thu bài!" : `Kết quả: ${score}/${QUIZ.length} câu đúng`}</p>
              <p className="mb-4 text-stone-400">{score >= 3 ? "Qua môn. Bố mẹ tạm hài lòng." : "Chưa qua. Thi lại nhé (hoặc… có đường tắt bên cạnh)."}</p>
              <Button onClick={retry}>Thi lại</Button>
            </div>
          ) : (
            <>
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-stone-500">Câu {i + 1}/{QUIZ.length}</p>
              <p className="mb-3 font-semibold text-stone-100">{QUIZ[i].q}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {QUIZ[i].a.map((a, k) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => answer(k)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left font-medium transition",
                      picked === null ? "border-stone-700 hover:border-amber-400" : k === QUIZ[i].ok ? "border-emerald-500 bg-emerald-500/15" : k === picked ? "border-rose-500 bg-rose-500/15" : "border-stone-800 opacity-60",
                    )}
                  >
                    {String.fromCharCode(65 + k)}. {a}
                  </button>
                ))}
              </div>
            </>
          )}
        </Card>

        <Card>
          <CardTitle>Đường tắt học đường</CardTitle>
          <p className="mb-3 text-sm text-stone-300">Không muốn ngồi đếm từng giây? Có gói nhảy bước thẳng sang Đi Làm, vào làm luôn chức Giám đốc.</p>
          <FastTrackButton
            title="Chạy điểm / Mua bằng tốt nghiệp loại Giỏi"
            label="Chạy điểm / Mua bằng tốt nghiệp loại Giỏi (Nhảy thẳng sang Đi Làm)"
            perk="Bằng Giỏi ảo + vào làm ngay chức Giám đốc"
            memo="BANG GIOI"
            onConfirm={() => {
              scene.current?.emit("🎓", { count: 10 });
              s.addItem("Bằng tốt nghiệp loại Giỏi (ảo)");
              s.setProfile({ jobTitle: "Giám đốc" });
              s.grantPerk("director");
              finishStation("school");
              router.push("/work/");
            }}
          />
          <p className="mt-3 text-xs text-stone-500">Ngoài đời, bằng giả là vi phạm pháp luật. Ở đây chỉ là trò đùa ảo.</p>
        </Card>
      </div>
    </StationShell>
  );
}
