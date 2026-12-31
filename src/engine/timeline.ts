import { clamp, clamp01, ease, lerp, type EasingName } from "./easing";
import { drawParagraph, drawPhotoCover, fillRR, fontString, imageSize, withAlpha, wrapLines } from "./draw";
import { renderFrame } from "./engine";
import { hash01 } from "./random";
import { themeFor } from "./theme";
import { frameTransform } from "./timing";
import type { Params, RenderAssets, TemplateDef, Theme } from "./types";

export const MAX_TIMELINE_DURATION = 180;
export const MAX_CLIP_DURATION = 180;

export type TimelineClipKind = "template" | "video" | "image" | "audio" | "text";
export type TrackKind = "visual" | "audio";

export interface Keyframe {
  id: string;
  /** Seconds relative to clip start. */
  time: number;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  easing: EasingName;
}

export interface StudioClip {
  id: string;
  kind: TimelineClipKind;
  name: string;
  /** Timeline start in seconds. */
  start: number;
  /** Visible length on the timeline in seconds. */
  duration: number;
  /** Offset into the source media (seconds) for video/audio/template trims. */
  trimStart: number;
  /** Full duration of the source media, when known. */
  sourceDuration?: number;

  // Transform in composition pixels (relative to project native size, origin = frame centre).
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;

  volume: number;
  muted: boolean;

  keyframes: Keyframe[];

  enter: string;
  exit: string;
  enterDur: number;
  exitDur: number;
  easing: EasingName;
  spring: string;
  effects: string[];

  // Content
  templateId?: string;
  params?: Params;
  assetId?: string;
  text?: string;
  color?: string;
  fontSize?: number;
  fontWeight?: number;
  background?: string;
  fit?: "cover" | "contain";
}

export interface StudioTrack {
  id: string;
  name: string;
  kind: TrackKind;
  clips: StudioClip[];
  locked: boolean;
  hidden: boolean;
  muted: boolean;
}

export interface StudioProject {
  id: string;
  name: string;
  width: number;
  height: number;
  ratio: string;
  fps: number;
  bg: string;
  tracks: StudioTrack[];
}

export interface ClipTransform {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
}

export interface ClipLocation {
  clip: StudioClip;
  track: StudioTrack;
  trackIndex: number;
  clipIndex: number;
}

export function clipEnd(clip: Pick<StudioClip, "start" | "duration">): number {
  return clip.start + clip.duration;
}

export function timelineDuration(project: StudioProject): number {
  let end = 0;
  for (const track of project.tracks) {
    for (const clip of track.clips) end = Math.max(end, clipEnd(clip));
  }
  return clamp(end, 0, MAX_TIMELINE_DURATION);
}

export function findClip(project: StudioProject, clipId: string): ClipLocation | null {
  for (let ti = 0; ti < project.tracks.length; ti++) {
    const track = project.tracks[ti];
    for (let ci = 0; ci < track.clips.length; ci++) {
      if (track.clips[ci].id === clipId) {
        return { clip: track.clips[ci], track, trackIndex: ti, clipIndex: ci };
      }
    }
  }
  return null;
}

/** Interpolates keyframed transform at a local clip time. Base fields are used when there are no keyframes. */
export function clipTransformAt(clip: StudioClip, localTime: number): ClipTransform {
  const base: ClipTransform = {
    x: clip.x,
    y: clip.y,
    scale: clip.scale,
    rotation: clip.rotation,
    opacity: clip.opacity,
  };
  const kfs = clip.keyframes;
  if (!kfs || kfs.length === 0) return base;
  const sorted = [...kfs].sort((a, b) => a.time - b.time);
  const first = sorted[0];
  if (localTime <= first.time) {
    return { x: first.x, y: first.y, scale: first.scale, rotation: first.rotation, opacity: first.opacity };
  }
  const last = sorted[sorted.length - 1];
  if (localTime >= last.time) {
    return { x: last.x, y: last.y, scale: last.scale, rotation: last.rotation, opacity: last.opacity };
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (localTime >= a.time && localTime <= b.time) {
      const span = Math.max(1e-6, b.time - a.time);
      const raw = clamp01((localTime - a.time) / span);
      const p = b.easing === "spring" ? ease("ease-out", raw) : ease(b.easing, raw);
      return {
        x: lerp(a.x, b.x, p),
        y: lerp(a.y, b.y, p),
        scale: lerp(a.scale, b.scale, p),
        rotation: lerp(a.rotation, b.rotation, p),
        opacity: lerp(a.opacity, b.opacity, p),
      };
    }
  }
  return base;
}

export function clipEnterExit(clip: StudioClip, localTime: number, W: number, H: number) {
  const params: Params = {
    delay: 0,
    enter: clip.enter,
    exit: clip.exit,
    enterDur: clip.enterDur,
    exitDur: clip.exitDur,
    easing: clip.easing,
    spring: clip.spring,
  };
  return frameTransform(params, clip.duration, localTime, W, H);
}

/** Returns the active clip layer range for the timeline at time t. */
export function activeClips(project: StudioProject, t: number): { track: StudioTrack; clip: StudioClip; local: number }[] {
  const out: { track: StudioTrack; clip: StudioClip; local: number }[] = [];
  for (const track of project.tracks) {
    if (track.hidden) continue;
    for (const clip of track.clips) {
      if (t >= clip.start && t < clipEnd(clip) && clip.kind !== "audio") {
        out.push({ track, clip, local: t - clip.start });
      }
    }
  }
  return out;
}

export function newClipId(): string {
  return `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function newTrackId(): string {
  return `t${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export interface VisualClipInit {
  kind: Exclude<TimelineClipKind, "audio">;
  name: string;
  start: number;
  duration: number;
  templateId?: string;
  params?: Params;
  assetId?: string;
  text?: string;
  fit?: "cover" | "contain";
}

/** Factory with sensible Studio defaults. */
export function makeClip(init: VisualClipInit | (Omit<VisualClipInit, "kind"> & { kind: "audio"; assetId: string; sourceDuration?: number })): StudioClip {
  const isText = init.kind === "text";
  const clip: StudioClip = {
    id: newClipId(),
    kind: init.kind,
    name: init.name,
    start: Math.max(0, init.start),
    duration: Math.max(0.1, init.duration),
    trimStart: 0,
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
    opacity: 1,
    volume: 1,
    muted: false,
    keyframes: [],
    enter: init.kind === "template" ? "fade" : "fade",
    exit: init.kind === "template" ? "fade" : "fade",
    enterDur: 0.3,
    exitDur: 0.3,
    easing: "ease-out",
    spring: "lembut",
    effects: [],
  };
  if (init.kind === "audio") {
    clip.assetId = init.assetId;
    clip.sourceDuration = init.sourceDuration;
  } else {
    clip.templateId = init.templateId;
    clip.params = init.params;
    clip.assetId = init.assetId;
    clip.text = init.text ?? (isText ? "Teks baru" : undefined);
    clip.fit = init.fit;
    if (isText) {
      clip.color = "#ffffff";
      clip.fontSize = 84;
      clip.fontWeight = 700;
      clip.background = "";
    }
  }
  return clip;
}

export function makeTrack(kind: TrackKind, index: number): StudioTrack {
  return {
    id: newTrackId(),
    name: kind === "audio" ? `Audio ${index}` : `Track ${index}`,
    kind,
    clips: [],
    locked: false,
    hidden: false,
    muted: false,
  };
}

export function makeProject(ratio: string, width: number, height: number, fps: number): StudioProject {
  return {
    id: `p${Date.now().toString(36)}`,
    name: "Studio Project",
    width,
    height,
    ratio,
    fps,
    bg: "#0b0d12",
    tracks: [makeTrack("visual", 1), makeTrack("audio", 1)],
  };
}

/** Keeps clip start/duration inside project bounds and non-negative. */
export function clampClipToTimeline(clip: StudioClip): void {
  clip.start = clamp(clip.start, 0, MAX_TIMELINE_DURATION - 0.1);
  clip.trimStart = Math.max(0, clip.trimStart);
  clip.duration = clamp(clip.duration, 0.1, MAX_TIMELINE_DURATION - clip.start);
  if (clip.sourceDuration != null) {
    clip.trimStart = clamp(clip.trimStart, 0, Math.max(0, clip.sourceDuration - 0.1));
    clip.duration = Math.min(clip.duration, Math.max(0.1, clip.sourceDuration - clip.trimStart));
  }
}

export interface AudioSegment {
  clipId: string;
  assetId: string;
  start: number;
  offset: number;
  duration: number;
  gain: number;
}

/** Pure description of how clips map into the audio mixdown (unit-testable). */
export function collectAudioSegments(project: StudioProject): AudioSegment[] {
  const out: AudioSegment[] = [];
  for (const track of project.tracks) {
    if (track.muted) continue;
    for (const clip of track.clips) {
      if (clip.muted) continue;
      if (clip.kind !== "audio" && clip.kind !== "video") continue;
      if (!clip.assetId) continue;
      out.push({
        clipId: clip.id,
        assetId: clip.assetId,
        start: clip.start,
        offset: clip.trimStart,
        duration: clip.duration,
        gain: clamp(clip.volume, 0, 2),
      });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

export interface TimelineRenderInput {
  project: StudioProject;
  assets: RenderAssets;
  getTemplate: (id: string) => TemplateDef | undefined;
  /** Prefetched video frames keyed by clip id (same pixel size as W×H). */
  videoFrames?: Map<string, CanvasImageSource>;
  forceTransparent?: boolean;
  onMissingAsset?: (clip: StudioClip) => void;
}

const layers = new Map<string, HTMLCanvasElement>();
const masks = new Map<string, HTMLCanvasElement>();

function layerCanvas(key: string, W: number, H: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  let c = layers.get(key);
  if (!c) {
    c = document.createElement("canvas");
    layers.set(key, c);
  }
  if (c.width !== W) c.width = W;
  if (c.height !== H) c.height = H;
  return c;
}

function maskCanvas(key: string, W: number, H: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  let c = masks.get(key);
  if (!c) {
    c = document.createElement("canvas");
    masks.set(key, c);
  }
  if (c.width !== W) c.width = W;
  if (c.height !== H) c.height = H;
  return c;
}

export function clearTimelineCaches(): void {
  layers.clear();
  masks.clear();
}

function layerTheme(accent: string): Theme {
  return themeFor({ style: "dark", accent });
}

function drawTextClip(lctx: CanvasRenderingContext2D, clip: StudioClip, W: number, H: number): void {
  const text = clip.text ?? "";
  if (!text) return;
  const u = Math.min(W, H) / 1080;
  const size = Math.max(10, (clip.fontSize ?? 84) * u);
  const weight = clip.fontWeight ?? 700;
  const color = clip.color || "#ffffff";
  const maxW = W * 0.82;
  const wrapped = wrapLines(lctx, text, maxW, size, weight);
  const lineH = size * 1.24;
  let textW = 0;
  lctx.save();
  lctx.font = fontString(size, weight);
  for (const line of wrapped) textW = Math.max(textW, lctx.measureText(line).width);
  lctx.restore();
  const padX = size * 0.55;
  const padY = size * 0.36;
  const boxW = textW + padX * 2;
  const boxH = wrapped.length * lineH + padY * 2;
  const cx = W / 2;
  const cy = H / 2;
  if (clip.background && clip.background.trim()) {
    fillRR(lctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, Math.min(boxH / 2, size * 0.55), clip.background);
  }
  drawParagraph(lctx, text, cx, cy - (wrapped.length * lineH) / 2, {
    size,
    weight,
    color,
    maxWidth: maxW,
    lineHeight: lineH,
    align: "center",
    shadow: clip.background ? undefined : { color: "rgba(0,0,0,0.35)", blur: size * 0.25, y: size * 0.06 },
  });
}

function applyClipLayerEffects(
  lctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  clip: StudioClip,
  local: number,
  theme: Theme,
): void {
  const fx = Array.isArray(clip.effects) ? clip.effects.filter((x): x is string => typeof x === "string") : [];
  if (fx.includes("glass")) {
    lctx.save();
    lctx.globalCompositeOperation = "source-atop";
    const g = lctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "rgba(255,255,255,0.24)");
    g.addColorStop(0.3, "rgba(255,255,255,0.05)");
    g.addColorStop(0.62, "rgba(255,255,255,0)");
    g.addColorStop(0.82, "rgba(255,255,255,0.14)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    lctx.fillStyle = g;
    lctx.fillRect(0, 0, W, H);
    lctx.restore();
  }
  if (fx.includes("gradient-sweep")) {
    lctx.save();
    lctx.globalCompositeOperation = "source-atop";
    const p = (local % 1.7) / 1.7;
    const cx = -W * 0.25 + p * W * 1.5;
    const band = W * 0.22;
    const g = lctx.createLinearGradient(cx - band, 0, cx + band, 0);
    g.addColorStop(0, withAlpha(theme.accent, 0));
    g.addColorStop(0.45, withAlpha(theme.accent, 0.5));
    g.addColorStop(0.5, "rgba(255,255,255,0.7)");
    g.addColorStop(0.55, withAlpha(theme.accent, 0.45));
    g.addColorStop(1, withAlpha(theme.accent, 0));
    lctx.fillStyle = g;
    lctx.fillRect(0, 0, W, H);
    lctx.restore();
  }
  if (fx.includes("vignette")) {
    lctx.save();
    lctx.globalCompositeOperation = "source-atop";
    const g = lctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.hypot(W, H) * 0.58);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.42)");
    lctx.fillStyle = g;
    lctx.fillRect(0, 0, W, H);
    lctx.restore();
  }
  if (fx.includes("grain")) {
    lctx.save();
    lctx.globalCompositeOperation = "source-atop";
    const count = 420;
    for (let i = 0; i < count; i++) {
      const x = hash01(i, 31) * W;
      const y = hash01(i, 37) * H;
      const s = 1 + hash01(i, 41) * 2.2;
      lctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
      lctx.fillRect(x, y, s, s);
    }
    lctx.restore();
  }
  if (fx.includes("light-sweep")) {
    lctx.save();
    lctx.globalCompositeOperation = "source-atop";
    const p = (local % 2.4) / 2.4;
    const x = -W * 0.35 + p * W * 1.7;
    const band = W * 0.2;
    const g = lctx.createLinearGradient(x - band, -H * 0.2, x + band, H * 1.2);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.25)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    lctx.fillStyle = g;
    lctx.fillRect(0, 0, W, H);
    lctx.restore();
  }
  if (fx.includes("sparkle")) {
    lctx.save();
    lctx.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 22; i++) {
      const x = hash01(i, 51) * W;
      const y = hash01(i, 53) * H;
      const ph = hash01(i, 57) * Math.PI * 2;
      const tw = Math.pow(Math.max(0, Math.sin(local * (2.2 + hash01(i, 59) * 2.4) + ph)), 2);
      if (tw < 0.06) continue;
      const r = (8 + hash01(i, 61) * 22) * (Math.min(W, H) / 1080) * tw;
      lctx.fillStyle = i % 3 === 0 ? withAlpha(theme.accent, tw) : `rgba(255,255,255,${tw * 0.9})`;
      lctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const rr = k % 2 === 0 ? r : r * 0.22;
        const a = (k * Math.PI) / 4;
        if (k === 0) lctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else lctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      lctx.closePath();
      lctx.fill();
    }
    lctx.restore();
  }
  if (fx.includes("confetti")) {
    lctx.save();
    const u = Math.min(W, H) / 1080;
    const colors = [theme.accent, "#ffd166", "#ef476f", "#06d6a0", "#ffffff"];
    for (let i = 0; i < 46; i++) {
      const delay = hash01(i, 61) * 0.7;
      const life = local - delay;
      if (life < 0) continue;
      const x0 = hash01(i, 67) * W + (hash01(i, 69) - 0.5) * 150 * u * life;
      const y = -30 * u + (260 + hash01(i, 71) * 260) * u * life * 0.85;
      if (y > H + 20 * u) continue;
      lctx.save();
      lctx.translate(x0, y);
      lctx.rotate(life * 5 + i);
      lctx.fillStyle = colors[i % colors.length];
      lctx.fillRect(-5 * u, -3 * u, 10 * u, 6 * u);
      lctx.restore();
    }
    lctx.restore();
  }
  if (fx.includes("motion-blur")) {
    const copy = maskCanvas("studio:blur", W, H);
    const cctx = copy?.getContext("2d");
    if (copy && cctx) {
      cctx.setTransform(1, 0, 0, 1, 0, 0);
      cctx.clearRect(0, 0, W, H);
      cctx.drawImage(lctx.canvas, 0, 0);
      lctx.save();
      lctx.globalAlpha *= 0.28;
      lctx.drawImage(copy, -W * 0.012, 0);
      lctx.drawImage(copy, W * 0.012, 0);
      lctx.restore();
    }
  }
}

function buildClipLayer(
  layer: HTMLCanvasElement,
  clip: StudioClip,
  local: number,
  W: number,
  H: number,
  input: TimelineRenderInput,
  theme: Theme,
): CanvasRenderingContext2D | null {
  const lctx = layer.getContext("2d");
  if (!lctx) return null;
  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.globalAlpha = 1;
  lctx.globalCompositeOperation = "source-over";
  lctx.filter = "none";
  lctx.shadowColor = "transparent";
  lctx.shadowBlur = 0;
  lctx.shadowOffsetX = 0;
  lctx.shadowOffsetY = 0;
  lctx.clearRect(0, 0, W, H);

  if (clip.kind === "template") {
    const tpl = clip.templateId ? input.getTemplate(clip.templateId) : undefined;
    if (!tpl) {
      input.onMissingAsset?.(clip);
      return null;
    }
    const params: Params = { ...tpl.defaults, ...(clip.params ?? {}) };
    const dur = tpl.getDuration(params);
    const st = clamp(clip.trimStart + local, 0, Math.max(0, dur - 0.0001));
    // Render template content with the shared engine, skipping its background so studio layers stay composable.
    const inner = layerCanvas("studio:inner", W, H);
    const ictx = inner?.getContext("2d");
    if (!inner || !ictx) return null;
    // Content is composited with no template-level enter/exit: Studio animates the layer itself.
    renderFrame(ictx, tpl, params, st, W, H, input.assets, { forceTransparent: true, skipEnterExit: true });
    lctx.drawImage(inner, 0, 0);
  } else if (clip.kind === "text") {
    drawTextClip(lctx, clip, W, H);
  } else if (clip.kind === "image") {
    const img = input.assets.getImage(clip.assetId);
    if (img) {
      if (clip.fit === "cover") {
        drawPhotoCover(lctx, img, 0, 0, W, H, {});
      } else {
        const size = imageSize(img);
        if (size) {
          const maxW = W * 0.84;
          const maxH = H * 0.84;
          const s = Math.min(maxW / size.w, maxH / size.h);
          const dw = size.w * s;
          const dh = size.h * s;
          lctx.save();
          lctx.shadowColor = "rgba(0,0,0,0.35)";
          lctx.shadowBlur = Math.min(W, H) * 0.03;
          lctx.shadowOffsetY = Math.min(W, H) * 0.012;
          lctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
          lctx.restore();
        }
      }
    }
  } else if (clip.kind === "video") {
    const frame = input.videoFrames?.get(clip.id);
    if (frame) drawPhotoCover(lctx, frame, 0, 0, W, H, {});
  }
  applyClipLayerEffects(lctx, W, H, clip, local, theme);
  return lctx;
}

/**
 * Composites one Studio timeline frame synchronously.
 * Video frames must be prefetched into `input.videoFrames` first (see media.ts).
 */
export function renderTimelineFrame(
  ctx: CanvasRenderingContext2D,
  input: TimelineRenderInput,
  t: number,
  W: number,
  H: number,
): void {
  const { project } = input;
  const theme = layerTheme("#0a84ff");
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.clearRect(0, 0, W, H);
  ctx.restore();

  if (!input.forceTransparent && project.bg && project.bg !== "transparent") {
    ctx.save();
    ctx.fillStyle = project.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  const scaleFactor = W / project.width;

  // Bottom track first; tracks[0] is the topmost layer in the UI.
  for (let ti = project.tracks.length - 1; ti >= 0; ti--) {
    const track = project.tracks[ti];
    if (track.hidden) continue;
    for (const clip of track.clips) {
      if (clip.kind === "audio") continue;
      if (t < clip.start || t >= clipEnd(clip)) continue;
      const local = t - clip.start;
      if (local <= 0 && clip.enter !== "none") continue;
      const layer = layerCanvas(`studio:clip:${clip.id}`, W, H);
      if (!layer) continue;
      const lctx = buildClipLayer(layer, clip, local, W, H, input, theme);
      if (!lctx) continue;

      const tr = clipTransformAt(clip, local);
      const ft = clipEnterExit(clip, local, W, H);
      const alpha = clamp01(tr.opacity) * clamp01(ft.alpha);
      if (alpha <= 0.001) continue;
      const accent = clip.params && typeof clip.params.accent === "string" && clip.params.accent.trim()
        ? clip.params.accent
        : theme.accent;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (ft.blur > 0.05) ctx.filter = `blur(${ft.blur.toFixed(2)}px)`;
      const fx = clip.effects ?? [];
      const glow = fx.includes("glow");
      const shadow = fx.includes("shadow");
      if (glow || shadow) {
        ctx.save();
        if (glow) {
          ctx.shadowColor = withAlpha(accent, 0.8);
          ctx.shadowBlur = 42 * Math.max(0.4, scaleFactor);
        }
        if (shadow) {
          ctx.shadowColor = "rgba(0,0,0,0.5)";
          ctx.shadowBlur = 32 * Math.max(0.4, scaleFactor);
          ctx.shadowOffsetY = 14 * Math.max(0.4, scaleFactor);
        }
        ctx.translate(W / 2 + tr.x * scaleFactor + ft.tx, H / 2 + tr.y * scaleFactor + ft.ty);
        ctx.rotate((tr.rotation * Math.PI) / 180);
        ctx.scale(tr.scale * ft.scaleX, tr.scale * ft.scaleY);
        ctx.translate(-W / 2, -H / 2);
        ctx.drawImage(layer, 0, 0);
        ctx.restore();
      }
      ctx.translate(W / 2 + tr.x * scaleFactor + ft.tx, H / 2 + tr.y * scaleFactor + ft.ty);
      ctx.rotate((tr.rotation * Math.PI) / 180);
      ctx.scale(tr.scale * ft.scaleX, tr.scale * ft.scaleY);
      ctx.translate(-W / 2, -H / 2);
      ctx.drawImage(layer, 0, 0);
      ctx.restore();
    }
  }
}
