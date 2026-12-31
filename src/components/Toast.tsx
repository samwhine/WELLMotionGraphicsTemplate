"use client";

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useUiStore } from "@/state/uiStore";
import { cn } from "@/lib/utils";

export function Toast() {
  const toast = useUiStore((s) => s.toast);
  const dismiss = useUiStore((s) => s.dismissToast);
  if (!toast) return null;
  const Icon = toast.tone === "error" ? AlertTriangle : toast.tone === "success" ? CheckCircle2 : Info;
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-5 z-[70] flex justify-center px-4"
      data-testid="toast-region"
      aria-live="polite"
    >
      <div
        key={toast.id}
        role="status"
        data-testid="toast"
        data-tone={toast.tone}
        className={cn(
          "pop-in pointer-events-auto flex max-w-xl items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-xl",
          toast.tone === "error"
            ? "border-red/30 bg-panel text-red"
            : toast.tone === "success"
              ? "border-green/30 bg-panel text-green-text"
              : "border-separator bg-panel text-label",
        )}
      >
        <Icon className="mt-0.5 h-4 w-4 flex-none opacity-85" />
        <span className="leading-relaxed">{toast.text}</span>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close notifications"
          className="-mr-1 ml-1 rounded-md p-0.5 opacity-60 transition hover:bg-fill hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
