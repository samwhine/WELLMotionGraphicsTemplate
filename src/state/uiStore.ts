import { create } from "zustand";

export type ToastTone = "info" | "success" | "error";

interface UiState {
  toast: { id: number; text: string; tone: ToastTone } | null;
  showToast: (text: string, tone?: ToastTone) => void;
  dismissToast: () => void;
}

let toastSeq = 0;
let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useUiStore = create<UiState>((set) => ({
  toast: null,
  showToast: (text, tone = "info") => {
    if (toastTimer) clearTimeout(toastTimer);
    toastSeq += 1;
    const id = toastSeq;
    set({ toast: { id, text, tone } });
    toastTimer = setTimeout(() => {
      if (useUiStore.getState().toast?.id === id) set({ toast: null });
    }, 4500);
  },
  dismissToast: () => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: null });
  },
}));
