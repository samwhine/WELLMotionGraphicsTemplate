"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Clapperboard,
  Copy,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Lock,
  Magnet,
  Music2,
  Plus,
  Scissors,
  Trash2,
  Type,
  Unlock,
  Video,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { clamp } from "@/engine/easing";
import {
  MAX_TIMELINE_DURATION,
  clipEnd,
  timelineDuration,
  type StudioClip,
  type StudioProject,
  type TimelineClipKind,
} from "@/engine/timeline";
import { cn, formatClock } from "@/lib/utils";
import { useStudioStore } from "@/state/studioStore";

const RULER_H = 28;
const LANE_VISUAL_H = 56;
const LANE_AUDIO_H = 48;
const SNAP_PX = 8;

const TICK_STEPS = [0.25, 0.5, 1, 2, 5, 10, 15, 30, 60];

function tickStepFor(pxPerSec: number): number {
  for (const step of TICK_STEPS) {
    if (step * pxPerSec >= 64) return step;
  }
  return 60;
}

function ClipIcon({ kind }: { kind: TimelineClipKind }) {
  const cls = "h-3 w-3";
  if (kind === "template") return <Clapperboard className={cls} />;
  if (kind === "video") return <Video className={cls} />;
  if (kind === "image") return <ImageIcon className={cls} />;
  if (kind === "audio") return <Music2 className={cls} />;
  return <Type className={cls} />;
}

const KIND_STYLE: Record<TimelineClipKind, string> = {
  template: "bg-gradient-to-b from-sky-500 to-blue-600 text-white",
  video: "bg-gradient-to-b from-violet-500 to-indigo-600 text-white",
  image: "bg-gradient-to-b from-emerald-500 to-teal-600 text-white",
  text: "bg-gradient-to-b from-amber-500 to-orange-600 text-white",
  audio: "bg-gradient-to-b from-rose-500/75 to-pink-700/85 text-rose-50",
};

function collectEdges(project: StudioProject, excludeClipId: string, playhead: number): number[] {
  const edges: number[] = [0, playhead];
  for (const track of project.tracks) {
    for (const clip of track.clips) {
      if (clip.id === excludeClipId) continue;
      edges.push(clip.start, clip.start + clip.duration);
    }
  }
  return edges;
}

function snapTime(raw: number, edges: number[], threshold: number): number {
  let best = raw;
  let bestDist = threshold + 1e-9;
  for (const e of edges) {
    const d = Math.abs(raw - e);
    if (d < bestDist) {
      bestDist = d;
      best = e;
    }
  }
  return best;
}

function snapMove(project: StudioProject, clip: StudioClip, rawStart: number, pxPerSec: number, playhead: number, snapOn: boolean): number {
  if (!snapOn) return rawStart;
  const edges = collectEdges(project, clip.id, playhead);
  const th = SNAP_PX / pxPerSec;
  const a = snapTime(rawStart, edges, th);
  const b = snapTime(rawStart + clip.duration, edges, th) - clip.duration;
  const da = Math.abs(a - rawStart);
  const db = Math.abs(b - rawStart);
  if (da <= th && da <= db) return a;
  if (db <= th) return b;
  return rawStart;
}

function beginWindowDrag(
  e: React.PointerEvent,
  onMove: (ev: PointerEvent) => void,
  onEnd?: () => void,
): void {
  e.preventDefault();
  e.stopPropagation();
  const move = (ev: PointerEvent) => onMove(ev);
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    onEnd?.();
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}

function IconButton({
  label,
  testId,
  onClick,
  active,
  disabled,
  danger,
  children,
}: {
  label: string;
  testId?: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-6 w-6 flex-none items-center justify-center rounded-md border border-transparent text-label-2 transition hover:bg-fill hover:text-label",
        active && "border-accent bg-tint text-accent-text",
        danger && "hover:bg-red/20 hover:text-red",
        disabled && "cursor-not-allowed opacity-30 hover:bg-transparent hover:text-label-2",
      )}
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      data-testid={testId}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function StudioTimeline({ project }: { project: StudioProject }) {
  const time = useStudioStore((s) => s.time);
  const selectedClipId = useStudioStore((s) => s.selectedClipId);
  const selectedTrackIndex = useStudioStore((s) => s.selectedTrackIndex);
  const pxPerSec = useStudioStore((s) => s.pxPerSec);
  const snap = useStudioStore((s) => s.snap);
  const scrollRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [viewportW, setViewportW] = useState(960);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => setViewportW(Math.max(200, el.clientWidth));
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const duration = timelineDuration(project);
  const clipCount = project.tracks.reduce((n, t) => n + t.clips.length, 0);
  const step = tickStepFor(pxPerSec);
  const contentW = Math.max(viewportW, Math.ceil(Math.max(duration + 2, 10) * pxPerSec));
  const tickCount = Math.floor(contentW / (step * pxPerSec)) + 1;
  const ticks: number[] = [];
  for (let i = 0; i < tickCount; i++) ticks.push(Math.round(i * step * 1000) / 1000);

  const scrubFromClientX = (clientX: number) => {
    const inner = innerRef.current;
    if (!inner) return;
    const rect = inner.getBoundingClientRect();
    const st = useStudioStore.getState();
    const dur = st.project ? timelineDuration(st.project) : 0;
    st.setPlaying(false);
    st.setTime(clamp((clientX - rect.left) / st.pxPerSec, 0, dur));
  };

  const onRulerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    beginWindowDrag(e, (ev) => scrubFromClientX(ev.clientX));
    scrubFromClientX(e.clientX);
  };

  const onLaneDown = (e: React.PointerEvent, ti: number) => {
    if (e.button !== 0 || e.target !== e.currentTarget) return;
    const st = useStudioStore.getState();
    st.selectClip(null);
    st.setSelectedTrack(ti);
    beginWindowDrag(e, (ev) => scrubFromClientX(ev.clientX));
    scrubFromClientX(e.clientX);
  };

  const onClipDown = (e: React.PointerEvent, clip: StudioClip, ti: number) => {
    if (e.button !== 0) return;
    const st = useStudioStore.getState();
    st.selectClip(clip.id, ti);
    const track = st.project?.tracks[ti];
    if (!track || track.locked) return;
    const startX = e.clientX;
    const origStart = clip.start;
    let moved = false;
    beginWindowDrag(e, (ev) => {
      const dx = ev.clientX - startX;
      if (!moved && Math.abs(dx) < 3) return;
      moved = true;
      const s = useStudioStore.getState();
      if (!s.project) return;
      const raw = Math.max(0, origStart + dx / s.pxPerSec);
      const snapped = snapMove(s.project, clip, raw, s.pxPerSec, s.time, s.snap);
      const maxStart = Math.max(0, MAX_TIMELINE_DURATION - clip.duration);
      s.moveClip(clip.id, clamp(snapped, 0, maxStart), `drag:clip:${clip.id}`);
    });
  };

  const onTrimDown = (side: "start" | "end") => (e: React.PointerEvent, clip: StudioClip, ti: number) => {
    if (e.button !== 0) return;
    const st = useStudioStore.getState();
    st.selectClip(clip.id, ti);
    if (st.project?.tracks[ti]?.locked) return;
    const startX = e.clientX;
    const origStart = clip.start;
    const origEnd = clip.start + clip.duration;
    beginWindowDrag(e, (ev) => {
      const s = useStudioStore.getState();
      const p = s.project;
      if (!p) return;
      const dt = (ev.clientX - startX) / s.pxPerSec;
      const edges = collectEdges(p, clip.id, s.time);
      const th = SNAP_PX / s.pxPerSec;
      if (side === "start") {
        const raw = origStart + dt;
        const ns = s.snap ? snapTime(raw, edges, th) : raw;
        s.trimClipStart(clip.id, Math.max(0, ns), `drag:trim:${clip.id}:start`);
      } else {
        const raw = origEnd + dt;
        const ne = s.snap ? snapTime(raw, edges, th) : raw;
        s.trimClipEnd(clip.id, ne, `drag:trim:${clip.id}:end`);
      }
    });
  };

  const gridBg = {
    backgroundImage: "linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px)",
    backgroundSize: `${step * pxPerSec}px 100%`,
  };

  const playheadX = Math.min(time, Math.max(duration, time)) * pxPerSec;

  return (
    <section className="panel flex min-h-0 flex-col overflow-hidden" aria-label="Timeline Studio" data-testid="studio-timeline">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-separator px-3 py-2">
        <div className="mr-1 flex items-center gap-2 text-xs font-semibold">
          <Film className="h-4 w-4 text-accent-text" />
          Timeline
          <span className="font-mono text-[11px] font-normal text-label-2" data-testid="timeline-duration">
            {formatClock(duration, true)} · {clipCount} {clipCount === 1 ? "clip" : "clips"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn btn-ghost btn-sm !px-2"
            onClick={() => {
              const s = useStudioStore.getState();
              if (s.selectedClipId) s.splitSelected(s.time);
            }}
            title="Split selected clip in playhead (S)"
            data-testid="timeline-split"
          >
            <Scissors className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Split</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm !px-2"
            onClick={() => useStudioStore.getState().duplicateSelected()}
            title="Duplicate selected clips"
            data-testid="timeline-duplicate"
          >
            <Copy className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Duplikat</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm !px-2 text-red/90 hover:text-red"
            onClick={() => useStudioStore.getState().deleteSelected()}
            title="Delete selected clips (Delete)"
            data-testid="timeline-delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
        <div className="hidden h-5 w-px bg-fill sm:block" />
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn btn-ghost btn-sm !px-2"
            onClick={() => useStudioStore.getState().addEmptyTrack("visual")}
            title="Add an empty visual track"
            data-testid="timeline-add-visual"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Track visual</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm !px-2"
            onClick={() => useStudioStore.getState().addEmptyTrack("audio")}
            title="Add an empty audio track"
            data-testid="timeline-add-audio"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Track audio</span>
          </button>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            className={cn("btn btn-ghost btn-sm !px-2", snap && "!border-accent !bg-tint !text-accent-text")}
            aria-pressed={snap}
            onClick={() => useStudioStore.getState().setSnap(!snap)}
            title="Snapping to edge of clip & playhead"
            data-testid="timeline-snap"
          >
            <Magnet className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Snap</span>
          </button>
          <IconButton label="Perkecil zoom timeline" testId="timeline-zoom-out" onClick={() => useStudioStore.getState().setPxPerSec(pxPerSec / 1.25)}>
            <ZoomOut className="h-3.5 w-3.5" />
          </IconButton>
          <input
            type="range"
            className="range w-20 sm:w-28"
            min={12}
            max={320}
            step={1}
            value={pxPerSec}
            aria-label="Timeline zoom (pixels per second)"
            data-testid="timeline-zoom"
            onChange={(e) => useStudioStore.getState().setPxPerSec(Number(e.target.value))}
          />
          <IconButton label="Perbesar zoom timeline" testId="timeline-zoom-in" onClick={() => useStudioStore.getState().setPxPerSec(pxPerSec * 1.25)}>
            <ZoomIn className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Track headers */}
        <div className="w-[148px] flex-none border-r border-separator bg-grouped sm:w-[168px]" data-testid="timeline-headers">
          <div className="flex items-center px-3 text-[10px] font-semibold uppercase tracking-wider text-label-3" style={{ height: RULER_H }}>
            Track
          </div>
          {project.tracks.map((track, ti) => {
            const sameKind = project.tracks.filter((t) => t.kind === track.kind);
            const selectedTrack = selectedTrackIndex === ti;
            return (
              <div
                key={track.id}
                className={cn(
                  "flex flex-col justify-center gap-1 border-b border-separator px-2 transition",
                  selectedTrack && "bg-tint",
                )}
                style={{ height: track.kind === "visual" ? LANE_VISUAL_H : LANE_AUDIO_H }}
                data-testid={`track-header-${ti}`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "flex h-5 w-5 flex-none items-center justify-center rounded-md border border-separator",
                      track.kind === "visual" ? "bg-tint text-accent-text" : "bg-rose-400/15 text-rose-200",
                    )}
                  >
                    {track.kind === "visual" ? <Clapperboard className="h-3 w-3" /> : <Music2 className="h-3 w-3" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-label" title={track.name}>
                    {track.name}
                  </span>
                  <span className="font-mono text-[10px] text-label-3">{track.clips.length}</span>
                </div>
                <div className="flex items-center gap-0.5">
                  <IconButton
                    label={track.hidden ? "Show tracks" : "Hide tracks"}
                    testId={`track-hide-${ti}`}
                    active={track.hidden}
                    onClick={() => useStudioStore.getState().toggleTrackFlag(ti, "hidden")}
                  >
                    {track.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </IconButton>
                  <IconButton
                    label={track.locked ? "Unlock tracks" : "Kunci track"}
                    testId={`track-lock-${ti}`}
                    active={track.locked}
                    onClick={() => useStudioStore.getState().toggleTrackFlag(ti, "locked")}
                  >
                    {track.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  </IconButton>
                  {track.kind === "audio" ? (
                    <IconButton
                      label={track.muted ? "Turn on the track sound" : "Bisukan track"}
                      testId={`track-mute-${ti}`}
                      active={track.muted}
                      onClick={() => useStudioStore.getState().toggleTrackFlag(ti, "muted")}
                    >
                      {track.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    </IconButton>
                  ) : null}
                  <IconButton
                    label="Raise the track (further forward)"
                    testId={`track-up-${ti}`}
                    disabled={ti === 0}
                    onClick={() => useStudioStore.getState().moveTrackBy(ti, -1)}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton
                    label="Lower the track (further back)"
                    testId={`track-down-${ti}`}
                    disabled={ti === project.tracks.length - 1}
                    onClick={() => useStudioStore.getState().moveTrackBy(ti, 1)}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton
                    label="Delete empty tracks"
                    testId={`track-remove-${ti}`}
                    disabled={track.clips.length > 0 || sameKind.length <= 1}
                    danger
                    onClick={() => useStudioStore.getState().removeEmptyTrack(ti)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
              </div>
            );
          })}
        </div>

        {/* Scrollable lanes */}
        <div ref={scrollRef} className="scroll-thin min-w-0 flex-1 overflow-x-auto overflow-y-hidden" data-testid="timeline-scroll">
          <div ref={innerRef} className="relative select-none" style={{ width: contentW }}>
            <div
              className="relative cursor-col-resize border-b border-separator bg-grouped"
              style={{ height: RULER_H }}
              onPointerDown={onRulerDown}
              data-testid="timeline-ruler"
              title="Click or drag to move the playhead"
            >
              {ticks.map((t) => (
                <div key={t} className="pointer-events-none absolute top-0" style={{ left: t * pxPerSec }}>
                  <span className="absolute left-0 top-0 h-2 w-px bg-fill" />
                  <span className="absolute left-1 top-[7px] whitespace-nowrap font-mono text-[10px] leading-none text-label-2">
                    {step >= 1 ? formatClock(t) : `${t.toFixed(2).replace(/0$/, "")}s`}
                  </span>
                </div>
              ))}
            </div>

            {project.tracks.map((track, ti) => (
              <div
                key={track.id}
                className={cn(
                  "relative border-b border-separator",
                  track.hidden && "opacity-40",
                  selectedTrackIndex === ti && "bg-fill-2",
                )}
                style={{ height: track.kind === "visual" ? LANE_VISUAL_H : LANE_AUDIO_H, ...gridBg }}
                data-track-index={ti}
                onPointerDown={(e) => onLaneDown(e, ti)}
              >
                {track.clips.map((clip) => {
                  const selected = clip.id === selectedClipId;
                  const w = Math.max(10, clip.duration * pxPerSec);
                  return (
                    <div
                      key={clip.id}
                      data-testid="studio-clip"
                      data-clip-id={clip.id}
                      data-kind={clip.kind}
                      data-track-index={ti}
                      data-start={clip.start.toFixed(3)}
                      data-duration={clip.duration.toFixed(3)}
                      data-selected={selected ? "true" : "false"}
                      className={cn(
                        "group absolute bottom-1.5 top-1.5 z-10 flex touch-none select-none items-center overflow-hidden rounded-lg border text-[11px] font-semibold shadow-md transition-[box-shadow,border-color]",
                        KIND_STYLE[clip.kind],
                        selected
                          ? "z-20 border-label ring-2 ring-accent"
                          : "border-separator hover:border-label-3",
                        track.locked ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing",
                        clip.muted && "opacity-55",
                      )}
                      style={{ left: clip.start * pxPerSec, width: w }}
                      title={`${clip.name} · ${clip.start.toFixed(2)}–${clipEnd(clip).toFixed(2)}s${
                        track.locked ? " (track terkunci)" : ""
                      }`}
                      onPointerDown={(e) => onClipDown(e, clip, ti)}
                    >
                      <span className="ml-1.5 flex h-5 w-5 flex-none items-center justify-center rounded-md bg-grouped">
                        <ClipIcon kind={clip.kind} />
                      </span>
                      <span className="ml-1 min-w-0 flex-1 truncate px-1 drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]">
                        {clip.name}
                      </span>
                      {clip.muted || (track.kind === "audio" && track.muted) ? (
                        <VolumeX className="mr-1.5 h-3 w-3 flex-none opacity-80" />
                      ) : null}
                      {clip.keyframes.length > 0 ? (
                        <span className="mr-1.5 hidden flex-none items-center gap-0.5 rounded bg-grouped px-1 py-0.5 font-mono text-[9px] text-label sm:inline-flex">
                          <Magnet className="h-2.5 w-2.5" />
                          {clip.keyframes.length}
                        </span>
                      ) : null}
                      <span
                        data-handle="start"
                        data-testid="clip-trim-start"
                        title="Trim the beginning of the clip"
                        className="absolute inset-y-0 left-0 z-10 w-1.5 cursor-ew-resize bg-transparent transition group-hover:bg-fill"
                        onPointerDown={(e) => onTrimDown("start")(e, clip, ti)}
                      />
                      <span
                        data-handle="end"
                        data-testid="clip-trim-end"
                        title="Trim the end of the clip"
                        className="absolute inset-y-0 right-0 z-10 w-1.5 cursor-ew-resize bg-transparent transition group-hover:bg-fill"
                        onPointerDown={(e) => onTrimDown("end")(e, clip, ti)}
                      />
                    </div>
                  );
                })}
              </div>
            ))}

            {clipCount === 0 ? (
              <div className="pointer-events-none absolute inset-x-0 flex items-center justify-center px-4 text-center text-xs text-label-2" style={{ top: RULER_H + 18 }}>
                Empty timeline. Import video/audio or add a template &amp; text from the right panel.
              </div>
            ) : null}

            <div
              className="pointer-events-none absolute bottom-0 top-0 z-30 w-px bg-accent shadow-[0_0_10px_rgba(0,122,255,0.45)]"
              style={{ left: playheadX }}
              data-testid="studio-playhead"
            >
              <span className="absolute -left-[5px] top-0 h-2.5 w-2.5 rounded-b-full bg-accent" />
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-separator px-3 py-1.5 text-[11px] leading-relaxed text-label-2">
        Drag clips to move, drag their edges to trim, click the ruler to move the playhead. Max 3 minutes.
      </div>
    </section>
  );
}
