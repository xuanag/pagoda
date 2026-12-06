import { create } from "zustand";

export interface DonateRequest {
  title: string;               // "Nộp Tiền Bảo Lãnh Tại Ngoại"
  perk: string;                // what the visitor gets in the app after confirming
  memo: string;                // suggested transfer memo (diacritics are stripped)
  amounts?: number[];          // suggested amounts in VND; "Tùy tâm" is always offered
  onConfirm?: () => void;
}

interface UiState {
  donate: DonateRequest | null;
  openDonate: (r: DonateRequest) => void;
  closeDonate: () => void;
  toast: { id: number; text: string } | null;
  showToast: (text: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useUiStore = create<UiState>()((set) => ({
  donate: null,
  openDonate: (r) => set({ donate: r }),
  closeDonate: () => set({ donate: null }),
  toast: null,
  showToast: (text) => {
    clearTimeout(toastTimer);
    set({ toast: { id: Date.now(), text } });
    toastTimer = setTimeout(() => set({ toast: null }), 3800);
  },
}));
