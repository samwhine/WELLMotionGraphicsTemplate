"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Info,
  Loader2,
  Plus,
  Redo2,
  Settings2,
  SlidersHorizontal,
  Undo2,
} from "lucide-react";
import { assetStore } from "@/engine/assets";
import { mixProjectAudio } from "@/engine/audio";
import { clamp } from "@/engine/easing";
import {
  ExportCancelledError,
  probeExportCapabilities,
  runExport,
  type ExportCapabilities,
  type ExportKind,
} from "@/engine/export";
import { inspectMediaBlob } from "@/engine/inspect";
import { decodeVideoFrames, type FrameRequest } from "@/engine/media";
import {
  clipEnd,
  renderTimelineFrame,
  timelineDuration,
  type StudioProject,
} from "@/engine/timeline";
import { RATIOS } from "@/engine/types";
import { getTemplate } from "@/templates/registry";
import { useFontsReady } from "@/lib/hooks";
import { cn, formatClock, slugify } from "@/lib/utils";
import { useStudioStore, type MediaAssetRecord } from "@/state/studioStore";
import { useUiStore } from "@/state/uiStore";
import { ExportDialog, type ExportChoice, type ExportOutcome } from "../ExportDialog";
import { SwitchButton } from "../FieldControl";
import { Toast } from "../Toast";
import { StudioCanvas } from "./StudioCanvas";
import { StudioInspector } from "./StudioInspector";
import { StudioLibrary } from "./StudioLibrary";
import { StudioTimeline } from "./StudioTimeline";

type PanelTab = "library" | "inspector";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function collectVideoRequests(
  project: StudioProject,
  assets: MediaAssetRecord[],
  t: number,
): FrameRequest[] {
  const reqs: FrameRequest[] = [];
  for (const track of project.tracks) {
    if (track.hidden) continue;
    for (const clip of track.clips) {
      if (clip.kind !== "video" || !clip.assetId) continue;
      if (t < clip.start || t >= clipEnd(clip)) continue;
      const asset = assets.find((a) => a.id === clip.assetId);
      if (!asset) continue;
      const local = t - clip.start;
      const maxTime = asset.duration > 0 ? Math.max(0, asset.duration - 0.001) : 3600;
      reqs.push({
        key: clip.id,
        file: asset.file,
        time: Math.min(maxTime, clamp(clip.trimStart + local, 0, maxTime)),
      });
    }
  }
  return reqs;
}

function buildChoices(caps: ExportCapabilities | null, hasAudioClips: boolean, duration: number): ExportChoice[] {
  const seconds = duration.toFixed(1).replace(/\.0$/, "");
  const needCaps = "Memeriksa dukungan encoder browser…";
  return [
    {
      id: "mp4",
      label: "MP4 (H.264)",
      badge: "Video",
      icon: "video",
      description: `Video ${seconds}s with the project background${
        hasAudioClips ? " + audio clip mixdown (volume & mute applied)" : " and no audio clips yet"
      }. Ready for YouTube, Reels, or a video editor.`,
      disabledReason: !caps
        ? needCaps
        : !caps.mp4
          ? "H.264 encoder (WebCodecs) is not available in this browser. Use the latest Chrome/Edge, or choose WebM alpha / ZIP PNG."
          : null,
    },
    {
      id: "webm-alpha",
      label: "WebM (VP9 + alpha)",
      badge: "Transparent",
      icon: "alpha",
      description: `Video ${seconds}s with a transparent background${
        hasAudioClips ? " and Opus audio when an encoder is available" : ""
      }. Great for overlaying on other footage.`,
      disabledReason: !caps
        ? needCaps
        : !caps.webmAlpha
          ? "VP9 encoder (WebCodecs) is not available in this browser. Use the latest Chrome/Edge, or export a transparent ZIP PNG."
          : null,
    },
    {
      id: "zip-png",
      label: "ZIP PNG sequence (transparent)",
      badge: "Alpha",
      icon: "zip",
      description: `PNG sequence of ${seconds}s (frame_001.png, …) with a transparent background. Always-available fallback, ready to import into a video editor.`,
      disabledReason: null,
    },
    {
      id: "png",
      label: "PNG satu frame (playhead)",
      badge: "Still",
      icon: "image",
      description: "One full resolution PNG image at the current playhead position, with the project background.",
      disabledReason: null,
    },
    {
      id: "jpg",
      label: "JPG satu frame (playhead)",
      badge: "Still",
      icon: "image",
      description: "One full-resolution JPG image at playhead position, light for thumbnails.",
      disabledReason: null,
    },
  ];
}

export function StudioView() {
  const router = useRouter();
  const project = useStudioStore((s) => s.project);
  const assets = useStudioStore((s) => s.assets);
  const time = useStudioStore((s) => s.time);
  const pastLen = useStudioStore((s) => s.past.length);
  const futureLen = useStudioStore((s) => s.future.length);
  const fontsReady = useFontsReady();

  const [panelTab, setPanelTab] = useState<PanelTab>("library");
  const [caps, setCaps] = useState<{ key: string; caps: ExportCapabilities } | null>(null);
  const [probing, setProbing] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [lastBg, setLastBg] = useState("#0b0d12");

  // Start a fresh project when Studio is opened directly (no template hand-off from the gallery).
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!useStudioStore.getState().project) useStudioStore.getState().newProject("16:9", 30);
  }, []);

  // Warn before leaving/refreshing with a live project in memory.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // Keyboard shortcuts (ignored while typing in inputs).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const s = useStudioStore.getState();
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
        return;
      }
      if (mod && key === "y") {
        e.preventDefault();
        s.redo();
        return;
      }
      if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        s.togglePlaying();
        return;
      }
      if (key === "s" && !mod && !e.altKey) {
        if (s.selectedClipId) {
          e.preventDefault();
          s.splitSelected(s.time);
        }
        return;
      }
      if (key === "delete" || key === "backspace") {
        if (s.selectedClipId) {
          e.preventDefault();
          s.deleteSelected();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hasAudioClips = useMemo(() => {
    if (!project) return false;
    return project.tracks.some((t) => !t.muted && t.clips.some((c) => (c.kind === "audio" || c.kind === "video") && !c.muted));
  }, [project]);

  if (!project) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 text-sm text-label-2" data-testid="studio-loading">
        <Loader2 className="h-4 w-4 animate-spin" />
        Preparing Studio project?</div>
    );
  }

  const duration = timelineDuration(project);
  const fps = project.fps;
  const capsKey = `${project.width}x${project.height}@${fps}`;
  const effectiveCaps = caps && caps.key === capsKey ? caps.caps : null;
  const choices = buildChoices(effectiveCaps, hasAudioClips, Math.max(0, duration));
  const defaultChoice =
    effectiveCaps?.mp4 ? "mp4" : effectiveCaps?.webmAlpha ? "webm-alpha" : "png";
  const bgTransparent = project.bg === "transparent";
  const bgColor = bgTransparent || !/^#[0-9a-fA-F]{6}$/.test(project.bg) ? lastBg : project.bg;
  const totalClips = project.tracks.reduce((n, t) => n + t.clips.length, 0);

  const openExport = async () => {
    if (probing) return;
    if (totalClips === 0) {
      useUiStore.getState().showToast("The timeline is still empty. Add templates, videos, images, or text first.", "error");
      return;
    }
    setProbing(true);
    try {
      const next = await probeExportCapabilities(project.width, project.height, fps);
      setCaps({ key: capsKey, caps: next });
      setExportOpen(true);
    } catch (err) {
      useUiStore
        .getState()
        .showToast(`Gagal memeriksa dukungan browser: ${err instanceof Error ? err.message : "unknown error"}`, "error");
    } finally {
      setProbing(false);
    }
  };

  const handleExport = async (
    choiceId: string,
    signal: AbortSignal,
    onProgress: (ratio: number, label: string) => void,
  ): Promise<ExportOutcome> => {
    await document.fonts.ready.catch(() => undefined);
    const st = useStudioStore.getState();
    const proj = st.project;
    if (!proj) throw new Error("There are no projects to export.");
    const assetList = st.assets;
    const kind = choiceId as ExportKind;
    const dur = Math.max(0.1, timelineDuration(proj));
    const transparent = kind === "webm-alpha" || kind === "zip-png";
    const isVideo = kind === "mp4" || kind === "webm-alpha";
    const ext: Record<string, string> = { mp4: "mp4", "webm-alpha": "webm", "zip-png": "zip", png: "png", jpg: "jpg" };
    const fileName = `studio-${slugify(proj.name, "project")}.${ext[kind] ?? kind}`;

    let audio: AudioBuffer | null = null;
    if (isVideo) {
      onProgress(0, "Menyiapkan audio");
      audio = await mixProjectAudio(proj, {
        getFile: (assetId) => assetList.find((a) => a.id === assetId)?.file ?? null,
      }).catch(() => null);
      if (signal.aborted) throw new ExportCancelledError();
    }

    const result = await runExport({
      kind,
      width: proj.width,
      height: proj.height,
      fps: proj.fps,
      duration: dur,
      fileName,
      audio: isVideo ? audio : undefined,
      stillTime: st.time,
      drawFrame: async (ctx, t) => {
        const reqs = collectVideoRequests(proj, assetList, t);
        const videoFrames = reqs.length > 0 ? await decodeVideoFrames(reqs, proj.width, proj.height) : undefined;
        if (signal.aborted) throw new ExportCancelledError();
        renderTimelineFrame(
          ctx,
          { project: proj, assets: assetStore, getTemplate, videoFrames, forceTransparent: transparent },
          t,
          proj.width,
          proj.height,
        );
      },
      onProgress,
      signal,
    });

    if (isVideo) {
      const inspected = await inspectMediaBlob(result.blob, {
        frameTime: Math.min(1.2, dur * 0.5),
        frameWidth: 480,
      });
      return { result, probe: inspected.probe, frame: inspected.frame };
    }
    return { result };
  };

  const newProject = () => {
    useStudioStore.getState().newProject(project.ratio, fps);
    setPanelTab("library");
    useUiStore.getState().showToast("A new Studio project is created.", "info");
  };

  const setTab = (tab: PanelTab) => setPanelTab(tab);

  return (
    <div className="flex min-h-screen flex-col" data-testid="studio-view">
      <header className="glass-bar sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1640px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-5">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => router.push("/templates/")}
            data-testid="studio-back"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Gallery</span>
          </button>
          <div className="flex min-w-[190px] flex-1 items-center gap-2">
            <Image
              src="/well-logo.png"
              alt="WELL Motion"
              width={1051}
              height={266}
              priority
              className="h-6 w-auto flex-none sm:h-7"
              data-testid="studio-logo"
            />
            <input
              type="text"
              className="input input-sm min-w-[110px] max-w-[230px] flex-1 font-semibold"
              value={project.name}
              onChange={(e) => useStudioStore.getState().setProjectName(e.target.value)}
              aria-label="Studio project name"
              placeholder="Project name"
              data-testid="studio-name"
            />
            <span className="hidden rounded-full border border-separator bg-fill-2 px-2 py-0.5 font-mono text-[10px] text-label-2 lg:inline">
              {project.width}×{project.height} · {fps} fps
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <label className="flex items-center gap-1.5 text-[11px] text-label-2">
              <span className="hidden xl:inline">Rasio</span>
              <select
                className="input input-sm !w-auto !py-1.5"
                value={project.ratio}
                aria-label="Project ratio"
                data-testid="studio-ratio"
                onChange={(e) => useStudioStore.getState().setProjectRatio(e.target.value)}
              >
                {Object.keys(RATIOS).map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-[11px] text-label-2">
              <span className="hidden xl:inline">FPS</span>
              <select
                className="input input-sm !w-auto !py-1.5"
                value={fps}
                aria-label="Project FPS"
                data-testid="studio-fps"
                onChange={(e) => useStudioStore.getState().setProjectFps(Number(e.target.value))}
              >
                <option value={30}>30</option>
                <option value={60}>60</option>
              </select>
            </label>
            <div className="flex items-center gap-1.5 rounded-xl border border-separator bg-fill-2 px-2 py-1">
              <input
                type="color"
                className="swatch !h-6 !w-7"
                value={bgColor}
                disabled={bgTransparent}
                aria-label="Project background color"
                data-testid="studio-bg-color"
                onChange={(e) => {
                  setLastBg(e.target.value);
                  useStudioStore.getState().setProjectBg(e.target.value);
                }}
              />
              <span className="text-[11px] text-label-2">Transparent</span>
              <SwitchButton
                checked={bgTransparent}
                label="Transparent background (valid for WebM alpha & ZIP PNG exports)"
                testId="studio-bg-toggle"
                onChange={(next) => useStudioStore.getState().setProjectBg(next ? "transparent" : lastBg)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              className="btn btn-ghost btn-sm !px-2"
              onClick={() => useStudioStore.getState().undo()}
              disabled={pastLen === 0}
              aria-label="Undo (Ctrl+Z)"
              title="Undo (Ctrl+Z)"
              data-testid="studio-undo"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm !px-2"
              onClick={() => useStudioStore.getState().redo()}
              disabled={futureLen === 0}
              aria-label="Redo (Ctrl+Shift+Z)"
              title="Redo (Ctrl+Shift+Z)"
              data-testid="studio-redo"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={newProject} data-testid="studio-new">
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden md:inline">New project</span>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void openExport()}
              disabled={probing || !fontsReady}
              data-testid="studio-export-open"
            >
              {probing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              Export
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1640px] min-w-0 flex-1 items-start gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px]">
        <div className="min-w-0 space-y-4">
          <StudioCanvas project={project} />
          <StudioTimeline project={project} />
        </div>

        <aside className="panel flex max-h-[78vh] min-h-[420px] min-w-0 flex-col overflow-hidden lg:sticky lg:top-[70px] lg:max-h-[calc(100vh-90px)]">
          <div className="grid grid-cols-2 gap-1 border-b border-separator p-2" role="tablist" aria-label="Studio panel">
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === "library"}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition",
                panelTab === "library"
                  ? "border-accent bg-tint text-accent-text"
                  : "border-transparent text-label-2 hover:bg-fill-2 hover:text-label",
              )}
              onClick={() => setTab("library")}
              data-testid="studio-tab-library"
            >
              <Plus className="h-3.5 w-3.5" />
              Library
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === "inspector"}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition",
                panelTab === "inspector"
                  ? "border-accent bg-tint text-accent-text"
                  : "border-transparent text-label-2 hover:bg-fill-2 hover:text-label",
              )}
              onClick={() => setTab("inspector")}
              data-testid="studio-tab-inspector"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Inspector
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            {panelTab === "library" ? (
              <StudioLibrary onAdded={() => setTab("inspector")} />
            ) : (
              <StudioInspector project={project} />
            )}
          </div>
        </aside>
      </main>

      <footer className="mx-auto flex w-full max-w-[1640px] flex-wrap items-center gap-x-4 gap-y-1 px-4 pb-4 text-[11px] leading-relaxed text-label-2">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5" />
          The project is kept only in this tab&apos;s memory. Reloading the page erases everything. Export first before closing.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="rounded border border-separator bg-fill-2 px-1 font-mono text-[10px]">Space</kbd> play/pause
          <kbd className="ml-2 rounded border border-separator bg-fill-2 px-1 font-mono text-[10px]">S</kbd> split
          <kbd className="ml-2 rounded border border-separator bg-fill-2 px-1 font-mono text-[10px]">Del</kbd> delete
          <kbd className="ml-2 rounded border border-separator bg-fill-2 px-1 font-mono text-[10px]">Ctrl+Z</kbd> undo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Settings2 className="h-3.5 w-3.5" />
          Max 3 minutes · {totalClips} clips · playhead {formatClock(time, true)} · total {formatClock(duration, true)} ·{" "}
          {assets.length} media
        </span>
      </footer>

      {exportOpen ? (
        <ExportDialog
          title="Export Studio project"
          subtitle={`${project.width}×${project.height} · ${fps} fps · ${duration.toFixed(1)}s · ${totalClips} clips${
            hasAudioClips ? "· with audio" : ""
          }`}
          choices={choices}
          defaultChoiceId={defaultChoice}
          onExport={handleExport}
          onClose={() => setExportOpen(false)}
          note={
            <>
              <span className="flex items-start gap-1.5">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-none text-orange-text" />
                Export uses the project&apos;s full resolution ({project.width}×{project.height}) and can take a while for long projects. Keep this tab open until it finishes; the Cancel button stops the process without producing a file.
              </span>
              <span className="mt-1.5 block">
                MP4 contains the project background + audio mixdown (if any). WebM alpha &amp; ZIP PNG are transparent and always ignore the background. PNG/JPG stills are taken from the frame at the current playhead position.
              </span>
            </>
          }
        />
      ) : null}

      <Toast />
    </div>
  );
}
