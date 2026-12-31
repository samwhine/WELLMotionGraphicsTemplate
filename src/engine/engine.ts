import { clamp, clamp01, ease } from "./easing";
import { hash01, makeRng } from "./random";
import { bool, hasEffect, num, str, strList } from "./schema";
import { themeFor } from "./theme";
import { contentTiming, frameTransform, neutralTransform, type ContentTiming, type FrameTransform } from "./timing";
import { hexToRgba, withActiveFont, withAlpha } from "./draw";
import { fontStackFor } from "./fonts";
import type { Params, RenderAssets, RenderContext, SafeRect, TemplateDef, Theme } from "./types";

const scratches = new Map<string, HTMLCanvasElement>();

function scratch(key: string, w: number, h: number): HTMLCanvasElement {
  let c = scratches.get(key);
  if (!c) {
    c = document.createElement("canvas");
    scratches.set(key, c);
  }
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  return c;
}

export function clearScratchCache(): void {
  scratches.clear();
}

export function safeRectFor(params: Params, W: number, H: number): SafeRect {
  const m = bool(params, "safeArea", false) ? Math.min(W, H) * 0.06 : 0;
  return { x: m, y: m, w: W - m * 2, h: H - m * 2 };
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  params: Params,
  theme: Theme,
  W: number,
  H: number,
): void {
  const bg = str(params, "bg", "preset");
  if (bg === "transparent") return;
  ctx.save();
  if (bg === "green") {
    // Chroma-key green screen, ready for keying in a video editor.
    ctx.fillStyle = "#00b140";
    ctx.fillRect(0, 0, W, H);
  } else if (bg === "solid") {
    ctx.fillStyle = str(params, "bg1", "#0b0d12");
    ctx.fillRect(0, 0, W, H);
  } else if (bg === "gradient") {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, str(params, "bg1", "#0b0d12"));
    g.addColorStop(1, str(params, "bg2", "#171b26"));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, theme.bgPreset[0]);
    g.addColorStop(1, theme.bgPreset[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const r = Math.max(W, H) * 0.6;
    const glow = ctx.createRadialGradient(W * 0.18, H * 0.12, 0, W * 0.18, H * 0.12, r);
    glow.addColorStop(0, withAlpha(theme.accent, theme.dark ? 0.16 : 0.1));
    glow.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

export function renderTemplateContent(
  ctx: CanvasRenderingContext2D,
  template: TemplateDef,
  params: Params,
  t: number,
  W: number,
  H: number,
  assets: RenderAssets,
  theme: Theme,
  duration?: number,
): void {
  const dur = duration ?? template.getDuration(params);
  const safe = safeRectFor(params, W, H);
  const rc: RenderContext = {
    ctx,
    t,
    duration: dur,
    width: W,
    height: H,
    params,
    assets,
    theme,
    safe,
    u: Math.min(W, H) / 1080,
  };
  ctx.save();
  template.render(rc);
  ctx.restore();
}

/* ------------------------------- layer effects ------------------------------- */

function applyTypewriter(ctx: CanvasRenderingContext2D, W: number, H: number, params: Params, t: number, dur: number): void {
  const timing = contentTiming({ t, duration: dur, params });
  const p = clamp01(timing.local / Math.max(0.4, timing.avail * 0.6));
  if (p >= 1) return;
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = "#fff";
  const edge = W * p;
  ctx.fillRect(0, 0, edge, H);
  // Soft leading edge so text doesn't pop in hard.
  const g = ctx.createLinearGradient(edge - 24, 0, edge + 6, 0);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(edge - 24, 0, 30, H);
  ctx.restore();
  // Caret
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = withAlpha("#ffffff", 0.85);
  ctx.fillRect(edge - 6, H * 0.08, 6, H * 0.84);
  ctx.restore();
}

function applyStaggerReveal(ctx: CanvasRenderingContext2D, W: number, H: number, params: Params, t: number, dur: number): void {
  const timing = contentTiming({ t, duration: dur, params });
  const lead = clamp01(timing.local / Math.max(0.4, timing.avail * 0.5)) * 1.15;
  if (lead >= 1) return;
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const edge = Math.max(0, lead - 0.12);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(clamp01(edge), "rgba(255,255,255,1)");
  g.addColorStop(clamp01(lead), "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function applyGlitch(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, name: string, accent: string): void {
  const frame = Math.floor(t * 14);
  const gate = hash01(frame, 4.2);
  if (gate < 0.68) return;
  const copy = scratch(name, W, H);
  const cctx = copy.getContext("2d");
  if (!cctx) return;
  cctx.clearRect(0, 0, W, H);
  cctx.drawImage(ctx.canvas, 0, 0);
  const strips = 3 + Math.floor(hash01(frame, 9.1) * 4);
  ctx.save();
  for (let i = 0; i < strips; i++) {
    const y = hash01(frame + i * 7, 2.2) * H;
    const h = (0.02 + hash01(frame + i * 3, 5.5) * 0.09) * H;
    const dx = (hash01(frame + i, 8.8) - 0.5) * W * 0.08;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, W, h);
    ctx.clip();
    ctx.globalAlpha = 0.65;
    ctx.drawImage(copy, dx, 0);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = i % 2 === 0 ? accent : "#ff3b6b";
    ctx.fillRect(0, y, W, h * 0.35);
    ctx.restore();
  }
  ctx.restore();
}

function applySweeps(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, params: Params, theme: Theme): void {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  if (hasEffect(params, "gradient-sweep")) {
    const cycle = 1.7;
    const p = (t % cycle) / cycle;
    const cx = -W * 0.25 + p * W * 1.5;
    const band = W * 0.22;
    const g = ctx.createLinearGradient(cx - band, 0, cx + band, 0);
    g.addColorStop(0, hexToRgba(theme.accent, 0));
    g.addColorStop(0.4, hexToRgba(theme.accent, 0.55));
    g.addColorStop(0.5, "rgba(255,255,255,0.75)");
    g.addColorStop(0.6, hexToRgba(theme.accent, 0.45));
    g.addColorStop(1, hexToRgba(theme.accent, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (hasEffect(params, "glass")) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "rgba(255,255,255,0.22)");
    g.addColorStop(0.28, "rgba(255,255,255,0.04)");
    g.addColorStop(0.62, "rgba(255,255,255,0)");
    g.addColorStop(0.8, "rgba(255,255,255,0.14)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // moving highlight shimmer
    const p = (t % 2.6) / 2.6;
    const x = -W * 0.3 + p * W * 1.6;
    const sh = ctx.createLinearGradient(x - W * 0.1, 0, x + W * 0.1, 0);
    sh.addColorStop(0, "rgba(255,255,255,0)");
    sh.addColorStop(0.5, "rgba(255,255,255,0.2)");
    sh.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function applyLayerEffects(ctx: CanvasRenderingContext2D, W: number, H: number, params: Params, t: number, dur: number, theme: Theme): void {
  const fx = strList(params, "effects");
  if (fx.includes("typewriter")) applyTypewriter(ctx, W, H, params, t, dur);
  if (fx.includes("stagger")) applyStaggerReveal(ctx, W, H, params, t, dur);
  if (fx.includes("glitch")) applyGlitch(ctx, W, H, t, "glitch", theme.accent);
  if (fx.includes("gradient-sweep") || fx.includes("glass")) applySweeps(ctx, W, H, t, params, theme);
}

/* ------------------------------- frame overlays ------------------------------- */

let grainTile: HTMLCanvasElement | null = null;

function getGrainTile(): HTMLCanvasElement | null {
  if (grainTile) return grainTile;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 160;
  const g = c.getContext("2d");
  if (!g) return null;
  const img = g.createImageData(160, 160);
  const rng = makeRng(424242);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(rng() * 255);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}

function drawConfetti(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, timing: ContentTiming, accent: string): void {
  const colors = [accent, "#ffd166", "#ef476f", "#06d6a0", "#ffffff", "#ff9f1c"];
  const local = timing.local;
  if (local < 0) return;
  const u = Math.min(W, H) / 1080;
  ctx.save();
  for (let i = 0; i < 72; i++) {
    const delay = hash01(i, 1) * 0.9;
    const life = local - delay;
    if (life < 0) continue;
    const x0 = hash01(i, 2) * W;
    const vx = (hash01(i, 3) - 0.5) * 160 * u;
    const vy = (240 + hash01(i, 4) * 320) * u;
    const x = x0 + vx * life;
    const y = -40 * u + vy * life * 0.75 + 60 * u * life * life * 0.2;
    if (y > H + 50 * u) continue;
    const rot = hash01(i, 5) * Math.PI * 2 + life * (3 + hash01(i, 6) * 5);
    const w = (8 + hash01(i, 7) * 10) * u;
    const h = w * (0.4 + hash01(i, 8) * 0.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = colors[i % colors.length];
    ctx.scale(1, 0.6 + 0.4 * Math.sin(life * 6 + i));
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.restore();
}

function drawSparkles(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, accent: string): void {
  const u = Math.min(W, H) / 1080;
  ctx.save();
  for (let i = 0; i < 28; i++) {
    const x = hash01(i, 11) * W;
    const y = hash01(i, 12) * H;
    const phase = hash01(i, 13) * Math.PI * 2;
    const tw = Math.pow(Math.max(0, Math.sin(t * (2.2 + hash01(i, 14) * 2.4) + phase)), 2);
    if (tw < 0.05) continue;
    const r = (10 + hash01(i, 15) * 26) * u * tw;
    const color = i % 3 === 0 ? accent : "#ffffff";
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = tw * 0.85;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const rr = k % 2 === 0 ? r : r * 0.22;
      const a = (k * Math.PI) / 4;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawLightSweep(ctx: CanvasRenderingContext2D, W: number, H: number, t: number): void {
  const cycle = 2.4;
  const p = (t % cycle) / cycle;
  const x = -W * 0.35 + p * W * 1.7;
  const band = W * 0.2;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const g = ctx.createLinearGradient(x - band, -H * 0.2, x + band, H * 1.2);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.5, "rgba(255,255,255,0.22)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function applyFrameOverlays(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  params: Params,
  t: number,
  dur: number,
  theme: Theme,
  transparentBg: boolean,
): void {
  const fx = strList(params, "effects");
  const timing = contentTiming({ t, duration: dur, params });
  if (fx.includes("confetti")) drawConfetti(ctx, W, H, t, timing, theme.accent);
  if (fx.includes("sparkle")) drawSparkles(ctx, W, H, t, theme.accent);
  if (fx.includes("light-sweep")) drawLightSweep(ctx, W, H, t);
  if (fx.includes("vignette") && !transparentBg) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.hypot(W, H) * 0.58);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.42)");
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (fx.includes("grain")) {
    const tile = getGrainTile();
    const pattern = tile ? ctx.createPattern(tile, "repeat") : null;
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = 0.075;
      const frame = Math.floor(t * 24);
      const ox = (frame * 37) % 160;
      const oy = (frame * 53) % 160;
      ctx.translate(-ox, -oy);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, W + 160, H + 160);
      ctx.restore();
    }
  }
}

/* --------------------------------- compositing --------------------------------- */

function buildLayer(
  canvas: HTMLCanvasElement,
  template: TemplateDef,
  params: Params,
  t: number,
  W: number,
  H: number,
  assets: RenderAssets,
  theme: Theme,
  dur: number,
): CanvasRenderingContext2D | null {
  const lctx = canvas.getContext("2d");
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
  renderTemplateContent(lctx, template, params, t, W, H, assets, theme, dur);
  applyLayerEffects(lctx, W, H, params, t, dur, theme);
  return lctx;
}

interface ExtraMods {
  alpha: number;
  scale: number;
  tx: number;
  peel: number | null;
}

function transitionMods(params: Params, t: number, dur: number, W: number): ExtraMods {
  const mods: ExtraMods = { alpha: 1, scale: 1, tx: 0, peel: null };
  const fx = strList(params, "effects");
  const timing = contentTiming({ t, duration: dur, params });
  const p = clamp01(timing.local / Math.max(0.35, Math.min(0.7, timing.avail * 0.45)));
  const eased = ease("expo-out", p);
  if (fx.includes("crossfade")) mods.alpha *= p;
  if (fx.includes("zoom")) {
    mods.alpha *= p;
    mods.scale *= 1 + 0.14 * (1 - eased);
  }
  if (fx.includes("push")) {
    mods.alpha *= p;
    mods.tx += (1 - eased) * W * 0.22;
  }
  if (fx.includes("page-curl")) mods.peel = p;
  return mods;
}

function compositeLayer(
  ctx: CanvasRenderingContext2D,
  layer: HTMLCanvasElement,
  params: Params,
  ft: FrameTransform,
  mods: ExtraMods,
  theme: Theme,
  W: number,
  H: number,
  weight: number,
): void {
  const alpha = clamp01(ft.alpha * mods.alpha) * weight;
  if (alpha <= 0.001) return;
  const safe = bool(params, "safeArea", false) ? 0.92 : 1;
  const userScale = clamp(num(params, "scale", 1), 0.05, 5) * safe * mods.scale;
  const px = num(params, "posX", 0) * W + ft.tx + mods.tx;
  const py = num(params, "posY", 0) * H + ft.ty;
  const fx = strList(params, "effects");
  const scaleForShadow = userScale * Math.min(W, H) * 0.001;

  ctx.save();
  ctx.globalAlpha = alpha;
  if (ft.blur > 0.05) ctx.filter = `blur(${ft.blur.toFixed(2)}px)`;

  // Frame-space clips for wipe / mask reveal / page reveal.
  const wipe = ft.wipe;
  const mask = ft.mask;
  const peel = mods.peel;
  if ((wipe !== null && wipe < 1) || (mask !== null && mask < 1) || (peel !== null && peel < 1)) {
    ctx.beginPath();
    if (wipe !== null && wipe < 1) ctx.rect(0, 0, W * clamp01(wipe), H);
    else if (mask !== null && mask < 1) {
      const maxR = Math.hypot(W, H) / 2 + 40;
      const r = ease("ease-out", clamp01(mask)) * maxR;
      ctx.arc(W / 2, H / 2, Math.max(0.01, r), 0, Math.PI * 2);
    } else if (peel !== null) {
      const p = clamp01(peel);
      const xTop = (p * 1.35 - 0.35) * W;
      const xBottom = xTop + H * 0.35 * (1 - p * 0.4);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.max(0, xTop), 0);
      ctx.lineTo(Math.max(0, xBottom), H);
      ctx.lineTo(0, H);
      ctx.closePath();
    }
    ctx.clip();
  }

  ctx.translate(W / 2 + px, H / 2 + py);
  ctx.scale(ft.scaleX * userScale, ft.scaleY * userScale);
  ctx.translate(-W / 2, -H / 2);

  const glow = fx.includes("glow");
  const shadow = fx.includes("shadow");
  if (glow || shadow) {
    ctx.save();
    if (glow) {
      ctx.shadowColor = withAlpha(theme.accent, 0.8);
      ctx.shadowBlur = 46 * Math.max(0.4, scaleForShadow);
    }
    if (shadow) {
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 34 * Math.max(0.4, scaleForShadow);
      ctx.shadowOffsetY = 16 * Math.max(0.4, scaleForShadow);
    }
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  }
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}

export interface RenderFrameOptions {
  /** Skip the background entirely (used for WebM/ZIP alpha exports). */
  forceTransparent?: boolean;
  /** Skip the template-level enter/exit transform (Studio composites its own layer transition). */
  skipEnterExit?: boolean;
  /** Global font picker id; empty/undefined keeps each template's own typography. */
  fontId?: string | null;
}

/**
 * The single render entry point shared by preview, template export and Studio.
 * Deterministic: output depends only on the inputs and canvas size.
 */
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  template: TemplateDef,
  params: Params,
  t: number,
  W: number,
  H: number,
  assets: RenderAssets,
  opts: RenderFrameOptions = {},
): void {
  withActiveFont(fontStackFor(opts.fontId), () => renderFrameCore(ctx, template, params, t, W, H, assets, opts));
}

function renderFrameCore(
  ctx: CanvasRenderingContext2D,
  template: TemplateDef,
  params: Params,
  t: number,
  W: number,
  H: number,
  assets: RenderAssets,
  opts: RenderFrameOptions = {},
): void {
  const dur = template.getDuration(params);
  const theme = themeFor(params);
  const fx = strList(params, "effects");
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.clearRect(0, 0, W, H);
  ctx.restore();

  const transparentBg = opts.forceTransparent === true || str(params, "bg", "preset") === "transparent";
  if (!opts.forceTransparent) drawBackground(ctx, params, theme, W, H);

  const blurred = fx.includes("motion-blur");
  const samples = blurred ? [-0.012, 0, 0.012] : [0];
  const weights = blurred ? [0.25, 0.5, 0.25] : [1];
  const names = ["mb0", "layer", "mb1"];

  for (let i = 0; i < samples.length; i++) {
    const st = Math.max(0, t + samples[i]);
    const key = blurred ? names[i] : "layer";
    const layer = scratch("fx:" + key, W, H);
    if (!buildLayer(layer, template, params, st, W, H, assets, theme, dur)) continue;
    const ft = opts.skipEnterExit ? neutralTransform() : frameTransform(params, dur, st, W, H);
    const mods = transitionMods(params, st, dur, W);
    compositeLayer(ctx, layer, params, ft, mods, theme, W, H, weights[i]);
  }

  applyFrameOverlays(ctx, W, H, params, t, dur, theme, transparentBg);

  // page-turn edge shading
  const mods = transitionMods(params, t, dur, W);
  if (mods.peel !== null && mods.peel < 1) {
    const p = clamp01(mods.peel);
    const xTop = Math.max(0, (p * 1.35 - 0.35) * W);
    const xBottom = xTop + H * 0.35 * (1 - p * 0.4);
    ctx.save();
    ctx.globalAlpha = 0.32 * (1 - p);
    const w = Math.min(W, H) * 0.16;
    const g = ctx.createLinearGradient(xTop, 0, xTop + w, 0);
    g.addColorStop(0, "rgba(0,0,0,0.6)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(xTop, 0);
    ctx.lineTo(xBottom, H);
    ctx.lineTo(xBottom + w, H);
    ctx.lineTo(xTop + w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** Static frame for feed slides: background + template content with position/scale, no enter/exit or animated effects. */
export function renderStaticFrame(
  ctx: CanvasRenderingContext2D,
  template: TemplateDef,
  params: Params,
  t: number,
  W: number,
  H: number,
  assets: RenderAssets,
  opts: RenderFrameOptions = {},
): void {
  withActiveFont(fontStackFor(opts.fontId), () => renderStaticFrameCore(ctx, template, params, t, W, H, assets, opts));
}

function renderStaticFrameCore(
  ctx: CanvasRenderingContext2D,
  template: TemplateDef,
  params: Params,
  t: number,
  W: number,
  H: number,
  assets: RenderAssets,
  opts: RenderFrameOptions = {},
): void {
  const theme = themeFor(params);
  const dur = template.getDuration(params);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.clearRect(0, 0, W, H);
  ctx.restore();
  if (!opts.forceTransparent) drawBackground(ctx, params, theme, W, H);
  const layer = scratch("static:layer", W, H);
  if (!buildLayer(layer, template, params, t, W, H, assets, theme, dur)) return;
  const safe = bool(params, "safeArea", false) ? 0.92 : 1;
  const userScale = clamp(num(params, "scale", 1), 0.05, 5) * safe;
  const px = num(params, "posX", 0) * W;
  const py = num(params, "posY", 0) * H;
  ctx.save();
  ctx.translate(W / 2 + px, H / 2 + py);
  ctx.scale(userScale, userScale);
  ctx.translate(-W / 2, -H / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}

/** Convenience for single-frame image exports (JPG/PNG). */
export function renderFrameToCanvas(
  canvas: HTMLCanvasElement,
  template: TemplateDef,
  params: Params,
  t: number,
  W: number,
  H: number,
  assets: RenderAssets,
  opts: RenderFrameOptions = {},
): void {
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
  renderFrame(ctx, template, params, t, W, H, assets, opts);
}
