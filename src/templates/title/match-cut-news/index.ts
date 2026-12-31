import { clamp, clamp01, ease } from "../../../engine/easing";
import { drawPhotoCover, drawText, fillRR, measureWidth, strokeRR } from "../../../engine/draw";
import { defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  MARKER_STYLE_OPTIONS,
  NEWS_PAGE_OPTIONS,
  cutSettle,
  drawColumnFlow,
  drawMarkerShape,
  drawPaperTexture,
  drawPhrase,
  fitPhrase,
  flowPhraseColumns,
  markerInk,
  newsPalette,
  resolveMarkerStyle,
  type MarkerStyle,
  type PhraseLayout,
} from "../../_shared/match-cut";

const PAGE_W = 900;
const PAGE_H = 1200;
const MARGIN = 44;
const SERIF = 'Georgia, "Times New Roman", "Noto Color Emoji", serif';
const NEWS_FILLER =
  "A number of industry players assess that this change is taking place quickly in various big cities." +
  "They say the new habit grows from the device closest to hand." +
  "Field data shows an even spike in almost all age groups." +
  "Observers advise readers to pay attention to small details that are often overlooked in the news." +
  "On the other hand, small businesses are starting to adjust the way they greet customers every day." +
  "The regional government plans to review old regulations to suit current conditions." +
  "Sejumlah pakar mengingatkan pentingnya verifikasi sebelum membagikan kabar di ruang publik. " +
  "Until this news was published, the latest developments were still being monitored from the field.";

function upper(value: string, fallback: string): string {
  return value.trim().toUpperCase() || fallback;
}

function fitSingleLine(ctx: CanvasRenderingContext2D, text: string, maxW: number, start: number, weight: number): number {
  let size = start;
  for (let i = 0; i < 24 && measureWidth(ctx, text, size, weight) > maxW; i++) size *= 0.94;
  return Math.max(24, size);
}

export const matchCutNews: TemplateDef = defineTemplate({
  id: "match-cut-news",
  omitFields: ["color"],
  name: "Match cut newspaper",
  category: "title",
  categoryLabel: "Title",
  description:
    "Editorial-style multi-column dense newspaper pages, zoom in to highlighted words in the title or body, then hard cut to kinetic phrases with marker. Color to Print page styles and Highlighter, Block, or Hand drawn markers.",
  schema: [
    { key: "pageStyle", label: "Newspaper page style", type: "select", group: "Style", options: NEWS_PAGE_OPTIONS },
    { key: "markerStyle", label: "Marker style", type: "select", group: "Style", options: MARKER_STYLE_OPTIONS },
    { key: "masthead", label: "Newspaper name (masthead)", type: "text", group: "Content", placeholder: "HARIAN PAGI" },
    { key: "date", label: "Date/edition", type: "text", group: "Content" },
    { key: "tag", label: "Kicker", type: "text", group: "Content", placeholder: "EXCLUSIVE" },
    { key: "headline", label: "Newspaper headline", type: "textarea", group: "Content" },
    {
      key: "highlight",
      label: "Highlighted words (title or content)",
      type: "text",
      group: "Content",
      help: "Search in the title first, then in the body text. This phrase is zoomed and matched cut.",
    },
    { key: "body", label: "Newspaper body text", type: "textarea", group: "Content" },
    { key: "photo", label: "Newspaper photo (optional)", type: "image", group: "Content" },
    { key: "cutText", label: "Big text after cut", type: "textarea", group: "Content" },
    { key: "cutSub", label: "Subtext after the cut", type: "text", group: "Content" },
    {
      key: "photoTone",
      label: "Newspaper photo tone",
      type: "select",
      group: "Style",
      options: [
        { value: "auto", label: "Follow page style" },
        { value: "mono", label: "Black & white" },
      ],
    },
    { key: "cutMoment", label: "Cut moment (% of duration)", type: "slider", group: "Motion", min: 30, max: 70, step: 1 },
  ],
  defaults: {
    style: "light",
    accent: "#c9242b",
    pageStyle: "color",
    markerStyle: "stabilo",
    masthead: "MORNING DAILY",
    date: "This morning's edition · Thursday",
    tag: "EXCLUSIVE",
    headline: "New breakthroughs are changing the way we create content every day",
    highlight: "new breakthrough",
    body: "A number of creators are starting to abandon the old ways. By combining moving text and cut images, previously complex messages become easy to understand in a matter of seconds. Observers assess that this trend will continue to grow throughout the year.",
    photo: "",
    cutText: "NEW BREAKTHROUGH",
    cutSub: "A new way to create content, starting today.",
    photoTone: "auto",
    cutMoment: 50,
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
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const pageStyle = str(params, "pageStyle", "color");
    const markerStyle: MarkerStyle = resolveMarkerStyle(params.markerStyle);
    const pal = newsPalette(pageStyle, theme.accent);
    const marker = markerInk(markerStyle);

    const masthead = upper(str(params, "masthead", "HARIAN PAGI"), "HARIAN PAGI");
    const date = str(params, "date", "").trim();
    const tag = upper(str(params, "tag", ""), "");
    const headline = str(params, "headline", "").trim() || "Newspaper headline";
    const highlight = str(params, "highlight", "").trim();
    const body = str(params, "body", "").trim();
    const cutText = upper(str(params, "cutText", ""), highlight.toUpperCase() || headline.toUpperCase());
    const cutSub = str(params, "cutSub", "").trim();
    const monoPhoto = str(params, "photoTone", "auto") === "mono";
    const cutShare = Math.min(70, Math.max(30, num(params, "cutMoment", 50))) / 100;
    const photoRef = str(params, "photo", "").trim();
    const photoImg = assets.getImage(photoRef || "sample:1");
    const contentW = PAGE_W - MARGIN * 2;

    // ---------------- Page layout (page coordinates) ----------------
    const headLay: PhraseLayout = fitPhrase(
      ctx,
      headline.toUpperCase(),
      highlight.toUpperCase(),
      contentW - 4,
      76,
      900,
      4,
      { lineHeightMul: 1.04 },
    );
    const keysY = 200;
    const headY = 236;
    const headX = MARGIN;
    const ruleY = headY + headLay.h + 16;
    const mainTop = ruleY + 16;
    const bottom = PAGE_H - 56;
    const colGap = 18;
    const colW = (contentW - colGap * 3) / 4;

    const photoTop = mainTop;
    const photoW = colW * 2 + colGap;
    const photoH = Math.round(photoW * 0.58);
    const secondHeadSize = 21;
    const secondHeadText = "City residents turn to short videos for news";
    const secondHeadY = photoTop + photoH + 30;
    const secondHeadLines = 2;
    const secondHeadH = secondHeadLines * secondHeadSize * 1.12;
    const rightTop = secondHeadY + secondHeadH + 16;

    const columns = [
      { x: MARGIN, top: mainTop, bottom },
      { x: MARGIN + colW + colGap, top: mainTop, bottom },
      { x: MARGIN + (colW + colGap) * 2, top: rightTop, bottom },
      { x: MARGIN + (colW + colGap) * 3, top: rightTop, bottom },
    ];

    const headHasHl = headLay.hlBox !== null;
    const flowText = `${body} ${NEWS_FILLER} ${NEWS_FILLER} ${NEWS_FILLER}`;
    const bodyFlow = flowPhraseColumns(
      ctx,
      flowText,
      headHasHl ? "" : highlight,
      colW,
      columns,
      15.5,
      500,
      1.36,
      SERIF,
    );
    const hl = headHasHl && headLay.hlBox ? headLay.hlBox : bodyFlow.hlBox;
    const focusPageX = headHasHl && headLay.hlBox ? headX + headLay.hlBox.x + headLay.hlBox.w / 2 : hl ? hl.x + hl.w / 2 : PAGE_W / 2;
    const focusPageY = headHasHl && headLay.hlBox ? headY + headLay.hlBox.y + headLay.hlBox.h / 2 : hl ? hl.y + hl.h / 2 : PAGE_H / 2;

    const baseScale = Math.min((safe.w * 0.76) / PAGE_W, (safe.h * 0.84) / PAGE_H);

    const drawPage = (): void => {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.36)";
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 20;
      fillRR(ctx, 0, 0, PAGE_W, PAGE_H, 4, pal.paper);
      ctx.restore();
      fillRR(ctx, 0, 0, PAGE_W, PAGE_H, 4, pal.paper);
      drawPaperTexture(ctx, PAGE_W, PAGE_H, pal, 17);
      strokeRR(ctx, 12, 12, PAGE_W - 24, PAGE_H - 24, 1, pal.rule, 1.5);

      // Top strip + masthead.
      drawText(ctx, date || "This morning's edition", MARGIN, 26, {
        size: 14,
        weight: 600,
        color: pal.inkSoft,
        baseline: "top",
        maxWidth: contentW * 0.55,
      });
      drawText(ctx, "HARGA Rp2.500 · 24 HALAMAN", PAGE_W - MARGIN, 26, {
        size: 14,
        weight: 600,
        color: pal.inkSoft,
        align: "right",
        baseline: "top",
      });
      ctx.fillStyle = pal.ink;
      ctx.fillRect(MARGIN, 48, contentW, 3);
      ctx.fillStyle = pal.rule;
      ctx.fillRect(MARGIN, 55, contentW, 1);

      const mastSize = fitSingleLine(ctx, masthead, contentW - 12, 80, 900);
      drawText(ctx, masthead, PAGE_W / 2, 68, {
        size: mastSize,
        weight: 900,
        color: pal.ink,
        align: "center",
        baseline: "top",
        tracking: Math.max(1, mastSize * 0.022),
      });
      ctx.fillStyle = pal.ink;
      ctx.fillRect(MARGIN, 152, contentW, 2.5);
      ctx.fillRect(MARGIN, 158, contentW, 1);

      // Kicker.
      if (tag) {
        ctx.fillStyle = pal.accent;
        ctx.fillRect(MARGIN, keysY + 2, 8, 22);
        drawText(ctx, tag, MARGIN + 18, keysY, {
          size: 21,
          weight: 800,
          color: pal.accent,
          baseline: "top",
          tracking: 2.2,
          maxWidth: contentW - 30,
        });
        drawText(ctx, "LAPORAN KHUSUS", PAGE_W - MARGIN, keysY + 1, {
          size: 14,
          weight: 700,
          color: pal.inkSoft,
          align: "right",
          baseline: "top",
          tracking: 1.4,
        });
      }

      // Headline with print misregistration for the Print style.
      if (pal.texture === "print") {
        drawPhrase(ctx, headLay, headX + 2.2, headY + 1.4, "rgba(25,25,25,0.18)", { markerStyle });
        drawPhrase(ctx, headLay, headX - 1.6, headY - 0.8, "rgba(25,25,25,0.1)", { markerStyle });
      }
      if (highlight) {
        drawPhrase(ctx, headLay, headX, headY, pal.ink, {
          markerColor: marker.color,
          markerAlpha: marker.alpha,
          markerStyle,
          markerSeed: 11,
        });
      } else {
        drawPhrase(ctx, headLay, headX, headY, pal.ink);
      }

      // Rule under headline.
      ctx.fillStyle = pal.ink;
      ctx.fillRect(MARGIN, ruleY, contentW, 3);
      ctx.fillStyle = pal.rule;
      ctx.fillRect(MARGIN, ruleY + 5, contentW, 1);

      // Vertical column rules.
      ctx.fillStyle = pal.rule;
      ctx.globalAlpha *= 0.55;
      ctx.fillRect(columns[1].x - colGap / 2, mainTop, 1, bottom - mainTop);
      ctx.fillRect(columns[2].x - colGap / 2, mainTop, 1, bottom - mainTop);
      ctx.fillRect(columns[2].x + colW + colGap / 2, rightTop, 1, bottom - rightTop);
      ctx.globalAlpha = 1;

      // Photo block spanning columns 3-4.
      const photoX = columns[2].x;
      ctx.save();
      ctx.filter = monoPhoto ? "grayscale(1) contrast(1.08)" : pal.photoFilter;
      drawPhotoCover(ctx, photoImg, photoX, photoTop, photoW, photoH, { radius: 0 });
      ctx.restore();
      ctx.fillStyle = pal.photoWash;
      ctx.fillRect(photoX, photoTop, photoW, photoH);
      if (pal.texture === "print" || pal.texture === "photocopy") {
        ctx.fillStyle = pal.dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.12)";
        for (let y = photoTop + 3; y < photoTop + photoH; y += 6) {
          for (let x = photoX + 3; x < photoX + photoW; x += 6) ctx.fillRect(x, y, 1.6, 1.6);
        }
      }
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(photoX + 0.5, photoTop + 0.5, photoW - 1, photoH - 1);
      drawText(ctx, "PHOTO: DAILY MORNING DOCUMENTATION", photoX, photoTop + photoH + 5, {
        size: 11.5,
        weight: 600,
        color: pal.inkSoft,
        baseline: "top",
        tracking: 0.6,
      });
      // Secondary headline under the photo.
      ctx.fillStyle = pal.rule;
      ctx.fillRect(photoX, secondHeadY - 12, photoW, 1);
      drawText(ctx, secondHeadText, photoX, secondHeadY, {
        size: secondHeadSize,
        weight: 800,
        color: pal.ink,
        baseline: "top",
        maxWidth: photoW,
        tracking: 0.2,
      });

      // Dense multi-column body.
      drawColumnFlow(ctx, bodyFlow, pal.ink, {
        markerColor: marker.color,
        markerStyle,
        markerAlpha: marker.alpha,
        markerSeed: 5,
      });

      // Footer.
      ctx.fillStyle = pal.rule;
      ctx.fillRect(MARGIN, PAGE_H - 46, contentW, 1.5);
      drawText(ctx, `${masthead} · EDISI CETAK`, MARGIN, PAGE_H - 36, {
        size: 12.5,
        weight: 700,
        color: pal.inkSoft,
        baseline: "top",
        tracking: 0.8,
      });
      drawText(ctx, "HALAMAN 1", PAGE_W - MARGIN, PAGE_H - 36, {
        size: 12.5,
        weight: 700,
        color: pal.inkSoft,
        align: "right",
        baseline: "top",
        tracking: 1.2,
      });
      drawText(ctx, "Berita selengkapnya di halaman 4", PAGE_W / 2, PAGE_H - 36, {
        size: 12.5,
        weight: 600,
        color: pal.inkSoft,
        align: "center",
        baseline: "top",
      });
    };

    const cutAt = Math.max(0.5, Math.min(avail * cutShare, 2.1));

    // ---------------- Phase 1: push-in then deep zoom into the highlighted words ----------------
    if (local < cutAt) {
      const p = clamp01(local / cutAt);
      const cam = ease("ease-in-out", p);
      const whip = clamp01((p - 0.84) / 0.16);
      const zoomEnd = hl
        ? clamp(
            Math.min(
              (safe.w * 0.62) / Math.max(1, hl.w * baseScale),
              (safe.h * 0.34) / Math.max(1, hl.h * baseScale),
            ),
            2,
            14,
          )
        : 2.4;
      const zoom = 1 + (zoomEnd - 1) * cam + (zoomEnd - 1) * 0.06 * whip * whip;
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

    // ---------------- Phase 2: hard cut to kinetic phrase + marker ----------------
    const dt = local - cutAt;
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, c.width, c.height);
    drawPaperTexture(ctx, c.width, c.height, pal, 31);
    const frameM = Math.min(safe.w, safe.h) * 0.032;
    ctx.fillStyle = pal.ink;
    ctx.fillRect(safe.x + frameM, safe.y + frameM, safe.w - frameM * 2, 4);
    ctx.fillRect(safe.x + frameM, safe.y + safe.h - frameM - 4, safe.w - frameM * 2, 4);

    const maxW = safe.w * 0.86;
    const startSize = Math.min(safe.w * 0.2, safe.h * 0.2) * fs;
    const normCut = cutText.toLocaleLowerCase();
    const normHl = highlight.toLocaleLowerCase();
    const cutHighlight = normHl && normCut.includes(normHl) ? highlight : cutText;
    const phrase = fitPhrase(ctx, cutText, cutHighlight, maxW - 8, startSize, 900, 3, {
      lineHeightMul: 1.07,
    });
    const kickSize = Math.max(20 * u * fs, Math.min(32 * u * fs, safe.w * 0.03));
    const subSize = Math.max(24 * u * fs, Math.min(46 * u * fs, safe.w * 0.038, safe.h * 0.048));
    const subLinesMax = 2;
    const subLines = cutSub ? fitWrapped(ctx, cutSub, safe.w * 0.8, subSize, 600, subLinesMax) : [];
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
    const textX = cx - (maxW - 8) / 2;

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
        color: pal.accent,
        align: "center",
        baseline: "middle",
        tracking: 3,
        maxWidth: safe.w * 0.7,
      });
      const half = Math.min(safe.w * 0.35, tw / 2 + 6);
      const ly = kickY + kickH / 2;
      ctx.fillStyle = pal.accent;
      ctx.fillRect(cx - half - 84 * u, ly - 2, 62 * u, 4);
      ctx.fillRect(cx + half + 22 * u, ly - 2, 62 * u, 4);
    }

    // Markers swipe in from the left with the chosen marker style, then the phrase sits on top.
    for (const m of phrase.markers) {
      const mp = ease("expo-out", clamp01((dt - 0.02 - m.line * 0.055) / 0.26));
      if (mp <= 0.002) continue;
      drawMarkerShape(
        ctx,
        textX + m.x0,
        textY + m.line * phrase.lineH + phrase.size * 0.06,
        m.x1 - m.x0,
        phrase.size * 1.06,
        markerStyle,
        marker.color,
        { alpha: 1, radius: phrase.size * marker.radiusMul, seed: 21 + m.line, progress: mp },
      );
    }
    drawPhrase(ctx, { ...phrase, markers: [] }, textX, textY, pal.ink);

    for (let i = 0; i < subLines.length; i++) {
      const sp = ease("expo-out", clamp01((dt - 0.14 - i * 0.06) / 0.34));
      if (sp <= 0.002) continue;
      drawText(ctx, subLines[i], cx, subY + i * subLH + (1 - sp) * 14 * u, {
        size: subSize,
        weight: 600,
        color: pal.inkSoft,
        align: "center",
        baseline: "top",
        alpha: sp,
        maxWidth: safe.w * 0.84,
      });
    }
    ctx.restore();
  },
});


/** Wraps a caption to at most `maxLines` lines, shrinking until it fits. */
function fitWrapped(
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

