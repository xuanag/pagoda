"use client";

import Link from "next/link";
import { Clock, ScrollText, Crown, ArrowRight } from "lucide-react";
import { STATIONS, stationById, type StationId } from "@/lib/stations";
import { useLifeStore } from "@/store/useLifeStore";
import { useHasMounted } from "@/hooks/useHasMounted";
import { Card, CardTitle, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LifeRoadmapBuilder } from "@/components/planner/LifeRoadmapBuilder";
import { SaveFileControls } from "@/components/SaveFileControls";
import { cn } from "@/lib/utils";

// what to do at this hour of the day
function suggestion(h: number): { text: string; id: StationId } {
  if (h >= 5 && h < 8) return { text: "Sáng sớm tĩnh lặng: ghé chùa gõ mõ vài tiếng cho tâm an.", id: "temple" };
  if (h >= 8 && h < 11) return { text: "Giờ hành chính: Đi Làm. Nhớ đi toilet đúng lúc để tối ưu lương.", id: "work" };
  if (h >= 11 && h < 13) return { text: "Trưa rồi: chợp mắt một chu kỳ ngắn ở trạm Đi Ngủ.", id: "sleep" };
  if (h >= 13 && h < 17) return { text: "Chiều: thị trường ảo đang mở cửa, thử Đi Bắt Đáy (nhớ khấn tổ nghề).", id: "invest" };
  if (h >= 17 && h < 20) return { text: "Chiều tối: giờ vàng Đi Tán Tỉnh, soi Red Flag cho kỹ.", id: "dating" };
  if (h >= 20 && h < 23) return { text: "Tối muộn: Đi Chữa Lành, nghe mưa rừng và thở chậm.", id: "healing" };
  return { text: "Khuya lắm rồi: Đi Ngủ ngay, sinh lực đang kêu cứu.", id: "sleep" };
}

export default function Dashboard() {
  const mounted = useHasMounted();
  const s = useLifeStore();

  if (!mounted) return <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5"><Card className="h-72 animate-pulse" /></main>;

  const tip = suggestion(new Date().getHours());
  const tipSt = stationById(tip.id);
  const next = s.roadmap.find((id) => !s.completed.includes(id));

  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-4 px-4 py-5">
      <section className="rounded-3xl border border-amber-500/20 bg-gradient-to-br from-amber-500/10 via-stone-900 to-violet-500/10 p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
          Kiếp thứ {s.lives} {s.origin && <Badge>Xuất thân: {s.origin}</Badge>} {s.jobTitle && <Badge>{s.jobTitle}</Badge>}
        </div>
        <h1 className="mt-1 text-3xl font-extrabold text-stone-50">Hệ Sinh Thái Vòng Đời 14 Trạm</h1>
        <p className="mt-1 max-w-2xl text-stone-300">Lập kế hoạch kiếp này, đi qua từng trạm từ Đầu Thai tới Suất Chôn. Mệt quá thì có Đường Tắt Nhân Phẩm. Mọi thứ đều ảo và lưu trên máy bạn.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {next ? (
            <Link href={stationById(next).href}><Button size="lg">Tiếp tục: {stationById(next).name} <ArrowRight className="h-4 w-4" /></Button></Link>
          ) : s.roadmap.length ? (
            <Link href="/burial/"><Button size="lg">Kế hoạch đã xong 100%. Khép lại kiếp này?</Button></Link>
          ) : (
            <Link href="/reincarnation/"><Button size="lg">Bắt đầu: Đi Đầu Thai <ArrowRight className="h-4 w-4" /></Button></Link>
          )}
        </div>
      </section>

      <Card className="flex flex-wrap items-center gap-3 border-sky-500/20">
        <Clock className="h-6 w-6 text-sky-300" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-widest text-sky-300">Gợi ý theo giờ</div>
          <p className="text-stone-200">{tip.text}</p>
        </div>
        <Link href={tipSt.href}><Button variant="outline">{tipSt.name}</Button></Link>
      </Card>

      <section>
        <h2 className="mb-2 text-lg font-bold text-stone-100">Lập Kế Hoạch Cuộc Đời</h2>
        <LifeRoadmapBuilder compact />
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold text-stone-100">14 Trạm Vòng Đời</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {STATIONS.map((st) => {
            const Icon = st.icon, done = s.completed.includes(st.id);
            return (
              <Link key={st.id} href={st.href} className={cn("group rounded-2xl border bg-stone-900/70 p-3 transition hover:border-amber-400", done ? "border-emerald-500/40" : "border-stone-800")}>
                <div className="mb-1 flex items-center justify-between">
                  <Icon className="h-5 w-5 text-amber-300" />
                  <span className="text-xs font-bold text-stone-500">{done ? "✓" : String(st.no).padStart(2, "0")}</span>
                </div>
                <div className="font-bold text-stone-100">{st.name}</div>
                <div className="text-xs text-stone-400">{st.tagline}</div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle className="flex items-center gap-2"><ScrollText className="h-4 w-4" /> Dòng thời gian kiếp này</CardTitle>
          {s.timeline.length === 0 ? (
            <p className="text-sm text-stone-400">Chưa có sự kiện nào. Hãy bắt đầu từ trạm Đi Đầu Thai.</p>
          ) : (
            <ol className="grid max-h-80 gap-1.5 overflow-y-auto pr-1">
              {s.timeline.slice(0, 30).map((e, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span className="w-12 flex-none text-xs text-stone-500 tabular-nums">{new Date(e.ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>
                  <span className="text-stone-200">{e.text}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card>
          <CardTitle className="flex items-center gap-2"><Crown className="h-4 w-4" /> Danh hiệu &amp; vật phẩm</CardTitle>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {s.titles.length ? s.titles.map((t) => <Badge key={t} className="border-amber-500/40 text-amber-200">{t}</Badge>) : <span className="text-sm text-stone-400">Chưa có danh hiệu.</span>}
          </div>
          <div className="mb-4 flex flex-wrap gap-1.5">
            {s.items.length ? s.items.map((t, i) => <Badge key={`${t}-${i}`}>{t}</Badge>) : <span className="text-sm text-stone-400">Túi đồ trống.</span>}
          </div>
          <CardTitle>Life Savefile</CardTitle>
          <p className="mb-2 text-sm text-stone-400">Dữ liệu lưu trong trình duyệt này. Xuất file .json để mang sang máy khác.</p>
          <SaveFileControls />
        </Card>
      </div>
    </main>
  );
}
