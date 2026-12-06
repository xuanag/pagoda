import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Public file URL, prefixed with the base path when the site is served from a sub-path (GitHub Pages). */
export function asset(path: string) {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}

export function formatVND(n: number) {
  return `${Math.round(n).toLocaleString("vi-VN")}đ`;
}

/** 1.250.000 → "1,3 tr", for tight spots such as the header. */
export function compactVND(n: number) {
  const a = Math.abs(n), sign = n < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}${(a / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tỷ`;
  if (a >= 1e6) return `${sign}${(a / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr`;
  if (a >= 1e3) return `${sign}${(a / 1e3).toLocaleString("vi-VN", { maximumFractionDigits: 0 })}k`;
  return `${sign}${a}đ`;
}

/** Bank transfer memo: no diacritics, upper case, short. */
export function toMemo(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, 30);
}

export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const t = document.createElement("textarea");
      t.value = text;
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand("copy");
      t.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
