"use client";

import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUiStore, type DonateRequest } from "@/store/useUiStore";
import { cn } from "@/lib/utils";

interface Props extends DonateRequest {
  label?: string;      // button text; defaults to the title
  className?: string;
  disabled?: boolean;
  /** small gold button for a scene's action bar */
  compact?: boolean;
}

/** "Đường Tắt Nhân Phẩm": opens the shared QR modal, runs onConfirm after the visitor says they transferred. */
export function FastTrackButton({ label, className, disabled, compact, ...req }: Props) {
  const openDonate = useUiStore((s) => s.openDonate);
  if (compact) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => openDonate(req)}
        title={req.title}
        className={cn("flex min-h-10 items-center gap-1.5 rounded-xl border border-yellow-200 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 px-3 py-1.5 text-sm font-bold text-stone-950 shadow-[0_0_14px_rgba(251,191,36,.45)] active:scale-95 disabled:opacity-45", className)}
      >
        <Zap className="h-4 w-4" /> {label ?? "Đường tắt"}
      </button>
    );
  }
  return (
    <Button variant="gold" className={cn("h-auto min-h-10 w-full whitespace-normal py-2 text-left", className)} disabled={disabled} onClick={() => openDonate(req)}>
      <Zap className="h-4 w-4 flex-none" />
      <span className="flex-1">{label ?? req.title}</span>
    </Button>
  );
}
