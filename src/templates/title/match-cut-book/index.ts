import { clamp, clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, linearGradient, measureWidth, strokeRR } from "../../../engine/draw";
import { defineTemplate, fontScale, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  BOOK_PAGE_OPTIONS,
  MARKER_STYLE_OPTIONS,
  cutSettle,
  drawColumnFlow,
  drawMarkerShape,
  drawPaperTexture,
  drawPhrase,
  fitPhrase,
  flowPhraseColumns,
  markerInk,
  bookPalette,
  resolveMarkerStyle,
  type MarkerStyle,
  type PhraseLayout,
} from "../../_shared/match-cut";

const PAGE_W = 820;
const PAGE_H = 1120;
const MARGIN = 72;
const SERIF = 'Georgia, "Times New Roman", "Noto Color Emoji", serif';
const BOOK_FILLER =
  "Halaman demi halaman tersusun rapi seperti lapisan waktu yang tidak pernah berhenti berbicara. " +
  "Pembaca diajak menelusuri sudut kota, mengenang percakapan panjang, dan menemukan makna baru dari hal yang biasa. " +
  "Setiap kalimat disusun hati-hati, menjaga irama agar tetap terasa hangat ketika dibaca dengan suara lantang. " +
  "Di antara baris-baris itu tersimpan pertanyaan kecil yang menunggu dijawab oleh keberanian masing-masing. " +
  "Malam semakin larut, lampu meja tetap menyala, dan halaman berikutnya perlahan terbuka seperti janji. " +
  "Tidak ada yang terburu-buru; semuanya mengalir dengan tempo yang pas, seperti musik yang dimainkan dari ingatan.";

function fitSingleLine(ctx: CanvasRenderingContext2D, text: string, maxW: number, start: number, weight: number): number {
  let size = start;
  for (let i = 0; i < 24 && measureWidth(ctx, text, size, weight) > maxW; i++) size *= 0.94;
  return Math.max(16, size);
}

export const matchCutBook: TemplateDef = defineTemplate({
  id: "match-cut-book",
  omitFields: ["color"],
  name: "Match cut buku",
  category: "title",
  categoryLabel: "Judul",
  description:
    "Halaman buku ber-serif padat dua kolom bergaya editorial, zoom dalam ke kata yang di-highlight di paragraf, lalu hard cut ke judul sinematik dengan marker. Gaya Old book, Ink, Lines, atau Photocopy.",
  schema: [
    { key: "pageStyle", label: "Gaya halaman buku", type: "select", group: "Gaya", options: BOOK_PAGE_OPTIONS },
    { key: "markerStyle", label: "Gaya marker", type: "select", group: "Gaya", options: MARKER_STYLE_OPTIONS },
    { key: "bookTitle", label: "Judul buku (running head)", type: "text", group: "Konten" },
    { key: "chapter", label: "Bab / kicker", type: "text", group: "Konten", placeholder: "Bab Tiga" },
    { key: "body", label: "Paragraf buku", type: "textarea", group: "Konten" },
    {
      key: "highlight",
      label: "Kata di-highlight di paragraf",
      type: "text",
      group: "Konten",
      help: "Harus ada di dalam paragraf. Frasa ini yang di-zoom dan di-match cut.",
    },
    { key: "pageNo", label: "Nomor halaman", type: "text", group: "Konten", placeholder: "142" },
    { key: "cutText", label: "Teks besar setelah cut", type: "textarea", group: "Konten" },
    { key: "cutSub", label: "Subteks setelah cut", type: "text", group: "Konten" },
  ],
  defaults: {
    style: "light",
    accent: "#9a3412",
    pageStyle: "old-book",
    markerStyle: "stabilo",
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
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const pageStyle = str(params, "pageStyle", "old-book");
    const markerStyle: MarkerStyle = resolveMarkerStyle(params.markerStyle);
    const pal = bookPalette(pageStyle, theme.accent);
    const marker = markerInk(markerStyle);

    const bookTitle = str(params, "bookTitle", "").trim();
    const chapterRaw = str(params, "chapter", "").trim();
    const chapter = chapterRaw.toUpperCase();
    const body = str(params, "body", "").trim() || "Tulis paragraf buku di sini.";
    const highlight = str(params, "highlight", "").trim();
    const pageNo = str(params, "pageNo", "").trim();
    const cutText = str(params, "cutText", "").trim().toUpperCase() || highlight.toUpperCase() || "JUDUL";
    const cutSub = str(params, "cutSub", "").trim();
    const contentW = PAGE_W - MARGIN * 2;

    // ---------------- Page layout (page coordinates) ----------------
    const chapterY = 120;
    const chapterBlockH = chapter ? 84 : 18;
    const bodyTop = chapterY + chapterBlockH;
    const bottom = PAGE_H - 110;
    const colGap = 34;
    const colW = (contentW - colGap) / 2;
    const columns = [
      { x: MARGIN, top: bodyTop, bottom },
      { x: MARGIN + colW + colGap, top: bodyTop, bottom },
    ];
    const flowText = `${body} ${BOOK_FILLER} ${BOOK_FILLER} ${BOOK_FILLER}`;
    const bodyLay = flowPhraseColumns(ctx, flowText, highlight, colW, columns, 19.5, 500, 1.58, SERIF);
    const hl = bodyLay.hlBox;
    const focusPageX = hl ? hl.x + hl.w / 2 : PAGE_W / 2;
    const focusPageY = hl ? hl.y + hl.h / 2 : bodyTop + 180;
    const baseScale = Math.min((safe.w * 0.64) / PAGE_W, (safe.h * 0.86) / PAGE_H);

    const drawPage = (): void => {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 20;
      fillRR(ctx, 0, 0, PAGE_W, PAGE_H, pageStyle === "old-book" ? 4 : 2, pal.paper);
      ctx.restore();
      fillRR(ctx, 0, 0, PAGE_W, PAGE_H, pageStyle === "old-book" ? 4 : 2, pal.paper);
      drawPaperTexture(ctx, PAGE_W, PAGE_H, pal, 29);

      if (pageStyle === "old-book") {
        // Spine shadow + ribbon bookmark.
        ctx.fillStyle = linearGradient(ctx, 0, 0, 58, 0, [
          [0, "rgba(42,32,24,0.24)"],
          [0.4, "rgba(42,32,24,0.07)"],
          [1, "rgba(42,32,24,0)"],
        ]);
        ctx.fillRect(0, 0, 58, PAGE_H);
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(PAGE_W - 128, 0);
        ctx.lineTo(PAGE_W - 92, 0);
        ctx.lineTo(PAGE_W - 92, 156);
        ctx.lineTo(PAGE_W - 110, 138);
        ctx.lineTo(PAGE_W - 128, 156);
        ctx.closePath();
        ctx.fill();
        strokeRR(ctx, 12, 12, PAGE_W - 24, PAGE_H - 24, 1, pal.rule, 1.5);
        strokeRR(ctx, 18, 18, PAGE_W - 36, PAGE_H - 36, 1, "rgba(42,32,24,0.16)", 1);
      } else if (pageStyle === "ink") {
        strokeRR(ctx, 20, 20, PAGE_W - 40, PAGE_H - 40, 1, "rgba(16,16,16,0.35)", 2);
        strokeRR(ctx, 27, 27, PAGE_W - 54, PAGE_H - 54, 1, "rgba(16,16,16,0.14)", 1);
      } else if (pageStyle === "photocopy") {
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        ctx.fillRect(0, PAGE_H - 6, PAGE_W, 6);
        ctx.fillRect(0, 0, 6, PAGE_H);
      }

      // Running head.
      if (bookTitle) {
        drawText(ctx, bookTitle, MARGIN, 54, {
          size: 17,
          weight: 600,
          color: pal.inkSoft,
          baseline: "top",
          font: SERIF,
          maxWidth: contentW * 0.55,
        });
      }
      if (chapter) {
        drawText(ctx, chapter, PAGE_W - MARGIN, 56, {
          size: 15,
          weight: 600,
          color: pal.inkSoft,
          align: "right",
          baseline: "top",
          font: SERIF,
          tracking: 2,
          maxWidth: contentW * 0.4,
        });
      }
      ctx.fillStyle = pal.rule;
      ctx.fillRect(MARGIN, 90, contentW, 1.5);

      // Chapter title.
      if (chapter) {
        const chSize = fitSingleLine(ctx, chapter, contentW * 0.8, 31, 700);
        drawText(ctx, chapter, MARGIN, chapterY, {
          size: chSize,
          weight: 700,
          color: pal.accent,
          baseline: "top",
          tracking: 2.4,
          font: SERIF,
          maxWidth: contentW * 0.82,
        });
        ctx.fillStyle = pal.accent;
        ctx.fillRect(MARGIN, chapterY + chSize * 1.5, 66, 3);
        ctx.fillStyle = pal.rule;
        ctx.fillRect(MARGIN + 34, chapterY + chSize * 1.5 + 8, contentW - 34, 1);
      }

      // Ruled lines for the notebook style.
      if (pal.texture === "ruled") {
        ctx.strokeStyle = pal.rule;
        ctx.lineWidth = 1;
        for (let i = 0; i < Math.ceil((bottom - bodyTop) / bodyLay.lineH); i++) {
          const y = bodyTop + i * bodyLay.lineH + bodyLay.lineH * 0.86;
          ctx.beginPath();
          ctx.moveTo(MARGIN - 14, y);
          ctx.lineTo(PAGE_W - MARGIN + 10, y);
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(179,38,30,0.45)";
        ctx.beginPath();
        ctx.moveTo(MARGIN - 28, bodyTop - 8);
        ctx.lineTo(MARGIN - 28, bottom + 6);
        ctx.stroke();
      }

      // Paragraph with the selected marker style behind the highlighted phrase.
      drawColumnFlow(ctx, bodyLay, pal.ink, {
        markerColor: marker.color,
        markerStyle,
        markerAlpha: marker.alpha,
        markerSeed: 7,
      });

      // Footer rule + page number.
      ctx.fillStyle = pal.rule;
      ctx.fillRect(MARGIN, PAGE_H - 96, contentW, 1.5);
      if (pageNo) {
        drawText(ctx, pageNo, PAGE_W / 2, PAGE_H - 72, {
          size: 20,
          weight: 500,
          color: pal.inkSoft,
          align: "center",
          baseline: "top",
          font: SERIF,
        });
      }
      drawText(ctx, bookTitle || "Catatan Gerak", MARGIN, PAGE_H - 68, {
        size: 13,
        weight: 600,
        color: pal.inkSoft,
        baseline: "top",
        font: SERIF,
        tracking: 1.2,
        maxWidth: contentW * 0.35,
      });
    };

    const cutAt = Math.max(0.5, Math.min(avail * 0.5, 2.1));

    // ---------------- Phase 1: push-in then deep zoom into the highlighted word ----------------
    if (local < cutAt) {
      const p = clamp01(local / cutAt);
      const cam = ease("ease-in-out", p);
      const whip = clamp01((p - 0.84) / 0.16);
      const zoomEnd = hl
        ? clamp(
            Math.min(
              (safe.w * 0.6) / Math.max(1, hl.w * baseScale),
              (safe.h * 0.32) / Math.max(1, hl.h * baseScale),
            ),
            2,
            15,
          )
        : 2.4;
      const zoom = 1 + (zoomEnd - 1) * cam + (zoomEnd - 1) * 0.06 * whip * whip;
      const rot = (-0.9 + 0.9 * ease("ease-out", clamp01(local / (cutAt * 0.7)))) * (Math.PI / 180);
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

    // ---------------- Phase 2: hard cut to book-cover kinetic title ----------------
    const dt = local - cutAt;
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, c.width, c.height);
    drawPaperTexture(ctx, c.width, c.height, pal, 43);

    const frameM = Math.min(safe.w, safe.h) * 0.038;
    strokeRR(ctx, safe.x + frameM, safe.y + frameM, safe.w - frameM * 2, safe.h - frameM * 2, 2, pal.rule, 2);
    const cornerSize = Math.max(16 * u, 22 * u * fs);
    if (bookTitle) {
      drawText(ctx, bookTitle, safe.x + frameM + cornerSize, safe.y + frameM + cornerSize, {
        size: cornerSize,
        weight: 600,
        color: pal.inkSoft,
        baseline: "top",
        font: SERIF,
        maxWidth: safe.w * 0.4,
      });
    }
    if (chapter) {
      drawText(ctx, chapter, safe.x + safe.w - frameM - cornerSize, safe.y + frameM + cornerSize, {
        size: cornerSize * 0.9,
        weight: 600,
        color: pal.inkSoft,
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
        color: pal.inkSoft,
        align: "center",
        baseline: "top",
        font: SERIF,
      });
    }

    const maxW = safe.w * 0.82;
    const startSize = Math.min(safe.w * 0.19, safe.h * 0.2) * fs;
    const normCut = cutText.toLocaleLowerCase();
    const normHl = highlight.toLocaleLowerCase();
    const cutHighlight = normHl && normCut.includes(normHl) ? highlight : cutText;
    const phrase: PhraseLayout = fitPhrase(ctx, cutText, cutHighlight, maxW - 8, startSize, 700, 3, {
      lineHeightMul: 1.08,
      font: SERIF,
    });
    const kickSize = Math.max(20 * u * fs, Math.min(32 * u * fs, safe.w * 0.032));
    const subSize = Math.max(24 * u * fs, Math.min(44 * u * fs, safe.w * 0.036, safe.h * 0.046));
    const subLines = cutSub ? wrapPlain(ctx, cutSub, safe.w * 0.76, subSize, 500, 2) : [];
    const subLH = subSize * 1.3;
    const kickH = chapter ? kickSize * 1.4 : 0;
    const gap1 = chapter ? kickSize * 1.0 : 0;
    const gap2 = subLines.length > 0 ? subSize * 1.05 : 0;
    const subH = subLines.length * subLH;
    const totalH = kickH + gap1 + phrase.h + gap2 + subH;
    const top = safe.y + (safe.h - totalH) / 2;
    const textY = top + kickH + gap1;
    const subY = textY + phrase.h + gap2;
    const textX = cx - (maxW - 8) / 2;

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
        color: pal.accent,
        align: "center",
        baseline: "middle",
        tracking: 3.2,
        maxWidth: safe.w * 0.7,
      });
      const half = Math.min(safe.w * 0.34, tw / 2 + 8);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(cx - half - 74 * u, top + kickH / 2 - 1.5, 54 * u, 3);
      ctx.fillRect(cx + half + 20 * u, top + kickH / 2 - 1.5, 54 * u, 3);
    }

    // Marker boxes swipe in from the left, then the phrase sits on top.
    for (const m of phrase.markers) {
      const mp = ease("expo-out", clamp01((dt - 0.02 - m.line * 0.055) / 0.3));
      if (mp <= 0.002) continue;
      drawMarkerShape(
        ctx,
        textX + m.x0,
        textY + m.line * phrase.lineH + phrase.size * 0.09,
        m.x1 - m.x0,
        phrase.size * 1.02,
        markerStyle,
        marker.color,
        { alpha: 1, radius: phrase.size * marker.radiusMul, seed: 23 + m.line, progress: mp },
      );
    }
    drawPhrase(ctx, { ...phrase, markers: [] }, textX, textY, pal.ink);

    for (let i = 0; i < subLines.length; i++) {
      const sp = ease("expo-out", clamp01((dt - 0.16 - i * 0.06) / 0.36));
      if (sp <= 0.002) continue;
      drawText(ctx, subLines[i], cx, subY + i * subLH + (1 - sp) * 14 * u, {
        size: subSize,
        weight: 500,
        color: pal.inkSoft,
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

/** Wraps a short subtitle to at most `maxLines` lines. */
function wrapPlain(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  size: number,
  weight: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && measureWidth(ctx, next, size, weight) > maxW) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}
