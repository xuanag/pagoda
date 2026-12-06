"use client";

import type { ReactNode, ButtonHTMLAttributes } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Action bar along the bottom of a scene (like the offering bar of the original Chánh điện). */
export function HudBar({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-2 pb-2 pt-10">
      {hint && <div className="mb-1.5 text-center text-xs font-medium text-stone-200 drop-shadow">{hint}</div>}
      <div className="pointer-events-auto flex flex-wrap items-stretch justify-center gap-1.5">{children}</div>
    </div>
  );
}

export function HudButton({ className, active, tone = "default", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; tone?: "default" | "primary" | "danger" }) {
  return (
    <button
      type="button"
      className={cn(
        "flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold backdrop-blur transition active:scale-95 disabled:pointer-events-none disabled:opacity-45",
        tone === "primary" ? "border-amber-300 bg-amber-400 text-stone-950 hover:bg-amber-300"
          : tone === "danger" ? "border-rose-400/70 bg-rose-600/85 text-white hover:bg-rose-500"
          : active ? "border-amber-300 bg-amber-400/25 text-amber-100" : "border-white/20 bg-black/55 text-stone-100 hover:border-amber-300",
        className,
      )}
      {...props}
    />
  );
}

const POS = {
  center: "left-1/2 top-[12%] w-[min(94%,440px)] -translate-x-1/2",
  "top-right": "right-2 top-2 w-[min(62%,280px)]",
  "top-left": "left-2 top-11 w-[min(62%,280px)]",
  bottom: "inset-x-2 bottom-[92px] mx-auto w-auto max-w-[480px]",
} as const;

/** Floating card on top of a scene. */
export function HudPanel({ children, title, onClose, position = "center", className }: { children: ReactNode; title?: ReactNode; onClose?: () => void; position?: keyof typeof POS; className?: string }) {
  return (
    <div className={cn("pointer-events-auto absolute z-20 max-h-[70%] overflow-y-auto rounded-2xl border border-white/15 bg-stone-950/88 p-3 text-stone-100 shadow-2xl backdrop-blur-md", POS[position], className)}>
      {(title || onClose) && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="text-sm font-bold text-amber-200">{title}</div>
          {onClose && <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-1 text-stone-400 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>}
        </div>
      )}
      {children}
    </div>
  );
}
