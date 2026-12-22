import type { MotionTemplate } from "./templates";

export type ProjectState = {
  id: string;
  name: string;
  templateId: string;
  text: string;
  secondaryText: string;
  accent: string;
  accent2: string;
  background: string;
  aspect: MotionTemplate["aspect"];
  duration: number;
  fps: number;
  speed: number;
  scale: number;
  positionX: number;
  positionY: number;
  rotation: number;
  opacity: number;
  seed: number;
  imageUrl?: string;
};

export const aspectSize = (aspect: ProjectState["aspect"]) => {
  if (aspect === "9:16") return { width: 540, height: 960 };
  if (aspect === "1:1") return { width: 800, height: 800 };
  if (aspect === "4:5") return { width: 720, height: 900 };
  if (aspect === "4:3") return { width: 960, height: 720 };
  return { width: 1280, height: 720 };
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const easeOut = (value: number) => 1 - Math.pow(1 - clamp(value), 3);
const easeInOut = (value: number) => value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
const backOut = (value: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2);
};
const spring = (time: number, frequency = 5.5, damping = 7) => {
  const value = 1 - Math.exp(-damping * time) * Math.cos(frequency * time);
  return clamp(value, 0, 1.08);
};
const seeded = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const hexToRgb = (hex: string) => {
  const value = hex.replace("#", "");
  const normalized = value.length === 3 ? value.split("").map((char) => char + char).join("") : value;
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
};
const rgba = (hex: string, alpha: number) => {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
};
const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) => {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
};
const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number) => {
  let result = text;
  while (result.length > 4 && ctx.measureText(`${result}…`).width > maxWidth) result = result.slice(0, -1);
  return result === text ? text : `${result}…`;
};
const drawGrain = (ctx: CanvasRenderingContext2D, width: number, height: number, seed: number) => {
  ctx.save();
  ctx.globalAlpha = 0.045;
  for (let i = 0; i < 220; i += 1) {
    const x = seeded(seed + i * 2.13) * width;
    const y = seeded(seed + i * 3.71) * height;
    const size = 1 + seeded(seed + i) * 2;
    ctx.fillStyle = i % 2 ? "#fff" : "#000";
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
};
const imageCache = new Map<string, HTMLImageElement>();
const getCachedImage = (src: string) => {
  const existing = imageCache.get(src);
  if (existing) return existing;
  const image = new Image();
  image.src = src;
  imageCache.set(src, image);
  return image;
};

export function renderFrame(ctx: CanvasRenderingContext2D, project: ProjectState, template: MotionTemplate, time: number) {
  const { width, height } = aspectSize(project.aspect);
  const progress = clamp((time * project.speed) / project.duration);
  const outro = clamp((progress - 0.82) / 0.18);
  const accent = project.accent || template.accent;
  const accent2 = project.accent2 || template.accent2;
  const bg = project.background || "#080b12";
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.68, height * 0.18, 0, width * 0.68, height * 0.18, Math.max(width, height) * 0.8);
  glow.addColorStop(0, rgba(accent2, 0.26));
  glow.addColorStop(0.5, rgba(accent, 0.06));
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const scale = project.scale || 1;
  const posX = project.positionX ?? 0;
  const posY = project.positionY ?? 0;
  const rotation = project.rotation ?? 0;
  const opacity = project.opacity ?? 1;

  // Terapkan zoom/scale pada konten scene (seperti Transform/Scale di After Effects).
  // Background & glow tetap memenuhi layar; hanya elemen animasi yang diskalakan dari tengah.
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-width / 2, -height / 2);

  // Offset posisi seluruh scene (seperti Position di After Effects).
  if (posX !== 0 || posY !== 0) {
    ctx.translate(posX, posY);
  }

  // Rotasi seputar tengah (seperti Rotation di After Effects).
  if (rotation !== 0) {
    const rad = (rotation * Math.PI) / 180;
    ctx.translate(width / 2, height / 2);
    ctx.rotate(rad);
    ctx.translate(-width / 2, -height / 2);
  }

  // Opacity seluruh scene (seperti Opacity di After Effects).
  if (opacity < 1) {
    ctx.globalAlpha *= opacity;
  }

  const kind = template.kind;
  if (kind === "background") drawBackground(ctx, template.id, width, height, progress, accent, accent2, project.seed);
  else if (kind === "text") drawTextScene(ctx, template.id, project, template, progress, width, height);
  else if (kind === "social") drawSocial(ctx, template.id, project, progress, width, height);
  else if (kind === "chat") drawChat(ctx, template.id, project, progress, width, height);
  else if (kind === "notification") drawNotification(ctx, template.id, project, progress, width, height, accent, accent2);
  else if (kind === "ui") drawUIScene(ctx, template.id, project, progress, width, height);
  else if (kind === "logo") drawLogo(ctx, project, template, progress, width, height);
  else if (kind === "image") drawImageScene(ctx, template.id, project, progress, width, height);
  else drawDataScene(ctx, template.id, project, progress, width, height);

  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#f5f5f4";
  ctx.font = "600 12px Inter, sans-serif";
  ctx.letterSpacing = "0.18em";
  ctx.fillText("WELL / MOTION SYSTEM", 32, height - 30);
  ctx.restore();
  if (outro > 0) {
    ctx.save();
    ctx.globalAlpha = easeInOut(outro) * 0.5;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
  drawGrain(ctx, width, height, project.seed);
}

function sceneText(ctx: CanvasRenderingContext2D, project: ProjectState, width: number, size: number) {
  ctx.font = `700 ${size}px Inter, sans-serif`;
  ctx.textBaseline = "middle";
  return fitText(ctx, project.text || "Make it move.", width, size);
}
function drawTextScene(ctx: CanvasRenderingContext2D, id: string, project: ProjectState, template: MotionTemplate, progress: number, width: number, height: number) {
  const text = sceneText(ctx, project, width * 0.78, Math.min(width * 0.09, 108));
  const enter = easeOut(clamp(progress / 0.5));
  const wave = Math.sin(progress * Math.PI * 2) * 2;
  const centerX = width / 2;
  const centerY = height / 2 - 8;
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = project.accent;
  ctx.shadowColor = rgba(template.accent2, 0.32);
  ctx.shadowBlur = id === "blur-scale" ? 24 * (1 - enter) : 0;
  const split = id === "kinetic-split-text" || id === "word-cascade";
  const y = centerY + (1 - enter) * 70;
  if (split) {
    const words = text.split(" ");
    const total = ctx.measureText(text).width;
    let cursor = centerX - total / 2;
    words.forEach((word, index) => {
      const stagger = easeOut(clamp((progress - index * 0.06) / 0.42));
      ctx.globalAlpha = stagger;
      ctx.fillText(word, cursor + ctx.measureText(word).width / 2, y + (1 - stagger) * (Number(index) % 2 ? -46 : 46));
      cursor += ctx.measureText(word).width + ctx.measureText(" ").width;
    });
  } else if (id === "character-wave") {
    const chars = text.split("");
    const total = ctx.measureText(text).width;
    let cursor = centerX - total / 2;
    chars.forEach((char, index) => {
      const charWidth = ctx.measureText(char).width;
      ctx.globalAlpha = clamp(enter + index * 0.01);
      ctx.fillText(char, cursor + charWidth / 2, centerY + wave * Math.sin(index * 0.8 + progress * 8) + (1 - enter) * 70);
      cursor += charWidth;
    });
  } else {
    ctx.globalAlpha = enter;
    let scale = id === "elastic-text" ? spring(progress * 1.4, 7, 6) : 0.94 + 0.06 * enter;
    if (id === "text-stretch") scale = 0.8 + easeOut(clamp(progress / 0.45)) * 0.2;
    ctx.translate(centerX, y);
    ctx.scale(scale, id === "text-stretch" ? 1 + (1 - enter) * 0.5 : scale);
    ctx.fillText(text, 0, 0);
  }
  ctx.restore();

  if (id === "headline-slide") {
    ctx.save();
    ctx.textAlign = "center";
    ctx.globalAlpha = enter;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 clamp(40px, 8vw, 72px) Inter, sans-serif";
    ctx.fillText(project.text || "Make it move.", centerX, centerY - 20);
    ctx.restore();
    ctx.save();
    ctx.textAlign = "center";
    ctx.globalAlpha = easeOut(clamp((progress - 0.2) / 0.4));
    ctx.fillStyle = project.accent;
    ctx.font = "600 16px Inter, sans-serif";
    ctx.fillText(template.category.toUpperCase(), centerX, centerY + 44);
    ctx.restore();
    return;
  }

  if (id === "lower-third") {
    ctx.save();
    ctx.textAlign = "center";
    ctx.globalAlpha = enter;
    const barW = width * 0.6;
    const barH = 12;
    const bx = (width - barW) / 2;
    const by = height * 0.62;
    ctx.fillStyle = project.accent2;
    roundRect(ctx, bx, by, barW, barH, 6); ctx.fill();
    ctx.fillStyle = project.accent;
    roundRect(ctx, bx, by, barW * clamp(progress / 0.6), barH, 6); ctx.fill();
    ctx.fillStyle = "#f8fafc"; ctx.font = "700 20px Inter, sans-serif";
    ctx.fillText(project.text || "Lower Third", centerX, by - 24);
    ctx.fillStyle = "#94a3b8"; ctx.font = "500 14px Inter, sans-serif";
    ctx.fillText(template.category.toUpperCase(), centerX, by + 34);
    ctx.restore();
    return;
  }

  if (id === "apple-title") {
    ctx.save();
    ctx.textAlign = "center";
    ctx.globalAlpha = enter;
    ctx.fillStyle = "#f8fafc";
    ctx.font = "600 clamp(32px, 6vw, 56px) Inter, sans-serif";
    ctx.fillText(project.text || "Designed for motion", centerX, centerY - 10);
    ctx.restore();
    ctx.save();
    ctx.textAlign = "center";
    ctx.globalAlpha = easeOut(clamp((progress - 0.3) / 0.5));
    ctx.fillStyle = "#94a3b8";
    ctx.font = "400 15px Inter, sans-serif";
    ctx.fillText("Apple-style motion template", centerX, centerY + 40);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.textAlign = "center";
  ctx.globalAlpha = 0.6 * enter;
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 15px Inter, sans-serif";
  ctx.fillText(template.personality.toUpperCase() + " / " + template.category.toUpperCase(), centerX, centerY + 84);
  ctx.restore();
}
function drawSocial(ctx: CanvasRenderingContext2D, id: string, project: ProjectState, progress: number, width: number, height: number) {
  const enter = easeOut(clamp(progress / 0.45));
  const cardW = Math.min(width * 0.78, 430);
  const cardH = id === "instagram-story" ? cardW * 1.15 : 190;
  const x = (width - cardW) / 2;
  const y = height / 2 - cardH / 2 + (1 - enter) * 45;
  ctx.save();
  ctx.globalAlpha = enter;
  ctx.shadowColor = "rgba(0,0,0,.35)";
  ctx.shadowBlur = 40;
  ctx.fillStyle = "rgba(17, 24, 39, .82)";
  roundRect(ctx, x, y, cardW, cardH, 30);
  ctx.fill();
  ctx.shadowBlur = 0;
  const grad = ctx.createLinearGradient(x, y, x + cardW, y + cardH);
  grad.addColorStop(0, rgba(project.accent, 0.9));
  grad.addColorStop(1, rgba(project.accent2, 0.5));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, cardW, 7);
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(x + 48, y + 56, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = project.accent2;
  ctx.beginPath(); ctx.arc(x + 48, y + 56, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "700 18px Inter, sans-serif";
  ctx.fillText("@wellstudio", x + 86, y + 51);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 13px Inter, sans-serif";
  ctx.fillText("just now  ·  creator update", x + 86, y + 74);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "650 23px Inter, sans-serif";
  const label = id === "youtube-subscribe" ? "Subscribe to the motion." : id === "tiktok-comment" ? "This transition is so good." : project.text;
  ctx.fillText(fitText(ctx, label, cardW - 64, 23), x + 32, y + 124);
  ctx.fillStyle = "#64748b";
  ctx.font = "500 13px Inter, sans-serif";
  ctx.fillText(id === "instagram-story" ? "VIEW STORY  ↗" : "LIKE   24   ·   COMMENT   8", x + 32, y + cardH - 30);
  ctx.restore();
}
function drawChat(ctx: CanvasRenderingContext2D, id: string, project: ProjectState, progress: number, width: number, height: number) {
  const pad = Math.min(width * 0.1, 74);
  const enter1 = easeOut(clamp(progress / 0.35));
  const enter2 = easeOut(clamp((progress - 0.16) / 0.35));
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, .72)";
  roundRect(ctx, pad, height * 0.2, width - pad * 2, height * 0.58, 28); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.stroke();
  ctx.fillStyle = project.accent; ctx.beginPath(); ctx.arc(pad + 34, height * 0.2 + 37, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f8fafc"; ctx.font = "700 16px Inter, sans-serif"; ctx.fillText(id === "discord-chat" ? "Motion community" : "Alex", pad + 66, height * 0.2 + 42);
  const bubbleX = pad + 22;
  const bubbleY = height * 0.42 + (1 - enter1) * 22;
  ctx.globalAlpha = enter1;
  ctx.fillStyle = "#263248"; roundRect(ctx, bubbleX, bubbleY, width * 0.58, 66, 20); ctx.fill();
  ctx.fillStyle = "#e2e8f0"; ctx.font = "500 16px Inter, sans-serif"; ctx.fillText(fitText(ctx, project.secondaryText || "The new cut is ready.", width * 0.5, 16), bubbleX + 20, bubbleY + 37);
  ctx.globalAlpha = enter2;
  const replyW = width * 0.5;
  const replyX = width - pad - replyW - 22;
  const replyY = height * 0.58 + (1 - enter2) * 22;
  ctx.fillStyle = project.accent2; roundRect(ctx, replyX, replyY, replyW, 66, 20); ctx.fill();
  ctx.fillStyle = "#08111f"; ctx.fillText(fitText(ctx, project.text || "Ship it.", replyW - 40, 16), replyX + 20, replyY + 37);

  if (id === "messages-group") {
    ctx.restore();
    const pad = Math.min(width * 0.1, 74);
    const enter = easeOut(clamp(progress / 0.4));
    ctx.save();
    ctx.globalAlpha = clamp(enter);
    ctx.fillStyle = "rgba(15, 23, 42, .72)";
    roundRect(ctx, pad, height * 0.2, width - pad * 2, height * 0.58, 28); ctx.fill();
    const bubbles = [
      { from: "left", text: "Hey, did you see the new cut?", time: "2:14 PM" },
      { from: "right", text: "Yeah, it looks great!", time: "2:15 PM" },
      { from: "left", text: "Send it to the client?", time: "2:16 PM" },
    ];
    let by = height * 0.34;
    bubbles.forEach((b, i) => {
      const bEnter = easeOut(clamp((progress - i * 0.12) / 0.35));
      if (bEnter <= 0) return;
      const isRight = b.from === "right";
      const bw = Math.min(width * 0.55, 300);
      const bx = isRight ? width - pad - bw : pad + 22;
      const alpha = bEnter;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = isRight ? project.accent2 : "#263248";
      roundRect(ctx, bx, by, bw, 52, isRight ? 16 : 16); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.font = "500 14px Inter, sans-serif";
      ctx.fillText(fitText(ctx, b.text, bw - 32, 14), bx + 16, by + 26);
      ctx.fillStyle = isRight ? "rgba(255,255,255,.7)" : "rgba(255,255,255,.5)";
      ctx.font = "400 11px Inter, sans-serif";
      ctx.fillText(b.time, bx + bw - 30, by + 44);
      ctx.restore();
      by += 62;
    });
    ctx.restore();
    return;
  }

  if (id === "typing-indicator") {
    ctx.restore();
    const enter = easeOut(clamp(progress / 0.5));
    ctx.save();
    ctx.globalAlpha = clamp(enter);
    ctx.fillStyle = "#f8fafc"; ctx.font = "600 16px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("Alex is typing", width / 2, height * 0.42);
    const dotY = height * 0.5;
    for (let i = 0; i < 3; i++) {
      const dotEnter = Math.sin(progress * Math.PI * 2 + i * 0.8) * 0.5 + 0.5;
      ctx.fillStyle = project.accent2;
      ctx.globalAlpha = dotEnter * enter;
      ctx.beginPath(); ctx.arc(width / 2 - 16 + i * 16, dotY + Math.sin(progress * Math.PI * 3 + i) * 4, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (id === "voice-message") {
    ctx.restore();
    const enter = easeOut(clamp(progress / 0.5));
    ctx.save();
    ctx.globalAlpha = clamp(enter);
    const cardW = Math.min(width * 0.7, 400); const cardH = 88;
    const cx = (width - cardW) / 2; const cy = height * 0.42 - cardH / 2;
    ctx.fillStyle = "#1e293b"; roundRect(ctx, cx, cy, cardW, cardH, 20); ctx.fill();
    ctx.fillStyle = project.accent2; ctx.beginPath(); ctx.arc(cx + 34, cy + cardH / 2, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f8fafc"; ctx.font = "600 16px Inter, sans-serif"; ctx.fillText("Voice Message", cx + 68, cy + 30);
    ctx.fillStyle = "#94a3b8"; ctx.font = "400 13px Inter, sans-serif"; ctx.fillText("0:42 / 2:15", cx + 68, cy + 52);
    for (let i = 0; i < 20; i++) {
      const h = 4 + Math.sin(progress * Math.PI * 4 + i * 0.5) * 10;
      ctx.fillStyle = i % 2 === 0 ? project.accent : "#334155";
      ctx.fillRect(cx + 120 + i * 10, cy + cardH / 2 - h / 2, 6, h);
    }
    ctx.restore();
    return;
  }

  ctx.restore();
}
function drawNotification(ctx: CanvasRenderingContext2D, id: string, project: ProjectState, progress: number, width: number, height: number, accent: string, accent2: string) {
  const enter = spring(clamp(progress / 0.55), 6, 8);
  const cardW = Math.min(width * 0.8, 520);
  const x = (width - cardW) / 2;
  const y = height * 0.24 - (1 - enter) * 70;
  ctx.save(); ctx.globalAlpha = clamp(enter);
  ctx.fillStyle = "rgba(248,250,252,.94)"; ctx.shadowColor = rgba(accent2, 0.28); ctx.shadowBlur = 36;
  roundRect(ctx, x, y, cardW, 104, 24); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = accent2; ctx.beginPath(); ctx.arc(x + 46, y + 52, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0f172a"; ctx.font = "700 16px Inter, sans-serif"; ctx.fillText("WELL Motion", x + 82, y + 42);
  ctx.fillStyle = "#475569"; ctx.font = "500 14px Inter, sans-serif"; ctx.fillText(fitText(ctx, project.text || "Your animation is ready to preview.", cardW - 108, 14), x + 82, y + 66);
  ctx.fillStyle = accent; roundRect(ctx, x + 24, y + 82, 80, 5, 3); ctx.fill();

  if (id === "control-center") {
    ctx.restore();
    const toggleW = 140; const toggleH = 36; const gap = 24;
    const totalW = toggleW * 3 + gap * 2;
    const startX = (width - totalW) / 2;
    const ty = height * 0.55;
    const labels = ["Wi‑Fi", "Bluetooth", "Dark Mode"];
    const states = [true, false, true];
    for (let i = 0; i < 3; i++) {
      const tx = startX + i * (toggleW + gap);
      const on = states[i];
      ctx.save();
      ctx.globalAlpha = clamp(enter);
      ctx.fillStyle = on ? accent2 : "rgba(148,163,184,.2)"; roundRect(ctx, tx, ty, toggleW, toggleH, 18); ctx.fill();
      const thumbX = tx + toggleH / 2 + (on ? toggleW - toggleH : 0) - (1 - enter) * 12;
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(thumbX, ty + toggleH / 2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f8fafc"; ctx.font = "600 14px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(labels[i], tx + toggleW / 2, ty - 14);
      ctx.restore();
    }
    return;
  }

  if (id === "faceid") {
    ctx.restore();
    const ringR = 64; const cx = width / 2; const cy = height * 0.42;
    ctx.save();
    ctx.globalAlpha = clamp(enter);
    ctx.strokeStyle = accent2; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(cx, cy, ringR, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2.8); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = "700 18px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("Face ID", cx, cy + ringR + 24);
    ctx.restore();
    return;
  }

  if (id === "airdrop") {
    ctx.restore();
    const cx = width / 2; const cy = height * 0.42;
    ctx.save();
    ctx.globalAlpha = clamp(enter);
    for (let i = 0; i < 3; i++) {
      const r = 20 + progress * 60 * (i + 1);
      const a = 0.6 * (1 - i * 0.25) * (1 - progress * 0.5);
      ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = accent2; ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f8fafc"; ctx.font = "600 16px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("AirDrop", cx, cy + 52);
    ctx.restore();
    return;
  }

  if (id === "siri-wave") {
    ctx.restore();
    const cx = width / 2; const cy = height * 0.42;
    ctx.save();
    ctx.globalAlpha = clamp(enter);
    ctx.strokeStyle = accent2; ctx.lineWidth = 5; ctx.lineCap = "round";
    for (let i = -3; i <= 3; i++) {
      const h = 12 + Math.sin(progress * Math.PI * 4 + i) * 24;
      ctx.beginPath(); ctx.moveTo(cx + i * 16, cy - h); ctx.lineTo(cx + i * 16, cy + h); ctx.stroke();
    }
    ctx.fillStyle = "#f8fafc"; ctx.font = "600 16px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("Siri", cx, cy + 56);
    ctx.restore();
    return;
  }

  ctx.restore();
}
function drawUIScene(ctx: CanvasRenderingContext2D, id: string, project: ProjectState, progress: number, width: number, height: number) {
  const enter = easeOut(clamp(progress / 0.5));
  const x = width * 0.22; const y = height * 0.42;
  ctx.save(); ctx.globalAlpha = enter;
  if (id === "toggle") {
    ctx.fillStyle = "#1e293b"; roundRect(ctx, x, y, width * 0.56, 100, 50); ctx.fill();
    ctx.fillStyle = project.accent2; ctx.beginPath(); ctx.arc(x + width * 0.56 - 50 - (1 - enter) * 22, y + 50, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f8fafc"; ctx.font = "700 18px Inter, sans-serif"; ctx.fillText("Enable motion", x, y - 28);
  } else if (id === "switch") {
    const trackW = width * 0.44; const trackH = 32; const trackX = (width - trackW) / 2; const trackY = height / 2 - 16;
    ctx.fillStyle = enter ? project.accent2 : "rgba(148,163,184,.2)"; roundRect(ctx, trackX, trackY, trackW, trackH, 16); ctx.fill();
    const thumbX = trackX + trackH / 2 + (enter ? trackW - trackH : 0) - (1 - enter) * 16;
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(thumbX, trackY + trackH / 2, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f8fafc"; ctx.font = "600 16px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(enter ? "On" : "Off", width / 2, trackY - 18);
  } else if (id === "slider") {
    const trackW = width * 0.56; const trackH = 6; const trackX = (width - trackW) / 2; const trackY = height / 2 - 3;
    ctx.fillStyle = "rgba(148,163,184,.2)"; roundRect(ctx, trackX, trackY, trackW, trackH, 3); ctx.fill();
    const fillW = trackW * clamp(progress / 0.8);
    ctx.fillStyle = project.accent2; roundRect(ctx, trackX, trackY, fillW, trackH, 3); ctx.fill();
    const thumbX = trackX + fillW - 10;
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(thumbX, trackY + trackH / 2, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = project.accent; ctx.beginPath(); ctx.arc(thumbX, trackY + trackH / 2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f8fafc"; ctx.font = "600 16px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(Math.round(progress * 100) + "%", width / 2, trackY - 20);
  } else if (id === "stepper") {
    const btnW = 70; const btnH = 44; const gap = 16;
    const totalW = btnW * 2 + gap;
    const startX = (width - totalW) / 2;
    const y = height / 2 - btnH / 2;
    ctx.fillStyle = "rgba(148,163,184,.1)"; roundRect(ctx, startX, y, btnW, btnH, 10); ctx.fill();
    ctx.fillStyle = "rgba(148,163,184,.1)"; roundRect(ctx, startX + btnW + gap, y, btnW, btnH, 10); ctx.fill();
    ctx.fillStyle = project.accent2; ctx.font = "700 20px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("-", startX + btnW / 2, y + btnH / 2 + 7); ctx.fillText("+", startX + btnW + gap + btnW / 2, y + btnH / 2 + 7);
    ctx.fillStyle = "#f8fafc"; ctx.font = "600 18px Inter, sans-serif"; ctx.fillText("42", width / 2, y - 20);
  } else if (id === "segmented") {
    const itemW = 110; const itemH = 40; const items = 3; const totalW = itemW * items + 12 * (items - 1);
    const startX = (width - totalW) / 2; const y = height / 2 - itemH / 2;
    for (let i = 0; i < items; i++) {
      const ix = startX + i * (itemW + 12);
      const active = i === Math.floor(progress * items);
      ctx.fillStyle = active ? project.accent2 : "rgba(148,163,184,.15)"; roundRect(ctx, ix, y, itemW, itemH, 10); ctx.fill();
      ctx.fillStyle = active ? "#ffffff" : "#94a3b8"; ctx.font = "600 15px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(["Photo", "Video", "Audio"][i], ix + itemW / 2, y + itemH / 2 + 5);
    }
  } else if (id === "loading") {
    ctx.strokeStyle = "rgba(148,163,184,.2)"; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(width / 2, height / 2, 68, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = project.accent2; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(width / 2, height / 2, 68, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2.4); ctx.stroke();
  } else {
    const buttonW = Math.min(width * 0.52, 330); const buttonX = (width - buttonW) / 2;
    ctx.fillStyle = project.accent2; roundRect(ctx, buttonX, height / 2 - 34, buttonW, 68, 18); ctx.fill();
    ctx.fillStyle = "#07111f"; ctx.font = "700 19px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(id === "search-bar" ? "⌕  Search motion templates" : id === "progress" ? "Exporting  74%" : "Create animation", width / 2, height / 2 + 7);
    if (id === "progress") { ctx.fillStyle = "rgba(255,255,255,.28)"; roundRect(ctx, buttonX + 22, height / 2 + 20, buttonW - 44, 4, 2); ctx.fill(); ctx.fillStyle = project.accent; roundRect(ctx, buttonX + 22, height / 2 + 20, (buttonW - 44) * clamp(progress / 0.78), 4, 2); ctx.fill(); }
  }
  ctx.restore();
}
function drawLogo(ctx: CanvasRenderingContext2D, project: ProjectState, template: MotionTemplate, progress: number, width: number, height: number) {
  const enter = template.id === "logo-bounce" ? spring(clamp(progress / 0.55), 7, 7) : easeOut(clamp(progress / 0.6));
  const size = Math.min(width, height) * 0.29;
  const x = width / 2; const y = height / 2 - 10;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = enter; ctx.rotate((1 - enter) * -0.12); ctx.scale(0.72 + enter * 0.28, 0.72 + enter * 0.28);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
  grad.addColorStop(0, "#ffffff"); grad.addColorStop(0.18, project.accent); grad.addColorStop(1, rgba(project.accent2, 0));
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = Math.max(5, size * 0.055); ctx.beginPath(); ctx.arc(0, 0, size * 0.43, 0.3, Math.PI * 1.85); ctx.stroke();
  ctx.fillStyle = "#f8fafc"; ctx.font = `800 ${size * 0.46}px Inter, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("W", 0, 4);
  ctx.restore();
  ctx.save(); ctx.fillStyle = "#f8fafc"; ctx.textAlign = "center"; ctx.font = "700 18px Inter, sans-serif"; ctx.globalAlpha = enter; ctx.fillText("WELLMotionGraphicsTemplate", width / 2, y + size * 0.72); ctx.restore();
}
function drawImageScene(ctx: CanvasRenderingContext2D, id: string, project: ProjectState, progress: number, width: number, height: number) {
  const enter = easeOut(clamp(progress / 0.55));
  const x = width * 0.14; const y = height * 0.17; const w = width * 0.72; const h = height * 0.58;
  ctx.save(); ctx.globalAlpha = enter; ctx.translate(width / 2, height / 2); ctx.rotate((1 - enter) * -0.03); ctx.translate(-width / 2, -height / 2);
  if (project.imageUrl) {
    const image = getCachedImage(project.imageUrl); ctx.save(); roundRect(ctx, x, y, w, h, 30); ctx.clip(); if (image.complete) ctx.drawImage(image, x + (1 - enter) * 50, y, w * (1 + (1 - enter) * 0.1), h); else { ctx.fillStyle = project.accent2; ctx.fillRect(x, y, w, h); } ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h); grad.addColorStop(0, project.accent); grad.addColorStop(0.5, project.accent2); grad.addColorStop(1, "#0f172a"); ctx.fillStyle = grad; roundRect(ctx, x, y, w, h, 30); ctx.fill();
    ctx.globalAlpha = 0.35; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + w * 0.32, y + h * 0.32, h * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.3; ctx.fillStyle = "#07111f"; ctx.beginPath(); ctx.arc(x + w * 0.7, y + h * 0.78, h * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.save(); ctx.fillStyle = "#f8fafc"; ctx.font = "700 21px Inter, sans-serif"; ctx.fillText(id === "parallax" ? "depth / perspective" : "frame your story", x, y + h + 54); ctx.restore();
}
function drawBackground(ctx: CanvasRenderingContext2D, id: string, width: number, height: number, progress: number, accent: string, accent2: string, seed: number) {
  if (id === "moving-lines") {
    ctx.save(); ctx.lineWidth = 1; ctx.globalAlpha = 0.36;
    for (let i = -6; i < 18; i += 1) { const offset = ((progress * 160 + i * 80) % (width + 200)) - 100; ctx.strokeStyle = i % 2 ? rgba(accent, 0.35) : rgba(accent2, 0.35); ctx.beginPath(); ctx.moveTo(offset, 0); ctx.lineTo(offset - height * 0.42, height); ctx.stroke(); }
    ctx.restore();
  } else if (id === "particle-field") {
    ctx.save(); ctx.fillStyle = accent; for (let i = 0; i < 90; i += 1) { const x = seeded(seed + i * 1.31) * width; const y = (seeded(seed + i * 2.11) * height + progress * 20 * (i % 4)) % height; const r = 1 + seeded(seed + i) * 3; ctx.globalAlpha = 0.25 + seeded(seed + i * 4) * 0.55; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
  } else if (id === "kaleidoscope") {
    ctx.save(); ctx.translate(width / 2, height / 2); for (let i = 0; i < 12; i += 1) { ctx.rotate(Math.PI / 6); ctx.strokeStyle = i % 2 ? rgba(accent, 0.32) : rgba(accent2, 0.4); ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(width * 0.62, 0); ctx.stroke(); } ctx.restore();
  } else {
    const blobs = [
      [0.18 + Math.sin(progress * 2) * 0.06, 0.2 + Math.cos(progress * 1.4) * 0.05, 0.45, accent],
      [0.78 + Math.cos(progress * 1.3) * 0.05, 0.68 + Math.sin(progress * 1.7) * 0.05, 0.5, accent2],
      [0.52 + Math.sin(progress) * 0.06, 0.4, 0.32, "#f8fafc"],
    ] as const;
    blobs.forEach(([x, y, radius, color]) => { const gradient = ctx.createRadialGradient(width * x, height * y, 0, width * x, height * y, Math.max(width, height) * radius); gradient.addColorStop(0, rgba(color, color === "#f8fafc" ? 0.24 : 0.72)); gradient.addColorStop(1, rgba(color, 0)); ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height); });
    if (id === "aurora") { ctx.save(); ctx.globalAlpha = 0.42; ctx.strokeStyle = rgba(accent, 0.65); ctx.lineWidth = 36; for (let i = -1; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(-100, height * (0.15 + i * 0.23)); ctx.bezierCurveTo(width * 0.3, height * (0.02 + i * 0.2), width * 0.55, height * (0.45 + i * 0.12), width + 100, height * (0.12 + i * 0.24)); ctx.stroke(); } ctx.restore(); }
  }
}
function drawDataScene(ctx: CanvasRenderingContext2D, id: string, project: ProjectState, progress: number, width: number, height: number) {
  const enter = easeOut(clamp(progress / 0.58));
  ctx.save(); ctx.globalAlpha = enter; ctx.fillStyle = "rgba(15,23,42,.78)"; roundRect(ctx, width * 0.16, height * 0.2, width * 0.68, height * 0.52, 28); ctx.fill();
  ctx.fillStyle = project.accent; ctx.font = `800 ${Math.min(width * 0.13, 92)}px Inter, sans-serif`; ctx.fillText(id === "counter" ? "12,480" : id === "progress-ring" ? "74%" : "4.8×", width * 0.25, height * 0.48);
  ctx.fillStyle = "#94a3b8"; ctx.font = "500 16px Inter, sans-serif"; ctx.fillText(project.text || "projected impact", width * 0.26, height * 0.58);
  if (id === "animated-chart" || id === "dashboard-reveal") { ctx.strokeStyle = project.accent2; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i < 7; i += 1) { const x = width * 0.24 + i * width * 0.075; const y = height * 0.66 - (i % 3) * 16 - enter * (i + 1) * 8; i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.restore();
}
