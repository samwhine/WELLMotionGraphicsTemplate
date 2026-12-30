"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileArchive,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  X,
} from "lucide-react";
import { ExportCancelledError, downloadBlob, type ExportResult } from "@/engine/export";
import type { MediaProbe } from "@/engine/inspect";
import { cn, formatBytes, formatSeconds } from "@/lib/utils";

export interface ExportChoice {
  id: string;
  label: string;
  description: string;
  badge?: string;
  icon?: "video" | "alpha" | "zip" | "image";
  disabledReason?: string | null;
}

export interface ExportOutcome {
  result: ExportResult;
  probe?: MediaProbe | null;
  frame?: HTMLCanvasElement | null;
}

interface ExportDialogProps {
  title: string;
  subtitle?: string;
  choices: ExportChoice[];
  defaultChoiceId?: string;
  onExport: (
    choiceId: string,
    signal: AbortSignal,
    onProgress: (ratio: number, label: string) => void,
  ) => Promise<ExportOutcome>;
  onClose: () => void;
  note?: React.ReactNode;
}

function ChoiceIcon({ icon }: { icon?: ExportChoice["icon"] }) {
  const cls = "h-4 w-4";
  if (icon === "zip") return <FileArchive className={cls} />;
  if (icon === "image") return <ImageIcon className={cls} />;
  if (icon === "alpha") return <Layers className={cls} />;
  return <Film className={cls} />;
}

function ProbeCanvas({ frame }: { frame: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(frame, 0, 0, c.width, c.height);
  }, [frame]);
  return (
    <canvas
      ref={ref}
      width={frame.width}
      height={frame.height}
      data-testid="export-probe-canvas"
      data-frame-width={frame.width}
      data-frame-height={frame.height}
      className="checkerboard mt-2 w-full rounded-xl border border-white/10"
      style={{ aspectRatio: `${frame.width} / ${frame.height}` }}
    />
  );
}

export function ExportDialog({ title, subtitle, choices, defaultChoiceId, onExport, onClose, note }: ExportDialogProps) {
  const firstEnabled = choices.find((c) => !c.disabledReason)?.id ?? choices[0]?.id ?? "";
  const initial = defaultChoiceId && choices.some((c) => c.id === defaultChoiceId && !c.disabledReason)
    ? defaultChoiceId
    : firstEnabled;
  const [selectedId, setSelectedId] = useState(initial);
  const [status, setStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [outcome, setOutcome] = useState<ExportOutcome | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && status !== "running") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, status]);

  const selected = choices.find((c) => c.id === selectedId) ?? choices[0];
  const canStart = status !== "running" && !!selected && !selected.disabledReason;

  const start = async () => {
    if (!selected || selected.disabledReason) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("running");
    setProgress(0);
    setProgressLabel("Menyiapkan encoder");
    setOutcome(null);
    setMessage(null);
    try {
      const res = await onExport(selected.id, controller.signal, (ratio, label) => {
        setProgress(Math.max(0, Math.min(1, ratio)));
        setProgressLabel(label);
      });
      if (controller.signal.aborted) throw new ExportCancelledError();
      setOutcome(res);
      setStatus("done");
      downloadBlob(res.result.blob, res.result.fileName);
      window.dispatchEvent(
        new CustomEvent("well-export-complete", {
          detail: { fileName: res.result.fileName, size: res.result.blob.size, kind: selected.id },
        }),
      );
    } catch (err) {
      if (err instanceof ExportCancelledError || controller.signal.aborted) {
        setStatus("idle");
        setMessage("Export dibatalkan. Tidak ada file yang diunduh.");
      } else {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Export gagal karena kesalahan tidak dikenal.");
      }
    } finally {
      abortRef.current = null;
    }
  };

  const cancel = () => {
    abortRef.current?.abort();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-md sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid="export-dialog"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && status !== "running") onClose();
      }}
    >
      <div className="panel pop-in max-h-[92vh] w-full max-w-2xl overflow-y-auto scroll-thin p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight">{title}</h2>
            {subtitle ? <p className="mt-1 text-sm text-white/55">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            disabled={status === "running"}
            aria-label="Tutup dialog export"
            data-testid="export-close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {status === "done" && outcome ? (
          <div className="space-y-4" data-testid="export-done">
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-emerald-300" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-emerald-100">Export selesai dan file sudah diunduh otomatis.</div>
                <div className="mt-1 truncate font-mono text-xs text-emerald-100/70" data-testid="export-file-name">
                  {outcome.result.fileName}
                </div>
                <div className="mt-1 text-xs text-white/55">
                  {formatBytes(outcome.result.blob.size)} · {outcome.result.frames} {outcome.result.frames === 1 ? "frame" : "frame/slide"}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => downloadBlob(outcome.result.blob, outcome.result.fileName)}
                data-testid="export-download-again"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh lagi
              </button>
            </div>

            {outcome.probe ? (
              <div className="panel-soft p-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/45">Verifikasi file hasil (dibaca ulang dengan Mediabunny)</div>
                <div className="grid gap-2 text-sm sm:grid-cols-3">
                  <div>
                    <div className="text-[11px] text-white/45">Durasi</div>
                    <div className="font-semibold" data-testid="export-probe-duration">
                      {formatSeconds(outcome.probe.duration)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-white/45">Video</div>
                    <div className="font-semibold" data-testid="export-probe-video">
                      {outcome.probe.width}×{outcome.probe.height} · {outcome.probe.videoCodec ?? "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-white/45">Audio</div>
                    <div className="font-semibold" data-testid="export-probe-audio">
                      {outcome.probe.hasAudio
                        ? `${outcome.probe.audioCodec ?? "audio"} · puncak ${(outcome.probe.audioPeak ?? 0).toFixed(3)}`
                        : "tanpa audio"}
                    </div>
                  </div>
                </div>
                {outcome.frame ? (
                  <div className="mt-3">
                    <div className="mb-1.5 text-[11px] text-white/45">
                      Frame hasil decode pada {outcome.probe.frameTime != null ? formatSeconds(outcome.probe.frameTime) : "—"}
                    </div>
                    <ProbeCanvas frame={outcome.frame} />
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Tutup
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setStatus("idle");
                  setOutcome(null);
                  setProgress(0);
                }}
              >
                Export lagi
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2" role="radiogroup" aria-label="Format export">
              {choices.map((choice) => {
                const active = selectedId === choice.id;
                const disabled = !!choice.disabledReason;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-disabled={disabled}
                    disabled={disabled || status === "running"}
                    data-testid={`export-option-${choice.id}`}
                    onClick={() => setSelectedId(choice.id)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition",
                      active
                        ? "border-sky-400/60 bg-sky-400/10 shadow-[0_0_0_1px_rgba(90,200,250,0.25)]"
                        : "border-white/8 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05]",
                      disabled && "cursor-not-allowed opacity-55",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-xl border",
                        active ? "border-sky-300/50 bg-sky-400/20 text-sky-200" : "border-white/10 bg-white/5 text-white/65",
                      )}
                    >
                      <ChoiceIcon icon={choice.icon} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">{choice.label}</span>
                        {choice.badge ? (
                          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/55">
                            {choice.badge}
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-white/55">{choice.description}</span>
                      {choice.disabledReason ? (
                        <span
                          className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-amber-200/90"
                          data-testid={`export-reason-${choice.id}`}
                        >
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-none" />
                          {choice.disabledReason}
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>

            {note ? <div className="mt-3 rounded-xl border border-white/8 bg-white/[0.03] p-3 text-xs leading-relaxed text-white/55">{note}</div> : null}

            {status === "running" ? (
              <div className="mt-4 rounded-2xl border border-sky-400/25 bg-sky-400/10 p-4" data-testid="export-progress">
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-sky-100">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {progressLabel || "Memproses…"}
                  </span>
                  <span className="font-mono text-xs text-sky-100/75">{Math.round(progress * 100)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-500 transition-[width] duration-150"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
                <div className="mt-3 flex justify-end">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={cancel} data-testid="export-cancel">
                    Batalkan
                  </button>
                </div>
              </div>
            ) : null}

            {message ? (
              <div
                className={cn(
                  "mt-4 flex items-start gap-2 rounded-xl border p-3 text-sm",
                  status === "error"
                    ? "border-red-400/30 bg-red-400/10 text-red-100"
                    : "border-white/10 bg-white/5 text-white/70",
                )}
                data-testid={status === "error" ? "export-error" : "export-message"}
                role={status === "error" ? "alert" : "status"}
              >
                {status === "error" ? <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" /> : null}
                <span>{message}</span>
              </div>
            ) : null}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-white/45">Encoding berjalan di browser ini saja; file tidak pernah diunggah.</div>
              <div className="flex justify-end gap-2">
                <button type="button" className="btn btn-ghost" onClick={onClose} disabled={status === "running"}>
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void start()}
                  disabled={!canStart}
                  data-testid="export-start"
                >
                  {status === "running" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  {status === "running" ? "Mengekspor…" : "Export & unduh"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
