import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillRR, linearGradient, measureWidth, strokeRR, wrapLines } from "../../../engine/draw";
import { defineTemplate, recordList, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  brandBadge,
  closeScene,
  drawStrokeGlyph,
  formatTimeCode,
  igGradient,
  normalizeHandle,
  openScene,
  pop,
  reveal,
  socialAvatar,
  timeScale,
  mixHex,
} from "../../_shared/social-kit";
import { avatarImg } from "../../_shared/social-kit";

interface DmItem {
  side: "me" | "them";
  text: string;
}

export const igDm: TemplateDef = defineTemplate({
  id: "ig-dm",
  name: "DM Instagram",
  category: "social",
  categoryLabel: "Sosmed",
  description: "Layar percakapan direct message dengan gelembung pesan bergantian, indikator mengetik, dan kolom kirim.",
  schema: [
    { key: "avatar", label: "Foto avatar lawan bicara", type: "image", group: "Konten" },
    { key: "name", label: "Nama lawan bicara", type: "text", group: "Konten" },
    { key: "username", label: "Username", type: "text", group: "Konten" },
    {
      key: "messages",
      label: "Pesan",
      type: "list",
      group: "Konten",
      minItems: 1,
      maxItems: 8,
      itemLabelKey: "text",
      itemFields: [
        {
          key: "side",
          label: "Pengirim",
          type: "select",
          options: [
            { value: "them", label: "Lawan bicara" },
            { value: "me", label: "Saya" },
          ],
        },
        { key: "text", label: "Isi pesan", type: "textarea" },
      ],
      defaultItem: { side: "them", text: "Halo!" },
    },
    { key: "showTyping", label: "Indikator mengetik di header", type: "boolean", group: "Gerak" },
    { key: "inputPlaceholder", label: "Teks kolom pesan", type: "text", group: "Konten" },
  ],
  defaults: {
    style: "light",
    accent: "#E1306C",
    avatar: "",
    name: "Raka Mahendra",
    username: "@raka.frames",
    messages: [
      { side: "them", text: "Halo! Aset buat konten minggu ini udah siap belum?" },
      { side: "me", text: "Udah dong, tinggal rapihin transisi penutupnya aja." },
      { side: "them", text: "Sip, kirim preview-nya kalau udah jadi ya." },
      { side: "me", text: "Oke, nanti langsung aku share link-nya." },
    ],
    showTyping: true,
    inputPlaceholder: "Kirim pesan...",
    duration: 6,
    enter: "slide-up",
    enterDur: 0.55,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.72);
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.9);
    const at = (sec: number) => sec * ts;
    const name = str(c.params, "name", "Raka Mahendra");
    const username = normalizeHandle(str(c.params, "username", "raka.frames"));
    const showTyping = c.params.showTyping !== false;
    const placeholder = str(c.params, "inputPlaceholder", "Kirim pesan...");
    const messages: DmItem[] = recordList(c.params, "messages")
      .map((r): DmItem => ({ side: str(r, "side", "them") === "me" ? "me" : "them", text: str(r, "text", "") }))
      .filter((m) => m.text.trim() !== "")
      .slice(0, 8);

    // Header.
    const hIn = reveal(t, at(0.03), 0.4);
    ctx.save();
    ctx.globalAlpha *= hIn;
    drawStrokeGlyph(ctx, "arrow-left", 62, 88, 40, primary, 4.5);
    socialAvatar(ctx, 146, 88, 38, {
      img: avatarImg(sc),
      name,
      accent,
      ringGradient: igGradient(ctx, 100, 42, 192, 134, accent),
      ringGradientWidth: 4,
    });
    const nw = drawText(ctx, name, 202, 72, { size: 31 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 470 });
    drawText(ctx, username, 202 + nw + 14 * S, 74, { size: 23 * S, weight: 450, color: muted, baseline: "middle", maxWidth: 220 });
    // Typing state.
    const arrivals: number[] = [];
    for (let i = 0; i < messages.length; i++) arrivals.push(at(0.26 + i * 0.26));
    let typingNow = false;
    if (showTyping) {
      for (let i = 0; i < messages.length; i++) {
        if (messages[i].side !== "them") continue;
        const prev = i === 0 ? at(0.08) : arrivals[i - 1];
        if (t >= prev + 0.08 && t < arrivals[i]) typingNow = true;
      }
    }
    if (typingNow) {
      drawText(ctx, "sedang mengetik", 202, 108, { size: 21 * S, weight: 500, color: accent, baseline: "middle", maxWidth: 320 });
      for (let k = 0; k < 3; k++) {
        const lift = 0.5 + 0.5 * Math.sin(t * 9 - k * 0.9);
        ctx.save();
        ctx.globalAlpha *= 0.45 + 0.55 * lift;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(202 + 176 + k * 14, 108 - lift * 4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      drawText(ctx, "Aktif sekarang", 202, 108, { size: 21 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 320 });
    }
    fillCircleAccent(ctx, 934, 88, 24, accent);
    drawGlyph(ctx, "camera", 934, 88, 34, "#ffffff", 3.5);
    fillRR(ctx, 44, 150, W - 88, 2, 1, theme.border);
    ctx.restore();

    // Measure and lay out bubbles bottom-up.
    const textSize = 28 * S;
    const lh = 38 * S;
    const padX = 26;
    const padY = 19;
    const gap = 16;
    const maxBubbleW = 660;
    const contentMax = maxBubbleW - padX * 2;
    const rows = messages.map((m) => {
      const lines = wrapLines(ctx, m.text, contentMax, textSize, 450).slice(0, 6);
      let maxW = 0;
      for (const l of lines) maxW = Math.max(maxW, measureWidth(ctx, l, textSize, 450));
      return { m, lines, w: Math.min(maxBubbleW, Math.max(96, maxW + padX * 2)), h: lines.length * lh + padY * 2 };
    });
    const inputTop = H - 176;
    const areaTop = 180;
    let total = 0;
    for (const r of rows) total += r.h + gap;
    let y = Math.max(areaTop, inputTop - 18 - total);

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const mine = r.m.side === "me";
      const p = reveal(t, arrivals[i], 0.36);
      const bx = mine ? W - 48 - r.w : 48;
      if (p > 0.002) {
        ctx.save();
        ctx.globalAlpha *= clamp01(p * 1.3);
        ctx.translate((1 - p) * (mine ? 48 : -48), 0);
        ctx.scale(0.9 + 0.1 * p, 0.9 + 0.1 * p);
        const cx = bx + r.w / 2;
        const cy = y + r.h / 2;
        ctx.translate(cx, cy);
        ctx.translate(-cx, -cy);
        // Bubble fill.
        if (mine) {
          const g = linearGradient(ctx, bx, y, bx + r.w, y + r.h, [
            [0, accent],
            [1, mixHex(accent, "#000000", 0.24)],
          ]);
          fillRR(ctx, bx, y, r.w, r.h, 30, g);
        } else {
          fillRR(ctx, bx, y, r.w, r.h, 30, sc.light ? "#ffffff" : sc.glass ? "rgba(255,255,255,0.1)" : "#232838");
          strokeRR(ctx, bx + 1, y + 1, r.w - 2, r.h - 2, 29, theme.border, 1.5);
        }
        for (let li = 0; li < r.lines.length; li++) {
          drawText(ctx, r.lines[li], bx + padX, y + padY + li * lh + lh / 2, {
            size: textSize,
            weight: 450,
            color: mine ? "#ffffff" : primary,
            baseline: "middle",
            maxWidth: r.w - padX * 2 + 2,
          });
        }
        ctx.restore();
      }
      y += r.h + gap;
    }

    // Input bar.
    const barIn = pop(sc, at(0.06), 0.8, "lembut");
    ctx.save();
    ctx.globalAlpha *= clamp01(barIn * 2);
    const barY = H - 142;
    fillRR(ctx, 44, barY, W - 88, 92, 46, sc.light ? "#ffffff" : sc.glass ? "rgba(255,255,255,0.08)" : "#1a1f2e");
    strokeRR(ctx, 45, barY + 1, W - 90, 90, 45, theme.border, 1.5);
    fillRR(ctx, 118, barY + 14, W - 260, 64, 32, accent);
    drawText(ctx, placeholder, 146, barY + 47, { size: 26 * S, weight: 500, color: "rgba(255,255,255,0.94)", baseline: "middle", maxWidth: W - 350 });
    drawGlyph(ctx, "plus", 82, barY + 46, 36, primary, 4);
    drawGlyph(ctx, "send", W - 86, barY + 45, 38, accent, 4);
    ctx.restore();

    // Brand mark & meta footer.
    brandBadge(sc, "instagram", 76, 1046, 22);
    drawText(ctx, `Instagram · ${formatTimeCode(0)}`, 112, 1047, { size: 20 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 300 });
    void ease;
    closeScene(sc);
  },
});

function fillCircleAccent(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, accent: string): void {
  ctx.save();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
