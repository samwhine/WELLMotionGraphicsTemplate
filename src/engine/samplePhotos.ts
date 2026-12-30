import { makeRng } from "./random";
import { fillCircle, linearGradient } from "./draw";

interface ScenePalette {
  sky: [string, string, string];
  sun: string;
  far: string;
  mid: string;
  near: string;
  water?: [string, string];
  accent: string;
  kind: "mountains" | "beach" | "forest" | "dunes" | "city" | "lake" | "field";
}

const PALETTES: ScenePalette[] = [
  { sky: ["#1b2a4a", "#7a5c8a", "#f2a27a"], sun: "#ffd9a0", far: "#5d5a86", mid: "#3d3a63", near: "#1f1d3a", accent: "#ffb48a", kind: "mountains" },
  { sky: ["#0f2a4a", "#2a6a95", "#ffb070"], sun: "#fff1c9", far: "#3b6f8f", mid: "#255477", near: "#122c44", water: ["#1c5f86", "#0b2c4a"], accent: "#ffcf8a", kind: "beach" },
  { sky: ["#c8d8d0", "#8fae9d", "#4f7263"], sun: "#f4f7e8", far: "#7f9c8d", mid: "#4c6f5f", near: "#1d3a2e", accent: "#c7e0c2", kind: "forest" },
  { sky: ["#f6c98a", "#e88f5a", "#b9502f"], sun: "#fff0c0", far: "#d98e5f", mid: "#b8653d", near: "#6b3320", accent: "#ffe0a8", kind: "dunes" },
  { sky: ["#070b1c", "#1a2450", "#5b3a7a"], sun: "#ff7ac8", far: "#1d2447", mid: "#121732", near: "#070a18", accent: "#4fd6ff", kind: "city" },
  { sky: ["#263a6b", "#6a7fc0", "#f5b6c9"], sun: "#fff2f6", far: "#8678b8", mid: "#5e4f96", near: "#2c2350", water: ["#8a86c8", "#3a3570"], accent: "#ffd0e0", kind: "lake" },
  { sky: ["#8fd0ff", "#d6efff", "#fff4d6"], sun: "#ffffff", far: "#8ec2d8", mid: "#5e9e7e", near: "#2c6a4a", accent: "#fff1a8", kind: "field" },
  { sky: ["#101b2e", "#274060", "#88a8c4"], sun: "#ffffff", far: "#7d98b3", mid: "#4c6a88", near: "#22344a", accent: "#e6f2ff", kind: "mountains" },
  { sky: ["#052a35", "#0f6a78", "#7fe0d0"], sun: "#f4fff4", far: "#2a9aa0", mid: "#146a7a", near: "#0b3a42", water: ["#1cb0b0", "#07445a"], accent: "#d0fff4", kind: "beach" },
  { sky: ["#3c1c3f", "#a0436a", "#ffb07a"], sun: "#ffe6b0", far: "#8a3d6a", mid: "#5c2750", near: "#2a1130", accent: "#ffc890", kind: "dunes" },
  { sky: ["#1a1a24", "#3d2a4e", "#e05a5a"], sun: "#ffd36e", far: "#45325a", mid: "#2e2340", near: "#15101f", accent: "#ff8c7a", kind: "city" },
  { sky: ["#cfe8ff", "#9cc4f0", "#f8e0c0"], sun: "#fffaf0", far: "#8fb0d8", mid: "#6a8cc0", near: "#3a5f9a", water: ["#7fa8e0", "#3a5f9a"], accent: "#ffffff", kind: "lake" },
  { sky: ["#ffe6a8", "#ffc48a", "#ff9a7a"], sun: "#fffbe0", far: "#e0a07a", mid: "#b87a5a", near: "#6e4433", accent: "#fff2c8", kind: "field" },
  { sky: ["#0a1024", "#122a4a", "#2a6a8a"], sun: "#baf0ff", far: "#1c3e5e", mid: "#102a44", near: "#0a1e33", water: ["#1a5a7a", "#071e33"], accent: "#8ce8ff", kind: "beach" },
  { sky: ["#3a4a5a", "#8aa0a8", "#e8e0d0"], sun: "#ffffff", far: "#a8b8bc", mid: "#6e848a", near: "#33474d", accent: "#f0f4f2", kind: "forest" },
  { sky: ["#2a1a4a", "#7a3a8a", "#ff8aa8"], sun: "#ffe0ea", far: "#6a3a8a", mid: "#48266a", near: "#1e1238", accent: "#ffb8d0", kind: "mountains" },
  { sky: ["#06282a", "#125a4a", "#9ad08a"], sun: "#f8ffd8", far: "#4a8a6a", mid: "#2a6a4e", near: "#123a2c", accent: "#d8ffb8", kind: "field" },
  { sky: ["#f4e2a0", "#e8b86a", "#c0783a"], sun: "#fff8d8", far: "#d8a25a", mid: "#a8753d", near: "#5e3d1e", accent: "#ffe8b0", kind: "dunes" },
  { sky: ["#d8f4ff", "#7ad0e8", "#1a8ab0"], sun: "#ffffff", far: "#3aa8c8", mid: "#1a7a9a", near: "#0a4a6a", water: ["#2ac0d8", "#0a4a6a"], accent: "#e0fbff", kind: "lake" },
  { sky: ["#0a0f1a", "#1a2a4a", "#5a4a8a"], sun: "#ffb0d0", far: "#2a3a6a", mid: "#182448", near: "#0c1226", water: ["#1a2a5a", "#070b1c"], accent: "#a0c8ff", kind: "city" },
];

const SIZE_W = 1280;
const SIZE_H = 960;
const cache = new Map<number, HTMLCanvasElement>();

export function samplePhotoCount(): number {
  return PALETTES.length;
}

function drawRidge(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  baseY: number,
  amplitude: number,
  color: string,
  roughness: number,
): void {
  ctx.beginPath();
  ctx.moveTo(-40, SIZE_H + 40);
  ctx.lineTo(-40, baseY);
  let y = baseY;
  for (let x = -40; x <= SIZE_W + 40; x += 24) {
    y += (rng() - 0.5) * amplitude * roughness;
    y = Math.max(baseY - amplitude, Math.min(baseY + amplitude * 0.6, y));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(SIZE_W + 40, SIZE_H + 40);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawScene(ctx: CanvasRenderingContext2D, p: ScenePalette, rng: () => number): void {
  // sky
  ctx.fillStyle = linearGradient(ctx, 0, 0, 0, SIZE_H, [
    [0, p.sky[0]],
    [0.55, p.sky[1]],
    [1, p.sky[2]],
  ]);
  ctx.fillRect(0, 0, SIZE_W, SIZE_H);

  // sun / moon glow
  const sunX = 240 + rng() * 800;
  const sunY = 150 + rng() * 240;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 360);
  glow.addColorStop(0, p.sun);
  glow.addColorStop(0.18, p.sun);
  glow.addColorStop(0.45, `${p.accent}88`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SIZE_W, SIZE_H);
  fillCircle(ctx, sunX, sunY, 62 + rng() * 26, p.sun);

  if (p.kind === "beach" || p.kind === "lake") {
    const horizon = 560 + rng() * 60;
    ctx.fillStyle = linearGradient(ctx, 0, horizon, 0, SIZE_H, [
      [0, p.water?.[0] ?? p.mid],
      [1, p.water?.[1] ?? p.near],
    ]);
    ctx.fillRect(0, horizon, SIZE_W, SIZE_H - horizon);
    // reflection path
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = p.sun;
    const w = 90 + rng() * 80;
    for (let i = 0; i < 26; i++) {
      const y = horizon + i * 14 + rng() * 4;
      const ww = w * (0.5 + i * 0.03) * (0.6 + rng() * 0.5);
      ctx.fillRect(sunX - ww / 2 + (rng() - 0.5) * 40, y, ww, 5);
    }
    ctx.restore();
    if (p.kind === "beach") {
      drawRidge(ctx, rng, horizon - 6, 34, p.far, 0.45);
      ctx.fillStyle = p.near;
      ctx.beginPath();
      ctx.moveTo(0, horizon + 90);
      ctx.quadraticCurveTo(SIZE_W * 0.5, horizon + 20, SIZE_W, horizon + 110);
      ctx.lineTo(SIZE_W, horizon + 230);
      ctx.lineTo(0, horizon + 210);
      ctx.closePath();
      ctx.fill();
    } else {
      drawRidge(ctx, rng, horizon + 2, 100, p.far, 0.5);
      drawRidge(ctx, rng, horizon + 20, 70, p.mid, 0.6);
    }
    // sparkles
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 50; i++) {
      ctx.fillRect(rng() * SIZE_W, horizon + 10 + rng() * (SIZE_H - horizon - 20), 2 + rng() * 6, 2);
    }
    return;
  }

  if (p.kind === "city") {
    const ground = 760 + rng() * 60;
    for (let layer = 0; layer < 3; layer++) {
      const color = layer === 0 ? p.far : layer === 1 ? p.mid : p.near;
      ctx.fillStyle = color;
      let x = -20;
      while (x < SIZE_W + 20) {
        const bw = 50 + rng() * 100 + layer * 18;
        const bh = 120 + rng() * 340 + layer * 80;
        ctx.fillRect(x, ground + layer * 34 - bh, bw, bh + 200);
        if (layer >= 1) {
          const cols = Math.max(2, Math.floor(bw / 26));
          const rows = Math.floor(bh / 34);
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              if (rng() > 0.62) {
                ctx.fillStyle = rng() > 0.5 ? p.accent : "#ffd98a";
                ctx.globalAlpha = 0.55 + rng() * 0.4;
                ctx.fillRect(x + 10 + c * 24, ground + layer * 34 - bh + 18 + r * 30, 10, 14);
                ctx.globalAlpha = 1;
              }
            }
          }
          ctx.fillStyle = color;
        }
        x += bw + 6 + rng() * 14;
      }
    }
    return;
  }

  // mountains, dunes, forest, field
  const horizonY = 600 + rng() * 80;
  drawRidge(ctx, rng, horizonY - 150, 150, p.far, 0.5);
  drawRidge(ctx, rng, horizonY - 40, 110, p.mid, 0.55);
  drawRidge(ctx, rng, horizonY + 90, 80, p.near, 0.65);

  if (p.kind === "forest") {
    // mist + pines
    ctx.fillStyle = linearGradient(ctx, 0, horizonY - 120, 0, horizonY + 80, [
      [0, "rgba(255,255,255,0)"],
      [0.6, "rgba(255,255,255,0.22)"],
      [1, "rgba(255,255,255,0)"],
    ]);
    ctx.fillRect(0, horizonY - 120, SIZE_W, 220);
    for (let i = 0; i < 42; i++) {
      const x = rng() * SIZE_W;
      const baseY = 700 + rng() * 260;
      const h = 110 + rng() * 180;
      const w = 26 + rng() * 26;
      ctx.fillStyle = i % 3 === 0 ? p.near : "#13302a";
      ctx.beginPath();
      ctx.moveTo(x, baseY - h);
      ctx.lineTo(x + w, baseY);
      ctx.lineTo(x - w, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x - 3, baseY, 6, 30);
    }
  }

  if (p.kind === "dunes") {
    // layered smooth dunes
    for (let i = 0; i < 5; i++) {
      const y0 = 620 + i * 62 + rng() * 20;
      ctx.beginPath();
      ctx.moveTo(0, SIZE_H);
      ctx.lineTo(0, y0);
      ctx.bezierCurveTo(SIZE_W * 0.3, y0 - 70 + rng() * 40, SIZE_W * 0.6, y0 + 80, SIZE_W, y0 - 30 + rng() * 30);
      ctx.lineTo(SIZE_W, SIZE_H);
      ctx.closePath();
      ctx.fillStyle = i < 2 ? p.mid : i < 4 ? p.near : "#2a140c";
      ctx.globalAlpha = 0.92;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  if (p.kind === "field") {
    ctx.fillStyle = linearGradient(ctx, 0, horizonY, 0, SIZE_H, [
      [0, p.mid],
      [1, p.near],
    ]);
    ctx.fillRect(0, horizonY, SIZE_W, SIZE_H - horizonY);
    for (let i = 0; i < 160; i++) {
      const x = rng() * SIZE_W;
      const y = horizonY + Math.pow(rng(), 0.6) * (SIZE_H - horizonY);
      const s = 4 + ((y - horizonY) / (SIZE_H - horizonY)) * 12;
      fillCircle(ctx, x, y, s, i % 4 === 0 ? p.accent : i % 3 === 0 ? "#ffffff" : p.sun);
    }
  }
}

/** Deterministic procedural "photo" for sample slots (no external images, no random at render time). */
export function getSampleCanvas(index: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const i = ((index % PALETTES.length) + PALETTES.length) % PALETTES.length;
  const cached = cache.get(i);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE_W;
  canvas.height = SIZE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const palette = PALETTES[i];
  drawScene(ctx, palette, makeRng(1000 + i * 7919));
  // warm film grade + vignette
  const g = ctx.createRadialGradient(SIZE_W / 2, SIZE_H / 2, SIZE_H * 0.3, SIZE_W / 2, SIZE_H / 2, SIZE_H * 0.95);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.32)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE_W, SIZE_H);
  cache.set(i, canvas);
  return canvas;
}
