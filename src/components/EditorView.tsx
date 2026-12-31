"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clapperboard,
  Download,
  FileJson,
  FolderOpen,
  Loader2,
  Redo2,
  RotateCcw,
  Save,
  Undo2,
} from "lucide-react";
import { assetStore } from "@/engine/assets";
import { downloadBlob, probeExportCapabilities, runExport, type ExportCapabilities, type ExportKind } from "@/engine/export";
import { renderFrame, renderStaticFrame } from "@/engine/engine";
import { ensureFontLoaded } from "@/engine/fonts";
import { inspectMediaBlob } from "@/engine/inspect";
import { parsePreset, presetFileName, serializePreset } from "@/engine/preset";
import { fpsOf, num, photosOf, ratioOf } from "@/engine/schema";
import { RATIOS, type TemplateDef } from "@/engine/types";
import { getTemplate } from "@/templates/registry";
import { useEditorStore } from "@/state/editorStore";
import { useStudioStore } from "@/state/studioStore";
import { useUiStore } from "@/state/uiStore";
import { closeToGalleryRoute, openTemplateRoute } from "@/lib/navigation";
import { formatClock } from "@/lib/utils";
import { ControlPanel } from "./ControlPanel";
import { ExportDialog, type ExportChoice, type ExportOutcome } from "./ExportDialog";
import { TemplateStage } from "./TemplateStage";
import { useFontsReady } from "@/lib/hooks";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function choiceFor(kind: ExportKind, isFeed: boolean, caps: ExportCapabilities | null, duration: number): ExportChoice {
  const needCaps = "Memeriksa dukungan encoder browser…";
  const seconds = duration.toFixed(1).replace(/\.0$/, "");
  if (isFeed) {
    if (kind === "zip-png") {
      return {
        id: "zip-png",
        label: "ZIP PNG semua slide",
        badge: "Feed",
        icon: "zip",
        description: "Satu PNG resolusi penuh per slide di dalam ZIP. Paling tajam untuk diunggah sebagai carousel.",
      };
    }
    if (kind === "zip-jpg") {
      return {
        id: "zip-jpg",
        label: "ZIP JPG semua slide",
        badge: "Feed",
        icon: "zip",
        description: "Satu JPG per slide di dalam ZIP. Ukuran file lebih kecil, tanpa transparansi.",
      };
    }
    if (kind === "png") {
      return {
        id: "png",
        label: "PNG slide aktif",
        badge: "Still",
        icon: "image",
        description: "Satu gambar PNG dari slide yang sedang dipratinjau.",
      };
    }
    return {
      id: "jpg",
      label: "JPG slide aktif",
      badge: "Still",
      icon: "image",
      description: "Satu gambar JPG dari slide yang sedang dipratinjau.",
    };
  }
  if (kind === "mp4") {
    return {
      id: "mp4",
      label: "MP4 (H.264)",
      badge: "Video",
      icon: "video",
      description: `Video ${seconds} dtk dengan background solid — siap diedit di Premiere Pro, CapCut, atau DaVinci Resolve.`,
      disabledReason: !caps
        ? needCaps
        : !caps.mp4
          ? "Encoder H.264 (WebCodecs) tidak tersedia di browser ini. Pakai Chrome/Edge terbaru, atau pilih WebM alpha / ZIP PNG."
          : null,
    };
  }
  if (kind === "webm-alpha") {
    return {
      id: "webm-alpha",
      label: "WebM (VP9 + alpha)",
      badge: "Transparan",
      icon: "alpha",
      description: `Video ${seconds} dtk dengan latar transparan (VP9 alpha). Cocok untuk overlay di editor video.`,
      disabledReason: !caps
        ? needCaps
        : !caps.webmAlpha
          ? "Encoder VP9 (WebCodecs) tidak tersedia di browser ini. Pakai Chrome/Edge terbaru, atau ekspor ZIP PNG transparan."
          : null,
    };
  }
  if (kind === "zip-png") {
    return {
      id: "zip-png",
      label: "ZIP PNG sequence (transparan)",
      badge: "Alpha",
      icon: "zip",
      description: `Urutan PNG ${seconds} dtk dengan latar transparan. Fallback yang selalu tersedia dan siap diimpor ke editor video.`,
    };
  }
  if (kind === "png") {
    return {
      id: "png",
      label: "PNG satu frame",
      badge: "Still",
      icon: "image",
      description: "Satu gambar PNG resolusi penuh dari komposisi akhir (dengan background).",
    };
  }
  return {
    id: "jpg",
    label: "JPG satu frame",
    badge: "Still",
    icon: "image",
    description: "Satu gambar JPG resolusi penuh dari komposisi akhir — ringan untuk thumbnail.",
  };
}

export function EditorView() {
  const router = useRouter();
  const templateId = useEditorStore((s) => s.templateId);
  const params = useEditorStore((s) => s.params);
  const fontId = useEditorStore((s) => s.fontId);
  const setFontId = useEditorStore((s) => s.setFontId);
  const setParam = useEditorStore((s) => s.setParam);
  const pastLen = useEditorStore((s) => s.past.length);
  const futureLen = useEditorStore((s) => s.future.length);
  const fontsReady = useFontsReady();

  const [caps, setCaps] = useState<{ key: string; caps: ExportCapabilities } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [probing, setProbing] = useState(false);
  const [presetDraft, setPresetDraft] = useState<{ templateId: string; name: string }>({ templateId: "", name: "" });
  const [presetErrorState, setPresetErrorState] = useState<{ templateId: string; message: string } | null>(null);
  const presetInputRef = useRef<HTMLInputElement>(null);

  const template: TemplateDef | undefined = templateId ? getTemplate(templateId) : undefined;
  // Preset name/error reset per template by keying the stored value on templateId (no effect needed).
  const presetName = presetDraft.templateId === templateId ? presetDraft.name : (template?.name ?? "");
  const presetError = presetErrorState && presetErrorState.templateId === templateId ? presetErrorState.message : null;
  const setPresetName = (name: string) => setPresetDraft({ templateId: templateId ?? "", name });
  const setPresetError = (message: string | null) =>
    setPresetErrorState(message ? { templateId: templateId ?? "", message } : null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [templateId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) useEditorStore.getState().redo();
        else useEditorStore.getState().undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        useEditorStore.getState().redo();
        return;
      }
      if (e.code === "Space" || e.key === " ") {
        const s = useEditorStore.getState();
        const tpl = s.templateId ? getTemplate(s.templateId) : undefined;
        if (!tpl || tpl.exportKind === "feed") return;
        e.preventDefault();
        const dur = Math.max(0.5, tpl.getDuration(s.params));
        if (!s.playing && s.time >= dur - 0.02) s.setTime(0);
        s.togglePlaying();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!template) {
    return (
      <div className="p-8 text-center text-sm text-label-2">
        Template tidak ditemukan.{" "}
        <button type="button" className="btn btn-plain btn-sm" onClick={() => closeToGalleryRoute()}>
          Kembali ke galeri
        </button>
      </div>
    );
  }

  const ratio = ratioOf(params);
  const dims = RATIOS[ratio] ?? RATIOS["16:9"];
  const fps = fpsOf(params);
  const isFeed = template.exportKind === "feed";
  const duration = isFeed ? 0 : Math.min(60, Math.max(0.5, template.getDuration(params)));
  const capsKey = `${dims.w}x${dims.h}@${fps}`;
  const effectiveCaps = caps && caps.key === capsKey ? caps.caps : null;
  const activeSlide = Math.max(0, Math.min(9, Math.round(num(params, "activeSlide", 0))));
  const slideCount = Math.max(1, Math.min(10, photosOf(params).slice(0, 10).length));
  const exportedSlide = Math.min(activeSlide, slideCount - 1);

  const openExport = async () => {
    if (probing) return;
    setProbing(true);
    try {
      const nextCaps = await probeExportCapabilities(dims.w, dims.h, fps);
      setCaps({ key: capsKey, caps: nextCaps });
      setExportOpen(true);
    } catch (err) {
      useUiStore
        .getState()
        .showToast(`Gagal memeriksa dukungan browser: ${err instanceof Error ? err.message : "kesalahan tidak dikenal"}`, "error");
    } finally {
      setProbing(false);
    }
  };

  const handleExport = async (
    choiceId: string,
    signal: AbortSignal,
    onProgress: (ratioDone: number, label: string) => void,
  ): Promise<ExportOutcome> => {
    await ensureFontLoaded(fontId);
    await document.fonts.ready.catch(() => undefined);
    const kind = choiceId as ExportKind;
    const { w: width, h: height } = dims;
    if (isFeed) {
      if (kind === "zip-png" || kind === "zip-jpg") {
        const result = await runExport({
          kind,
          width,
          height,
          fps,
          duration: 0,
          fileName: `well-${template.id}-feed-${kind === "zip-png" ? "png" : "jpg"}.zip`,
          drawFrame: () => undefined,
          slides: slideCount,
          drawSlide: (ctx, index, W, H) => {
            renderStaticFrame(ctx, template, { ...params, activeSlide: Math.min(index, slideCount - 1) }, 0, W, H, assetStore, { fontId });
          },
          onProgress,
          signal,
        });
        return { result };
      }
      const result = await runExport({
        kind,
        width,
        height,
        fps,
        duration: 0,
        fileName: `well-${template.id}-slide-${String(exportedSlide + 1).padStart(2, "0")}.${kind === "jpg" ? "jpg" : "png"}`,
        drawFrame: () => undefined,
        drawStill: (ctx, W, H) => {
          renderStaticFrame(ctx, template, { ...params, activeSlide: exportedSlide }, 0, W, H, assetStore, { fontId });
        },
        onProgress,
        signal,
      });
      return { result };
    }

    const transparent = kind === "webm-alpha" || kind === "zip-png";
    const ext: Record<string, string> = { mp4: "mp4", "webm-alpha": "webm", "zip-png": "zip", png: "png", jpg: "jpg" };
    const result = await runExport({
      kind,
      width,
      height,
      fps,
      duration,
      fileName: `well-${template.id}.${ext[kind] ?? kind}`,
      drawFrame: (ctx, t) =>
        renderFrame(ctx, template, params, t, width, height, assetStore, { forceTransparent: transparent, fontId }),
      drawStill:
        kind === "png" || kind === "jpg"
          ? (ctx, W, H) => renderStaticFrame(ctx, template, params, duration, W, H, assetStore, { fontId })
          : undefined,
      onProgress,
      signal,
    });
    if (kind === "mp4" || kind === "webm-alpha") {
      const inspected = await inspectMediaBlob(result.blob, {
        frameTime: Math.min(1.2, duration * 0.5),
        frameWidth: 480,
      });
      return { result, probe: inspected.probe, frame: inspected.frame };
    }
    return { result };
  };

  const choices: ExportChoice[] = isFeed
    ? (["zip-png", "zip-jpg", "png", "jpg"] as ExportKind[]).map((k) => choiceFor(k, true, effectiveCaps, duration))
    : (["mp4", "webm-alpha", "zip-png", "png", "jpg"] as ExportKind[]).map((k) => choiceFor(k, false, effectiveCaps, duration));
  const defaultChoice = isFeed ? "zip-png" : effectiveCaps?.mp4 ? "mp4" : effectiveCaps?.webmAlpha ? "webm-alpha" : "zip-png";

  const savePreset = () => {
    try {
      const text = serializePreset(template, params, presetName);
      const blob = new Blob([text], { type: "application/json" });
      const name = presetFileName(template.id, presetName || template.name);
      downloadBlob(blob, name);
      setPresetError(null);
      useUiStore.getState().showToast("Preset disimpan sebagai file JSON (tanpa foto unggahan).", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Preset gagal disimpan.";
      setPresetError(msg);
      useUiStore.getState().showToast(msg, "error");
    }
  };

  const openPresetFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parsePreset(text, getTemplate);
      const state = useEditorStore.getState();
      setExportOpen(false);
      if (parsed.template.id !== state.templateId) openTemplateRoute(parsed.template.id, parsed.params);
      else state.replaceParams(parsed.params);
      setPresetError(null);
      useUiStore.getState().showToast(`Preset "${parsed.name}" dimuat untuk template ${parsed.template.name}.`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Preset tidak bisa dibuka.";
      setPresetError(msg);
      useUiStore.getState().showToast(msg, "error");
    } finally {
      if (presetInputRef.current) presetInputRef.current.value = "";
    }
  };

  const openStudio = () => {
    useStudioStore.getState().loadFromTemplate(template.id, params);
    router.push("/studio");
  };

  return (
    <div className="min-h-screen" data-testid="editor-view" data-template-id={template.id}>
      <header className="glass-bar sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <button
            type="button"
            className="btn btn-plain btn-sm"
            onClick={() => closeToGalleryRoute()}
            data-testid="back-to-gallery"
          >
            <ArrowLeft className="h-4 w-4" />
            Galeri
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h1 className="truncate text-[17px] font-semibold tracking-[-0.01em] text-label" data-testid="editor-title">
                {template.name}
              </h1>
              <span className="rounded-full bg-fill-2 px-2 py-0.5 text-[11px] font-medium text-label-2">
                {template.categoryLabel}
              </span>
            </div>
            <div className="mt-0.5 truncate text-[12px] text-label-2">
              {dims.label} · {fps} fps · {isFeed ? `${slideCount} slide` : `${formatClock(duration, true)}`}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => useEditorStore.getState().undo()}
              disabled={pastLen === 0}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              data-testid="undo-btn"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => useEditorStore.getState().redo()}
              disabled={futureLen === 0}
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
              data-testid="redo-btn"
            >
              <Redo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Redo</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => useEditorStore.getState().reset()}
              title="Reset ke default template"
              data-testid="reset-template"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={openStudio} data-testid="open-studio">
              <Clapperboard className="h-3.5 w-3.5" />
              Buka di Studio
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void openExport()}
              disabled={probing || !fontsReady}
              data-testid="export-open"
            >
              {probing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              Export
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1520px] items-start gap-4 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="min-w-0 space-y-4">
          <TemplateStage template={template} params={params} />

          <section className="panel p-4 sm:p-5" aria-label="Preset dan tips">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-[16px] font-semibold text-label">
                  <FileJson className="h-4 w-4 text-accent-text" />
                  Preset JSON
                </h2>
                <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-label-2">
                  Simpan kombinasi teks, warna, dan efek sebagai file <code className="rounded bg-fill-2 px-1 py-0.5 font-mono text-[12px] text-label">.wellpreset.json</code>{" "}
                  lalu buka di perangkat lain. Foto unggahan tidak ikut disimpan (diganti placeholder sampel); file
                  divalidasi saat dibuka.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  className="input input-sm w-40"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Nama preset"
                  aria-label="Nama preset"
                  data-testid="preset-name"
                />
                <button type="button" className="btn btn-ghost btn-sm" onClick={savePreset} data-testid="preset-save">
                  <Save className="h-3.5 w-3.5" />
                  Simpan preset
                </button>
                <input
                  ref={presetInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  aria-label="Buka file preset JSON"
                  data-testid="preset-open-input"
                  onChange={(e) => void openPresetFile(e.target.files?.[0])}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => presetInputRef.current?.click()}
                  data-testid="preset-open-btn"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Buka preset
                </button>
              </div>
            </div>
            {presetError ? (
              <div
                className="mt-3 flex items-start gap-2 rounded-xl border border-red bg-red/10 px-3 py-2 text-[13px] leading-relaxed text-red"
                role="alert"
                data-testid="preset-error"
              >
                {presetError}
              </div>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-separator pt-3 text-[12px] text-label-2">
              <span>
                <kbd className="rounded-md border border-separator bg-fill-2 px-1.5 py-0.5 font-mono text-[11px] text-label">Space</kbd>{" "}
                putar / jeda
              </span>
              <span>
                <kbd className="rounded-md border border-separator bg-fill-2 px-1.5 py-0.5 font-mono text-[11px] text-label">Ctrl+Z</kbd>{" "}
                undo
              </span>
              <span>
                <kbd className="rounded-md border border-separator bg-fill-2 px-1.5 py-0.5 font-mono text-[11px] text-label">Ctrl+Shift+Z</kbd>{" "}
                redo
              </span>
              <span className="text-label-3">Semua proses berjalan di browser ini — tidak ada file yang diunggah.</span>
            </div>
          </section>
        </div>

        <ControlPanel template={template} params={params} onChange={setParam} fontId={fontId} onFontChange={setFontId} />
      </main>

      {exportOpen ? (
        <ExportDialog
          title={`Export ${template.name}`}
          subtitle={
            isFeed
              ? `${slideCount} slide · ${dims.w}×${dims.h} · gambar statis per slide`
              : `${dims.w}×${dims.h} · ${fps} fps · ${duration.toFixed(1)} dtk`
          }
          choices={choices}
          defaultChoiceId={defaultChoice}
          onExport={handleExport}
          onClose={() => setExportOpen(false)}
          note={
            isFeed
              ? "Carousel feed diekspor sebagai gambar per slide di dalam ZIP. Gunakan slide aktif untuk still PNG/JPG."
              : "MP4 memakai background sesuai pengaturan (solid/gradient) dan audio tidak ada di mode Template. WebM alpha & ZIP PNG dibuat transparan. Dukungan encoder bergantung pada browser — opsi yang tidak didukung dinonaktifkan dengan alasan."
          }
        />
      ) : null}

    </div>
  );
}
