"use client";

import { useEffect, useRef } from "react";
import { Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { assetStore } from "@/engine/assets";
import { clamp } from "@/engine/easing";
import { decodeVideoFrames, type FrameRequest } from "@/engine/media";
import {
  clipEnd,
  clipTransformAt,
  findClip,
  renderTimelineFrame,
  timelineDuration,
  type StudioClip,
  type StudioProject,
} from "@/engine/timeline";
import { getTemplate } from "@/templates/registry";
import { useFontsReady } from "@/lib/hooks";
import { formatClock } from "@/lib/utils";
import { useStudioStore } from "@/state/studioStore";

const PREVIEW_MAX_SIDE = 960;

export function studioPreviewSize(project: Pick<StudioProject, "width" | "height">): { w: number; h: number } {
  const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(project.width, project.height));
  return { w: Math.max(2, Math.round(project.width * scale)), h: Math.max(2, Math.round(project.height * scale)) };
}

/* ----------------------------- canvas handle ------------------------------ */

type HandleMode = "move" | "scale" | "rotate";

interface DragState {
  mode: HandleMode;
  px: number;
  py: number;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  dist: number;
  angle: number;
  boxW: number;
  boxH: number;
}

function TransformHandle({ project, clip }: { project: StudioProject; clip: StudioClip }) {
  const time = useStudioStore((s) => s.time);
  const local = clamp(time - clip.start, 0, clip.duration);
  const tr = clipTransformAt(clip, local);
  const scale = Math.max(0.05, tr.scale);

  const startDrag = (e: React.PointerEvent<HTMLElement>, mode: HandleMode) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    // The handle is an absolute child of the box that wraps the preview canvas.
    const box = e.currentTarget.parentElement;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const drag: DragState = {
      mode,
      px: e.clientX,
      py: e.clientY,
      x: tr.x,
      y: tr.y,
      scale: tr.scale,
      rotation: tr.rotation,
      dist: Math.max(8, Math.hypot(e.clientX - cx, e.clientY - cy)),
      angle: Math.atan2(e.clientY - cy, e.clientX - cx),
      boxW: rect.width,
      boxH: rect.height,
    };
    const onMove = (ev: PointerEvent) => {
      const st = useStudioStore.getState();
      if (drag.mode === "move") {
        const dx = (ev.clientX - drag.px) * (project.width / drag.boxW);
        const dy = (ev.clientY - drag.py) * (project.height / drag.boxH);
        st.setClipTransform(
          clip.id,
          { x: Math.round((drag.x + dx) * 10) / 10, y: Math.round((drag.y + dy) * 10) / 10 },
          `handle:move:${clip.id}`,
        );
        return;
      }
      const r2 = box.getBoundingClientRect();
      const cx2 = r2.left + r2.width / 2;
      const cy2 = r2.top + r2.height / 2;
      if (drag.mode === "scale") {
        const dist = Math.max(4, Math.hypot(ev.clientX - cx2, ev.clientY - cy2));
        const next = clamp((drag.scale * dist) / drag.dist, 0.05, 8);
        st.setClipTransform(clip.id, { scale: Math.round(next * 100) / 100 }, `handle:scale:${clip.id}`);
      } else {
        const ang = Math.atan2(ev.clientY - cy2, ev.clientX - cx2);
        const deg = Math.round((drag.rotation + ((ang - drag.angle) * 180) / Math.PI) * 10) / 10;
        st.setClipTransform(clip.id, { rotation: deg }, `handle:rotate:${clip.id}`);
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const left = 50 + (tr.x / project.width) * 100;
  const top = 50 + (tr.y / project.height) * 100;
  return (
    <div
      data-testid="transform-handle"
      data-x={tr.x.toFixed(1)}
      data-y={tr.y.toFixed(1)}
      data-scale={tr.scale.toFixed(2)}
      data-rotation={tr.rotation.toFixed(1)}
      className="absolute z-10 touch-none rounded-xl border-2 border-sky-300/90 shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: `${scale * 100}%`,
        height: `${scale * 100}%`,
        transform: `translate(-50%, -50%) rotate(${tr.rotation}deg)`,
        opacity: Math.max(0.35, tr.opacity),
      }}
      onPointerDown={(e) => startDrag(e, "move")}
      title="Seret untuk memindahkan lapisan"
    >
      <span className="pointer-events-none absolute inset-0 rounded-[10px] bg-sky-400/[0.06]" />
      <span className="pointer-events-none absolute -left-1 -top-1 h-2 w-2 rounded-full bg-white shadow" />
      <span className="pointer-events-none absolute -right-1 -top-1 h-2 w-2 rounded-full bg-white shadow" />
      <span className="pointer-events-none absolute -bottom-1 -left-1 h-2 w-2 rounded-full bg-white shadow" />
      <button
        type="button"
        aria-label="Putar lapisan (rotasi)"
        data-testid="transform-rotate-handle"
        className="absolute -top-7 left-1/2 flex h-5 w-5 -translate-x-1/2 touch-none items-center justify-center rounded-full border border-sky-200 bg-[#0b1622] text-sky-200 shadow"
        onPointerDown={(e) => startDrag(e, "rotate")}
      >
        <RotateCw className="h-3 w-3" />
      </button>
      <button
        type="button"
        aria-label="Ubah skala lapisan"
        data-testid="transform-scale-handle"
        className="absolute -bottom-2.5 -right-2.5 h-5 w-5 touch-none rounded-full border-2 border-sky-300 bg-white shadow"
        onPointerDown={(e) => startDrag(e, "scale")}
      />
    </div>
  );
}

/* ------------------------------ transport -------------------------------- */

function StudioTransport({ project }: { project: StudioProject }) {
  const time = useStudioStore((s) => s.time);
  const playing = useStudioStore((s) => s.playing);
  const setTime = useStudioStore((s) => s.setTime);
  const setPlaying = useStudioStore((s) => s.setPlaying);
  const dur = timelineDuration(project);
  const shown = Math.max(0, Math.min(time, dur));

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="btn btn-primary h-10 w-10 flex-none rounded-full p-0"
        onClick={() => {
          const s = useStudioStore.getState();
          const d = s.project ? timelineDuration(s.project) : 0;
          if (d <= 0) return;
          if (!s.playing && s.time >= d - 0.02) s.setTime(0);
          s.togglePlaying();
        }}
        aria-label={playing ? "Jeda timeline" : "Putar timeline"}
        data-testid="studio-play-toggle"
      >
        {playing ? <Pause className="h-4.5 w-4.5" /> : <Play className="ml-0.5 h-4.5 w-4.5" />}
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-icon h-8 w-8 flex-none rounded-full p-0"
        onClick={() => {
          setPlaying(false);
          setTime(0);
        }}
        aria-label="Kembali ke awal timeline"
        data-testid="studio-restart"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
      <input
        type="range"
        className="range min-w-0 flex-1"
        min={0}
        max={Math.max(0.01, dur)}
        step={0.01}
        value={shown}
        disabled={dur <= 0}
        aria-label="Posisi playhead"
        data-testid="studio-scrub"
        onPointerDown={() => setPlaying(false)}
        onChange={(e) => {
          setPlaying(false);
          setTime(Number(e.target.value));
        }}
      />
      <span className="flex-none font-mono text-xs tabular-nums text-white/75" data-testid="studio-time">
        {formatClock(shown, true)} <span className="text-white/35">/ {formatClock(dur, true)}</span>
      </span>
    </div>
  );
}

/* ------------------------------- main canvas ------------------------------- */

function collectVideoRequests(project: StudioProject, time: number, assets: { id: string; file: File; duration: number }[]): FrameRequest[] {
  const reqs: FrameRequest[] = [];
  const byId = new Map(assets.map((a) => [a.id, a]));
  for (let ti = project.tracks.length - 1; ti >= 0; ti--) {
    const track = project.tracks[ti];
    if (track.hidden) continue;
    for (const clip of track.clips) {
      if (clip.kind !== "video" || !clip.assetId) continue;
      if (time < clip.start || time >= clipEnd(clip)) continue;
      const asset = byId.get(clip.assetId);
      if (!asset) continue;
      const local = time - clip.start;
      const sourceTime = Math.min(
        Math.max(0, asset.duration > 0 ? asset.duration - 0.001 : 3600),
        Math.max(0, clip.trimStart + local),
      );
      reqs.push({ key: clip.id, file: asset.file, time: sourceTime });
    }
  }
  return reqs;
}

export function StudioCanvas({ project }: { project: StudioProject }) {
  const fontsReady = useFontsReady();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const decodeRef = useRef<{ sig: string; busy: boolean; projectId: string }>({ sig: "", busy: false, projectId: "" });
  const selectedClipId = useStudioStore((s) => s.selectedClipId);
  const selected = selectedClipId ? findClip(project, selectedClipId) : null;
  const handleClip = selected && selected.clip.kind !== "audio" ? selected.clip : null;

  useEffect(() => {
    if (!fontsReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let last = performance.now();
    let lastProject: StudioProject | null = null;
    let lastTime = -1;
    let lastFrames: Map<string, HTMLCanvasElement> | null = null;
    let lastW = 0;
    let lastH = 0;

    const tick = (now: number) => {
      const s = useStudioStore.getState();
      const proj = s.project;
      if (proj) {
        const dur = timelineDuration(proj);
        let t = s.time;
        if (s.playing) {
          if (dur <= 0) {
            s.setPlaying(false);
          } else {
            const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
            t = s.time + dt;
            if (t >= dur) {
              t = dur;
              useStudioStore.setState({ time: t, playing: false });
            } else {
              useStudioStore.setState({ time: t });
            }
          }
        } else if (t > dur) {
          t = dur;
        }

        // Forget frames from a previous project.
        if (decodeRef.current.projectId !== proj.id) {
          framesRef.current = new Map();
          decodeRef.current = { sig: "", busy: false, projectId: proj.id };
        }

        const { w, h } = studioPreviewSize(proj);
        const reqs = collectVideoRequests(proj, t, s.assets);
        const sig = reqs.map((r) => `${r.key}@${r.time.toFixed(4)}`).join("|");
        if (reqs.length === 0) {
          if (framesRef.current.size > 0) framesRef.current = new Map();
          decodeRef.current.sig = "";
        } else if (sig !== decodeRef.current.sig && !decodeRef.current.busy) {
          decodeRef.current.busy = true;
          const requestSig = sig;
          const projectId = proj.id;
          const snapshot = reqs;
          decodeVideoFrames(snapshot, w, h)
            .then((map) => {
              if (useStudioStore.getState().project?.id !== projectId) return;
              framesRef.current = map;
              decodeRef.current.sig = requestSig;
            })
            .catch(() => {
              if (useStudioStore.getState().project?.id !== projectId) return;
              framesRef.current = new Map();
              decodeRef.current.sig = requestSig;
            })
            .finally(() => {
              decodeRef.current.busy = false;
            });
        }

        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        const frames = framesRef.current;
        const changed = proj !== lastProject || t !== lastTime || frames !== lastFrames || w !== lastW || h !== lastH;
        if (changed) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            renderTimelineFrame(
              ctx,
              { project: proj, assets: assetStore, getTemplate, videoFrames: frames },
              t,
              w,
              h,
            );
          }
          lastProject = proj;
          lastTime = t;
          lastFrames = frames;
          lastW = w;
          lastH = h;
        }
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fontsReady]);

  return (
    <section className="panel overflow-hidden p-3.5 sm:p-4" aria-label="Pratinjau Studio" data-testid="studio-stage">
      <div className="stage-bg flex min-h-[240px] items-center justify-center overflow-hidden rounded-2xl border border-white/8 p-3 sm:p-4">
        <div className="relative inline-block max-w-full leading-none">
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            className="checkerboard block h-auto max-h-[48vh] w-auto max-w-full rounded-xl shadow-[0_24px_70px_-25px_rgba(0,0,0,0.9)] ring-1 ring-white/10 lg:max-h-[50vh]"
            data-testid="studio-canvas"
            aria-label="Pratinjau komposisi Studio"
          />
          {handleClip ? <TransformHandle project={project} clip={handleClip} /> : null}
        </div>
      </div>
      <StudioTransport project={project} />
    </section>
  );
}
