"use client";

import { useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { useLifeStore } from "@/store/useLifeStore";
import { Button } from "@/components/ui/button";
import { asset, cn } from "@/lib/utils";

/**
 * Runs one of the original apps (Chánh Điện Online / Thánh Đường Online, copied into public/legacy/)
 * inside the station. They are served from the same origin, so their merit counter in localStorage
 * (`congduc` / `hoathieng`) is read here and added to the shared karma of the life store.
 * Without their chat server (static hosting) they run in their built-in offline mode.
 */
export function LegacyFrame({ app, storageKey, title }: { app: "temple" | "church"; storageKey: string; title: string }) {
  const syncLegacy = useLifeStore((s) => s.syncLegacy);
  const [big, setBig] = useState(false);

  useEffect(() => {
    const read = () => {
      try {
        const n = parseInt(localStorage.getItem(storageKey) ?? "", 10);
        if (Number.isFinite(n) && n >= 0) syncLegacy(app, Math.min(n, 999_999));
      } catch { /* storage blocked */ }
    };
    read();
    const t = setInterval(read, 2000);
    addEventListener("storage", read);
    return () => { clearInterval(t); removeEventListener("storage", read); };
  }, [app, storageKey, syncLegacy]);

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-stone-800 bg-black", big ? "fixed inset-0 z-[55] rounded-none border-0" : "relative")}>
      <div className="flex items-center justify-between gap-2 bg-stone-900 px-3 py-1.5 text-xs text-stone-400">
        <span>{title} · bản gốc chạy ngay trong trạm (điểm tự cộng vào công đức chung)</span>
        <Button size="sm" variant="ghost" onClick={() => setBig((b) => !b)} aria-label={big ? "Thu nhỏ" : "Toàn màn hình"}>
          {big ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </Button>
      </div>
      <iframe
        src={asset(`/legacy/${app}/index.html`)}
        title={title}
        allow="autoplay"
        className={cn("block w-full border-0", big ? "h-[calc(100dvh-36px)]" : "h-[min(78dvh,760px)]")}
      />
    </div>
  );
}
