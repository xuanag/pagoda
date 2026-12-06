"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { useLifeStore } from "@/store/useLifeStore";
import { asset, cn } from "@/lib/utils";

/**
 * Runs one of the original apps (Chánh Điện Online / Thánh Đường Online, copied into public/legacy/)
 * as the station's scene. They are served from the same origin, so their merit counter in localStorage
 * (`congduc` / `hoathieng`) is read here and added to the shared karma of the life store.
 * `children` float over the hall (the station's own buttons), in a column on the right so they
 * do not cover the original page's chat box and controls.
 */
export function LegacyFrame({ app, storageKey, title, children }: { app: "temple" | "church"; storageKey: string; title: string; children?: ReactNode }) {
  const syncLegacy = useLifeStore((s) => s.syncLegacy);
  const [big, setBig] = useState(false);
  const [inHall, setInHall] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const read = () => {
      try {
        const n = parseInt(localStorage.getItem(storageKey) ?? "", 10);
        if (Number.isFinite(n) && n >= 0) syncLegacy(app, Math.min(n, 999_999));
      } catch { /* storage blocked */ }
    };
    // same origin: the station buttons only show once the visitor is inside the hall (sign-in page hidden)
    const gate = () => {
      try { const g = frameRef.current?.contentDocument?.getElementById("gate"); setInHall(!!g && g.hidden); } catch { setInHall(true); }
    };
    read(); gate();
    const t = setInterval(() => { read(); gate(); }, 1000);
    addEventListener("storage", read);
    return () => { clearInterval(t); removeEventListener("storage", read); };
  }, [app, storageKey, syncLegacy]);

  return (
    <div className={cn("overflow-hidden bg-black", big ? "fixed inset-0 z-[55]" : "relative mb-4 h-[72dvh] min-h-[480px] rounded-3xl border border-stone-800 sm:h-[80dvh]")}>
      <iframe ref={frameRef} src={asset(`/legacy/${app}/index.html`)} title={title} allow="autoplay" className="block h-full w-full border-0" />
      {/* right side, between the hall's merit board and its offering bar: the chat box lives on the left */}
      <div className="pointer-events-none absolute right-2 top-[62%] z-10 flex -translate-y-1/2 flex-col items-end gap-2">
        {inHall && children}
        <button type="button" onClick={() => setBig((b) => !b)} aria-label={big ? "Thu nhỏ" : "Toàn màn hình"}
          className="pointer-events-auto grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-black/60 text-stone-100 backdrop-blur hover:border-amber-300">
          {big ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

/** Round floating button for the left column over a legacy hall. */
export function SideButton({ label, onClick, children, gold, badge }: { label: string; onClick: () => void; children: ReactNode; gold?: boolean; badge?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} title={label}
      className={cn("pointer-events-auto relative flex min-h-11 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-sm font-semibold backdrop-blur active:scale-95",
        gold ? "border-yellow-200 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-stone-950 shadow-[0_0_14px_rgba(251,191,36,.45)]" : "border-white/20 bg-black/60 text-stone-100 hover:border-amber-300")}>
      {children}<span className="hidden sm:inline">{label}</span>
      {badge != null && <span className="absolute -right-2 -top-2 rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-stone-950">{badge}</span>}
    </button>
  );
}
