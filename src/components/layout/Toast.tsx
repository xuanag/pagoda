"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useUiStore } from "@/store/useUiStore";

export function Toast() {
  const toast = useUiStore((s) => s.toast);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4" role="status" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="max-w-md rounded-2xl border border-amber-400/40 bg-stone-900/95 px-4 py-3 text-center text-sm font-semibold text-amber-100 shadow-xl"
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
