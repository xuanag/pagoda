"use client";

import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUiStore, type DonateRequest } from "@/store/useUiStore";
import { cn } from "@/lib/utils";

interface Props extends DonateRequest {
  label?: string;      // button text; defaults to the title
  className?: string;
  disabled?: boolean;
}

/** "Đường Tắt Nhân Phẩm": opens the shared QR modal, runs onConfirm after the visitor says they transferred. */
export function FastTrackButton({ label, className, disabled, ...req }: Props) {
  const openDonate = useUiStore((s) => s.openDonate);
  return (
    <Button variant="gold" className={cn("h-auto min-h-10 w-full whitespace-normal py-2 text-left", className)} disabled={disabled} onClick={() => openDonate(req)}>
      <Zap className="h-4 w-4 flex-none" />
      <span className="flex-1">{label ?? req.title}</span>
    </Button>
  );
}
