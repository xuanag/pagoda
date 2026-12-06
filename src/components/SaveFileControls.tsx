"use client";

import { useRef } from "react";
import { Download, Upload, RotateCcw } from "lucide-react";
import { useLifeStore, INITIAL, STORE_KEY, type LifeData } from "@/store/useLifeStore";
import { useUiStore } from "@/store/useUiStore";
import { Button } from "@/components/ui/button";

/** Export / import the Life Savefile (.json) to move a life between devices. */
export function SaveFileControls() {
  const fileRef = useRef<HTMLInputElement>(null);
  const importSave = useLifeStore((s) => s.importSave);
  const resetAll = useLifeStore((s) => s.resetAll);
  const showToast = useUiStore((s) => s.showToast);

  function exportSave() {
    const s = useLifeStore.getState();
    const data = Object.fromEntries((Object.keys(INITIAL) as (keyof LifeData)[]).map((k) => [k, s[k]]));
    const blob = new Blob([JSON.stringify({ app: STORE_KEY, exportedAt: new Date().toISOString(), state: data }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `life-savefile-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    try {
      if (f.size > 1_000_000) throw new Error("too big");
      const ok = importSave(JSON.parse(await f.text()));
      showToast(ok ? "Đã nạp Life Savefile" : "File không đúng định dạng Life Savefile");
    } catch {
      showToast("Không đọc được file savefile");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={exportSave}><Download className="h-4 w-4" /> Xuất savefile (.json)</Button>
      <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Nạp savefile</Button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      <Button
        variant="ghost"
        onClick={() => { if (confirm("Xóa toàn bộ dữ liệu kiếp này và bắt đầu lại?")) { resetAll(); showToast("Đã bắt đầu lại từ đầu"); } }}
      >
        <RotateCcw className="h-4 w-4" /> Bắt đầu lại
      </Button>
    </div>
  );
}
