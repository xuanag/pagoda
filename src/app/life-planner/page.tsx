"use client";

import { useEffect } from "react";
import { useHasMounted } from "@/hooks/useHasMounted";
import { LifeRoadmapBuilder } from "@/components/planner/LifeRoadmapBuilder";
import { Card } from "@/components/ui/card";

export default function LifePlannerPage() {
  const mounted = useHasMounted();
  useEffect(() => { document.title = "Lập Kế Hoạch Cuộc Đời · Vòng Đời 14 Trạm"; }, []);
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5">
      <h1 className="text-2xl font-extrabold text-stone-50">Lập Kế Hoạch Cuộc Đời</h1>
      <p className="mb-4 text-stone-400">
        Chọn các trạm muốn đi qua trong kiếp này và sắp xếp thứ tự. Thanh % trên cùng cho biết bạn đã hoàn thành bao nhiêu kế hoạch.
        Một trạm có thể xuất hiện nhiều lần.
      </p>
      {mounted ? <LifeRoadmapBuilder /> : <Card className="h-72 animate-pulse" />}
    </main>
  );
}
