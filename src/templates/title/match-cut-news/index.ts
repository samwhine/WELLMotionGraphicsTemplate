import { clamp, clamp01, ease } from "../../../engine/easing";
import {
  drawPhotoCover,
  drawText,
  fillRR,
  measureWidth,
  strokeRR,
  wrapLines,
} from "../../../engine/draw";
import { defineTemplate, fontScale, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { cutSettle, drawPhrase, fitPhrase, type PhraseLayout } from "../../_shared/match-cut";

const PAPER = "#f4efe3";
const INK = "#15130f";
const INK_SOFT = "rgba(21,19,15,0.76)";
const MARKER = "#ffe14d";
const PAGE_W = 900;
const PAGE_H = 1200;

export const matchCutNews: TemplateDef = defineTemplate({
  id: "match-cut-news",
  name: "Match cut koran",
  category: "title",
  categoryLabel: "Judul",
  description: "Halaman koran di-zoom cepat ke kata yang di-highlight lalu match cut ke teks layar penuh. Semua kata bisa diubah.",
  schema: [
    { key: "masthead", label: "Nama koran (masthead)", type: "text", group: "Konten", placeholder: "HARIAN PAGI" },
    { key: "date", label: "Tanggal / edisi", type: "text", group: "Konten" },
    { key: "tag", label: "Kicker", type: "text", group: "Konten", placeholder: "EKSKLUSIF" },
    { key: "headline", label: "Judul koran", type: "textarea", group: "Konten" },
    { key: "highlight", label: "Kata di-highlight di judul", type: "text", group: "Konten", help: "Harus ada di dalam judul. Frasa ini yang di-zoom dan di-match cut." },
    { key: "body", label: "Teks isi koran", type: "textarea", group: "Konten" },
    { key: "photo", label: "Foto koran (opsional)", type: "image", group: "Konten" },
    { key: "cutText", label: "Teks besar setelah cut", type: "textarea", group: "Konten" },
    { key: "cutSub", label: "Subteks setelah cut", type: "text", group: "Konten" },
  ],
  defaults: {
    style: "dark",
    accent: "#c9242b",
    masthead: "HARIAN PAGI",
    date: "Edisi pagi ini",
    tag: "EKSKLUSIF",
    headline: "Terobosan baru mengubah cara kita membuat konten setiap hari",
    highlight: "terobosan baru",
    body: "Sejumlah kreator mulai meninggalkan cara lama. Dengan memadukan teks bergerak dan potongan gambar, pesan yang tadinya rumit jadi mudah dipahami dalam hitungan detik. Pengamat menilai tren ini akan terus tumbuh sepanjang tahun.",
    photo: "",
    cutText: "TEROBOSAN BARU",
    cutSub: "Cara baru membuat konten, mulai hari ini.",
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.3,
    exitDur: 0.3,
    delay: 0.1,
    spring: "tegas",
  },
  getDuration: simpleDuration,
  render(c) {
    const timing = contentTiming(c);
    if (timing.local <= 0) return;
    const { ctx, safe, u, params, theme, assets } = c;
    const local = timing.local;
    const avail = timing.avail;
    const fs = fontScale(params);
    const accent = theme.accent;
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const masthead = str(params, "masthead", "HARIAN PAGI").trim().toUpperCase() || "HARIAN PAGI";
    const date = str(params, "date", "").trim();
    const tag = str(params, "tag", "").trim().toUpperCase();
    const headline = str(params, "headline", "").trim() || "Judul koran";
    const highlight = str(params, "highlight", "").trim();
    const body = str(params, "body", "").trim();
    const cutText = str(params, "cutText", "").trim().toUpperCase() || highlight.toUpperCase() || headline.toUpperCase();
    const cutSub = str(params, "cutSub", "").trim();
    const photoRef = str(params, "photo", "").trim();
    const photoImg = assets.getImage(photoRef || "sample:1");

    const cutAt = Math.max(0.5, Math.min(avail * 0.5, 2.1));
    const margin = 56;
    const contentW = PAGE_W - margin * 2;

    // ---------------- Newspaper page layout (page coordinates) ----------------
    const headSize = Math.min(84, contentW * 0.115);
    const headLay: PhraseLayout = fitPhrase(ctx, headline.toUpperCase(), highlight.toUpperCase(), contentW - 10, headSize, 900, 4, {
      lineHeightMul: 1.1,
    });
    const headY = 274;
    const headX = margin;
    const keysY = Math.max(236, headY - 38);
    const ruleY = headY + headLay.h + 26;
    const colY = ruleY + 30;
    const colGap = 30;
    const colW = (contentW - colGap) / 2;
    const photoH = 250;

    // Camera target: the highlighted phrase (fallback: headline block centre).
    const hl = headLay.hlBox;
    const focusPageX = hl ? headX + hl.x + hl.w / 2 : PAGE_W / 2;
    const focusPageY = hl ? headY + hl.y + hl.h / 2 : headY + headLay.h / 2;

    const baseScale = Math.min((safe.w * 0.76) / PAGE_W, (safe.h * 0.82) / PAGE_H);

    const drawPage = (): void => {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 20;
      fillRR(ctx, 0, 0, PAGE_W, PAGE_H, 6, PAPER);
      ctx.restore();
      fillRR(ctx, 0, 0, PAGE_W, PAGE_H, 6, PAPER);
      strokeRR(ctx, 14, 14, PAGE_W - 28, PAGE_H - 28, 2, "rgba(21,19,15,0.16)", 2);

      // Masthead.
      ctx.fillStyle = INK;
      ctx.fillRect(margin, 40, contentW, 8);
      drawText(ctx, masthead, PAGE_W / 2, 60, {
        size: 88,
        weight: 900,
        color: INK,
        align: "center",
        baseline: "top",
        maxWidth: contentW - 16,
        tracking: 1.5,
      });
      ctx.fillRect(margin, 164, contentW, 3);
      if (date) {
        drawText(ctx, date, margin, 176, { size: 22, weight: 600, color: INK_SOFT, baseline: "top", maxWidth: contentW * 0.6 });
      }
      drawText(ctx, "EDISI CETAK", PAGE_W - margin, 176, {
        size: 22,
        weight: 600,
        color: INK_SOFT,
        align: "right",
        baseline: "top",
      });
      ctx.fillStyle = "rgba(21,19,15,0.35)";
      ctx.fillRect(margin, 208, contentW, 2);

      // Kicker.
      if (tag) {
        ctx.fillStyle = accent;
        ctx.fillRect(margin, keysY, 10, 26);
        drawText(ctx, tag, margin + 22, keysY + 1, {
          size: 25,
          weight: 800,
          color: accent,
          baseline: "top",
          tracking: 2.4,
          maxWidth: contentW - 40,
        });
      }

      // Headline with highlight marker.
      drawPhrase(ctx, headLay, headX, headY, INK, { markerColor: MARKER, radius: 9 });

      // Divider under headline.
      ctx.fillStyle = INK;
      ctx.fillRect(margin, ruleY, contentW, 3);

      // Body column (left).
      if (body) {
        const bSize = 26;
        const bLH = 37;
        const lines = wrapLines(ctx, body, colW, bSize, 500).slice(0, 8);
        lines.forEach((line, i) => {
          drawText(ctx, line, margin, colY + i * bLH, { size: bSize, weight: 500, color: "rgba(21,19,15,0.86)", baseline: "top" });
        });
      }

      // Photo column (right), print-styled grayscale with a soft ink wash.
      const px = margin + colW + colGap;
      ctx.save();
      ctx.filter = "grayscale(1) contrast(1.08)";
      drawPhotoCover(ctx, photoImg, px, colY, colW, photoH, { radius: 2 });
      ctx.fillStyle = "rgba(21,19,15,0.1)";
      ctx.fillRect(px, colY, colW, photoH);
      ctx.restore();
      drawText(ctx, "FOTO: DOKUMENTASI", px, colY + photoH + 10, { size: 16, weight: 600, color: INK_SOFT, baseline: "top" });

      // Lower text columns simulated as print bars.
      const lowRule = 924;
      ctx.fillStyle = "rgba(21,19,15,0.4)";
      ctx.fillRect(margin, lowRule, contentW, 2);
      const cols = 3;
      const gap3 = 26;
      const cw = (contentW - gap3 * (cols - 1)) / cols;
      for (let col = 0; col < cols; col++) {
        const x0 = margin + col * (cw + gap3);
        for (let row = 0; row < 12; row++) {
          const seed = (col * 7 + row * 5) % 6;
          const w = cw * (0.62 + seed * 0.07);
          ctx.fillStyle = "rgba(21,19,15,0.17)";
          ctx.fillRect(x0, lowRule + 26 + row * 17, w, 8);
        }
      }
      drawText(ctx, "HALAMAN 1", PAGE_W / 2, PAGE_H - 48, { size: 18, weight: 700, color: INK_SOFT, align: "center", baseline: "top", tracking: 1.5 });
    };

    // ---------------- Phase 1: zoom into the highlighted word ----------------
    if (local < cutAt) {
      const p = clamp01(local / cutAt);
      const cam = ease("ease-in-out", p);
      const whip = clamp01((p - 0.82) / 0.18);
      const zoomEnd = hl
        ? clamp(
            Math.min(
              (safe.w * 0.8) / Math.max(1, hl.w * baseScale),
              (safe.h * 0.46) / Math.max(1, hl.h * baseScale),
            ),
            1.5,
            11,
          )
        : 2.1;
      const zoom = 1 + (zoomEnd - 1) * cam + (zoomEnd - 1) * 0.04 * whip * whip;
      const rot = (-1.4 + 1.4 * ease("ease-out", clamp01(local / (cutAt * 0.7)))) * (Math.PI / 180);
      const fx = PAGE_W / 2 + (focusPageX - PAGE_W / 2) * cam;
      const fy = PAGE_H / 2 + (focusPageY - PAGE_H / 2) * cam;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.scale(baseScale * zoom, baseScale * zoom);
      ctx.translate(-fx, -fy);
      drawPage();
      ctx.restore();
      return;
    }

    // ---------------- Phase 2: full-screen kinetic title (post match cut) ----------------
    const dt = local - cutAt;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = INK;
    const frameM = Math.min(safe.w, safe.h) * 0.035;
    ctx.fillRect(safe.x + frameM, safe.y + frameM, safe.w - frameM * 2, 4);
    ctx.fillRect(safe.x + frameM, safe.y + safe.h - frameM - 4, safe.w - frameM * 2, 4);

    const maxW = safe.w * 0.86;
    const startSize = Math.min(safe.w * 0.2, safe.h * 0.2) * fs;
    const phrase = fitPhrase(ctx, cutText, cutText, maxW - 8, startSize, 900, 3, { lineHeightMul: 1.07 });
    const kickSize = Math.max(20 * u * fs, Math.min(32 * u * fs, safe.w * 0.03));
    const subSize = Math.max(24 * u * fs, Math.min(46 * u * fs, safe.w * 0.038, safe.h * 0.048));
    const subLines = cutSub ? wrapLines(ctx, cutSub, safe.w * 0.8, subSize, 600).slice(0, 2) : [];
    const subLH = subSize * 1.28;
    const kickH = tag ? kickSize * 1.4 : 0;
    const gap1 = tag ? kickSize * 1.05 : 0;
    const gap2 = subLines.length > 0 ? subSize * 0.9 : 0;
    const subH = subLines.length * subLH;
    const totalH = kickH + gap1 + phrase.h + gap2 + subH;
    const top = safe.y + (safe.h - totalH) / 2;
    const kickY = top;
    const textY = top + kickH + gap1;
    const subY = textY + phrase.h + gap2;

    // Snap-in scale settle around the block centre.
    const settle = cutSettle(local, cutAt, 0.34);
    const scale = 1.055 - 0.055 * Math.min(1.08, settle);
    const midY = top + totalH / 2;
    ctx.save();
    ctx.translate(cx, midY);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -midY);

    if (tag) {
      const tw = measureWidth(ctx, tag, kickSize, 800) + tag.length * 3;
      drawText(ctx, tag, cx, kickY + kickH / 2, {
        size: kickSize,
        weight: 800,
        color: accent,
        align: "center",
        baseline: "middle",
        tracking: 3,
        maxWidth: safe.w * 0.7,
      });
      const half = Math.min(safe.w * 0.35, tw / 2 + 6);
      const ly = kickY + kickH / 2;
      ctx.fillStyle = accent;
      ctx.fillRect(cx - half - 84 * u, ly - 2, 62 * u, 4);
      ctx.fillRect(cx + half + 22 * u, ly - 2, 62 * u, 4);
    }

    // Marker boxes swipe in from the left, then the phrase sits on top.
    for (const m of phrase.markers) {
      const mp = ease("expo-out", clamp01((dt - 0.02 - m.line * 0.055) / 0.26));
      if (mp <= 0.002) continue;
      const w = (m.x1 - m.x0) * mp;
      fillRR(ctx, cx - (maxW - 8) / 2 + m.x0, textY + m.line * phrase.lineH + phrase.size * 0.08, w, phrase.size * 1.02, phrase.size * 0.12, MARKER);
    }
    drawPhrase(ctx, { ...phrase, markers: [] }, cx - (maxW - 8) / 2, textY, INK);

    for (let i = 0; i < subLines.length; i++) {
      const sp = ease("expo-out", clamp01((dt - 0.14 - i * 0.06) / 0.34));
      if (sp <= 0.002) continue;
      drawText(ctx, subLines[i], cx, subY + i * subLH + (1 - sp) * 14 * u, {
        size: subSize,
        weight: 600,
        color: "rgba(21,19,15,0.74)",
        align: "center",
        baseline: "top",
        alpha: sp,
        maxWidth: safe.w * 0.84,
      });
    }
    ctx.restore();
  },
});
