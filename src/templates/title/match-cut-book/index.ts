import { clamp, clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, linearGradient, measureWidth, strokeRR, wrapLines } from "../../../engine/draw";
import { defineTemplate, fontScale, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { cutSettle, drawPhrase, fitPhrase, layoutPhrase, type PhraseLayout } from "../../_shared/match-cut";

const PAPER = "#faf4e6";
const INK = "#1c1917";
const INK_SOFT = "rgba(28,25,23,0.7)";
const MARKER = "#ffe08a";
const SERIF = 'Georgia, "Times New Roman", serif';
const PAGE_W = 820;
const PAGE_H = 1120;

export const matchCutBook: TemplateDef = defineTemplate({
  id: "match-cut-book",
  name: "Match cut buku",
  category: "title",
  categoryLabel: "Judul",
  description: "Halaman buku ber-serif di-zoom ke satu kata di paragraf lalu match cut ke judul sinematik layar penuh. Kata dan paragraf bisa diubah.",
  schema: [
    { key: "bookTitle", label: "Judul buku (running head)", type: "text", group: "Konten" },
    { key: "chapter", label: "Bab / kicker", type: "text", group: "Konten", placeholder: "Bab Tiga" },
    { key: "body", label: "Paragraf buku", type: "textarea", group: "Konten" },
    { key: "highlight", label: "Kata di-highlight di paragraf", type: "text", group: "Konten", help: "Harus ada di dalam paragraf. Frasa ini yang di-zoom dan di-match cut." },
    { key: "pageNo", label: "Nomor halaman", type: "text", group: "Konten", placeholder: "142" },
    { key: "cutText", label: "Teks besar setelah cut", type: "textarea", group: "Konten" },
    { key: "cutSub", label: "Subteks setelah cut", type: "text", group: "Konten" },
  ],
  defaults: {
    style: "dark",
    accent: "#9a3412",
    bookTitle: "Catatan Gerak",
    chapter: "Bab Tiga",
    body: "Setiap ide besar dimulai dari satu halaman. Di sinilah kata-kata sederhana berubah menjadi gerakan yang mampu menghentikan pandangan orang dan membuat mereka ingin tahu apa yang terjadi berikutnya.",
    highlight: "sederhana",
    pageNo: "142",
    cutText: "SEDERHANA",
    cutSub: "Setiap ide besar dimulai dari satu halaman.",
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
    const { ctx, safe, u, params, theme } = c;
    const local = timing.local;
    const avail = timing.avail;
    const fs = fontScale(params);
    const accent = theme.accent;
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const bookTitle = str(params, "bookTitle", "").trim();
    const chapter = str(params, "chapter", "").trim().toUpperCase();
    const body = str(params, "body", "").trim() || "Tulis paragraf buku di sini.";
    const highlight = str(params, "highlight", "").trim();
    const pageNo = str(params, "pageNo", "").trim();
    const cutText = str(params, "cutText", "").trim().toUpperCase() || highlight.toUpperCase() || "JUDUL";
    const cutSub = str(params, "cutSub", "").trim();

    const cutAt = Math.max(0.5, Math.min(avail * 0.5, 2.1));
    const margin = 86;
    const contentW = PAGE_W - margin * 2;

    // Body paragraph layout: shrink a little if the text is long so the page stays balanced.
    let bodySize = 35;
    let bodyLay: PhraseLayout = layoutPhrase(ctx, body, highlight, contentW, bodySize, 500, 1.58, SERIF);
    for (let guard = 0; guard < 10 && bodyLay.lines.length > 11; guard++) {
      bodySize *= 0.94;
      bodyLay = layoutPhrase(ctx, body, highlight, contentW, bodySize, 500, 1.58, SERIF);
    }
    const bodyX = margin;
    const bodyY = 316;
    const hl = bodyLay.hlBox;
    const focusPageX = hl ? bodyX + hl.x + hl.w / 2 : PAGE_W / 2;
    const focusPageY = hl ? bodyY + hl.y + hl.h / 2 : bodyY + bodyLay.h / 2;
    const baseScale = Math.min((safe.w * 0.62) / PAGE_W, (safe.h * 0.84) / PAGE_H);

    const drawPage = (): void => {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.4)";
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 20;
      fillRR(ctx, 0, 0, PAGE_W, PAGE_H, 5, PAPER);
      ctx.restore();
      fillRR(ctx, 0, 0, PAGE_W, PAGE_H, 5, PAPER);
      strokeRR(ctx, 12, 12, PAGE_W - 24, PAGE_H - 24, 1, "rgba(28,25,23,0.12)", 1.5);
      // Spine shadow along the left edge.
      ctx.fillStyle = linearGradient(ctx, 0, 0, 54, 0, [
        [0, "rgba(28,25,23,0.2)"],
        [0.4, "rgba(28,25,23,0.06)"],
        [1, "rgba(28,25,23,0)"],
      ]);
      ctx.fillRect(0, 0, 54, PAGE_H);
      // Ribbon bookmark.
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(PAGE_W - 128, 0);
      ctx.lineTo(PAGE_W - 92, 0);
      ctx.lineTo(PAGE_W - 92, 158);
      ctx.lineTo(PAGE_W - 110, 140);
      ctx.lineTo(PAGE_W - 128, 158);
      ctx.closePath();
      ctx.fill();

      // Running head.
      if (bookTitle) {
        drawText(ctx, bookTitle, margin, 68, {
          size: 21,
          weight: 600,
          color: INK_SOFT,
          baseline: "top",
          font: SERIF,
          maxWidth: contentW * 0.6,
        });
      }
      if (chapter) {
        drawText(ctx, chapter, PAGE_W - margin, 68, {
          size: 19,
          weight: 600,
          color: INK_SOFT,
          align: "right",
          baseline: "top",
          font: SERIF,
          tracking: 2.2,
          maxWidth: contentW * 0.4,
        });
      }
      ctx.fillStyle = "rgba(28,25,23,0.35)";
      ctx.fillRect(margin, 110, contentW, 1.5);

      // Chapter kicker + rule.
      if (chapter) {
        drawText(ctx, chapter, margin, 176, {
          size: 24,
          weight: 700,
          color: accent,
          baseline: "top",
          tracking: 3.2,
          maxWidth: contentW * 0.8,
        });
      }
      ctx.fillStyle = accent;
      ctx.fillRect(margin, 222, 74, 4);

      // Paragraph with warm marker behind the highlighted phrase.
      drawPhrase(ctx, bodyLay, bodyX, bodyY, INK, { markerColor: MARKER, radius: bodySize * 0.14 });

      // Footer rule + page number.
      ctx.fillStyle = "rgba(28,25,23,0.28)";
      ctx.fillRect(margin, PAGE_H - 118, contentW, 1.5);
      if (pageNo) {
        drawText(ctx, pageNo, PAGE_W / 2, PAGE_H - 94, {
          size: 24,
          weight: 500,
          color: INK_SOFT,
          align: "center",
          baseline: "top",
          font: SERIF,
        });
      }
    };

    // ---------------- Phase 1: slow push-in that ends in a fast zoom at the word ----------------
    if (local < cutAt) {
      const p = clamp01(local / cutAt);
      const cam = ease("ease-in-out", p);
      const whip = clamp01((p - 0.8) / 0.2);
      const zoomEnd = hl
        ? clamp(
            Math.min(
              (safe.w * 0.74) / Math.max(1, hl.w * baseScale),
              (safe.h * 0.42) / Math.max(1, hl.h * baseScale),
            ),
            1.6,
            12,
          )
        : 2.2;
      const zoom = 1 + (zoomEnd - 1) * cam + (zoomEnd - 1) * 0.05 * whip * whip;
      const rot = (-1.1 + 1.1 * ease("ease-out", clamp01(local / (cutAt * 0.7)))) * (Math.PI / 180);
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

    // ---------------- Phase 2: book-cover title, full-bleed cream paper ----------------
    const dt = local - cutAt;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, c.width, c.height);

    const frameM = Math.min(safe.w, safe.h) * 0.04;
    strokeRR(ctx, safe.x + frameM, safe.y + frameM, safe.w - frameM * 2, safe.h - frameM * 2, 2, "rgba(28,25,23,0.22)", 2);
    const cornerSize = Math.max(16 * u, 22 * u * fs);
    if (bookTitle) {
      drawText(ctx, bookTitle, safe.x + frameM + cornerSize, safe.y + frameM + cornerSize, {
        size: cornerSize,
        weight: 600,
        color: INK_SOFT,
        baseline: "top",
        font: SERIF,
        maxWidth: safe.w * 0.4,
      });
    }
    if (chapter) {
      drawText(ctx, chapter, safe.x + safe.w - frameM - cornerSize, safe.y + frameM + cornerSize, {
        size: cornerSize * 0.9,
        weight: 600,
        color: INK_SOFT,
        align: "right",
        baseline: "top",
        font: SERIF,
        tracking: 2.2,
        maxWidth: safe.w * 0.4,
      });
    }
    if (pageNo) {
      drawText(ctx, pageNo, safe.x + safe.w / 2, safe.y + safe.h - frameM - cornerSize * 1.6, {
        size: cornerSize,
        weight: 500,
        color: INK_SOFT,
        align: "center",
        baseline: "top",
        font: SERIF,
      });
    }

    const maxW = safe.w * 0.82;
    const startSize = Math.min(safe.w * 0.19, safe.h * 0.2) * fs;
    const phrase = fitPhrase(ctx, cutText, cutText, maxW - 8, startSize, 700, 3, {
      lineHeightMul: 1.08,
      font: SERIF,
    });
    const kickSize = Math.max(20 * u * fs, Math.min(32 * u * fs, safe.w * 0.032));
    const subSize = Math.max(24 * u * fs, Math.min(44 * u * fs, safe.w * 0.036, safe.h * 0.046));
    const subLines = cutSub ? wrapLines(ctx, cutSub, safe.w * 0.76, subSize, 500).slice(0, 2) : [];
    const subLH = subSize * 1.3;
    const kickH = chapter ? kickSize * 1.4 : 0;
    const gap1 = chapter ? kickSize * 1.0 : 0;
    const gap2 = subLines.length > 0 ? subSize * 1.05 : 0;
    const subH = subLines.length * subLH;
    const totalH = kickH + gap1 + phrase.h + gap2 + subH;
    const top = safe.y + (safe.h - totalH) / 2;
    const textY = top + kickH + gap1;
    const subY = textY + phrase.h + gap2;

    const settle = cutSettle(local, cutAt, 0.34);
    const scale = 1.05 - 0.05 * Math.min(1.08, settle);
    const midY = top + totalH / 2;
    ctx.save();
    ctx.translate(cx, midY);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -midY);

    if (chapter) {
      const tw = measureWidth(ctx, chapter, kickSize, 700) + chapter.length * 3.2;
      drawText(ctx, chapter, cx, top + kickH / 2, {
        size: kickSize,
        weight: 700,
        color: accent,
        align: "center",
        baseline: "middle",
        tracking: 3.2,
        maxWidth: safe.w * 0.7,
      });
      const half = Math.min(safe.w * 0.34, tw / 2 + 8);
      ctx.fillStyle = accent;
      ctx.fillRect(cx - half - 74 * u, top + kickH / 2 - 1.5, 54 * u, 3);
      ctx.fillRect(cx + half + 20 * u, top + kickH / 2 - 1.5, 54 * u, 3);
    }

    // Highlighter underline (lower than the text block) wiping in left to right.
    for (const m of phrase.markers) {
      const mp = ease("expo-out", clamp01((dt - 0.02 - m.line * 0.055) / 0.3));
      if (mp <= 0.002) continue;
      const w = (m.x1 - m.x0) * mp;
      const h = phrase.size * 0.36;
      fillRR(
        ctx,
        cx - (maxW - 8) / 2 + m.x0,
        textY + m.line * phrase.lineH + phrase.size * 0.82,
        w,
        h,
        h * 0.4,
        MARKER,
      );
    }
    drawPhrase(ctx, { ...phrase, markers: [] }, cx - (maxW - 8) / 2, textY, INK);

    for (let i = 0; i < subLines.length; i++) {
      const sp = ease("expo-out", clamp01((dt - 0.16 - i * 0.06) / 0.36));
      if (sp <= 0.002) continue;
      drawText(ctx, subLines[i], cx, subY + i * subLH + (1 - sp) * 14 * u, {
        size: subSize,
        weight: 500,
        color: INK_SOFT,
        align: "center",
        baseline: "top",
        alpha: sp,
        font: SERIF,
        maxWidth: safe.w * 0.8,
      });
    }
    ctx.restore();
  },
});
