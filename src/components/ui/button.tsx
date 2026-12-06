import * as React from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  default: "bg-amber-500 text-stone-950 hover:bg-amber-400",
  secondary: "bg-stone-800 text-stone-100 hover:bg-stone-700 border border-stone-700",
  outline: "border border-amber-500/50 text-amber-200 hover:bg-amber-500/10",
  ghost: "text-stone-200 hover:bg-stone-800",
  danger: "bg-rose-600 text-white hover:bg-rose-500",
  // the "Đường Tắt Nhân Phẩm" fast-track look
  gold: "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-stone-950 shadow-[0_0_18px_rgba(251,191,36,.35)] hover:brightness-110",
} as const;

const SIZES = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
  icon: "h-10 w-10",
} as const;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "default", size = "md", type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold transition",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300",
        "disabled:pointer-events-none disabled:opacity-50 active:scale-[.98]",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});
