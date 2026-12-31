import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, strokeRR, withAlpha, wrapLines } from "../../../engine/draw";
import { defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { tsInk } from "../../_shared/textsocial-ui";

const LETTERS = ["A", "B", "C", "D"];

export const questionReveal: TemplateDef = defineTemplate({
  id: "question-reveal",
  name: "Pertanyaan & jawaban",
  category: "title",
  categoryLabel: "Judul",
  description: "Kartu kuis: pertanyaan muncul, pilihan jawaban bergantian masuk, lalu jawaban benar disorot dengan centang sementara pilihan lain meredup.",
  schema: [
    { key: "question", label: "Pertanyaan", type: "textarea", group: "Konten" },
    { key: "options", label: "Pilihan jawaban (satu per baris, maks 4)", type: "textarea", group: "Konten", placeholder: "Pilihan A\nPilihan B\nPilihan C\nPilihan D" },
    { key: "answer", label: "Nomor jawaban benar (1-4)", type: "number", group: "Konten", min: 1, max: 4, step: 1 },
    { key: "note", label: "Catatan setelah jawaban", type: "text", group: "Konten", placeholder: "Penjelasan singkat" },
  ],
  defaults: {
    style: "light",
    accent: "#8b5cf6",
    question: "Planet mana yang paling dekat dengan Matahari?",
    options: "Venus\nMerkurius\nBumi\nMars",
    answer: 2,
    note: "Merkurius berjarak sekitar 58 juta km dari Matahari.",
    duration: 5.6,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
    delay: 0.1,
    spring: "memantul",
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
    const primary = textColor(params, theme);
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const question = str(params, "question", "").trim();
    const options = str(params, "options", "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    const answerIdx = Math.max(0, Math.min(Math.max(0, options.length - 1), Math.round(num(params, "answer", 1)) - 1));
    const note = str(params, "note", "").trim();

    const cardW = Math.min(safe.w * 0.88, 1040 * u);
    const x0 = cx - cardW / 2;

    // Question layout.
    let qSize = Math.min(safe.w * 0.058, safe.h * 0.095, 84 * u) * fs;
    let qLines: string[] = question ? wrapLines(ctx, question, cardW, qSize, 800) : [];
    for (let guard = 0; guard < 12 && qLines.length > 3; guard++) {
      qSize *= 0.9;
      qLines = wrapLines(ctx, question, cardW, qSize, 800);
    }
    qLines = qLines.slice(0, 3);
    const qLH = qSize * 1.16;
    const qH = qLines.length * qLH;

    // Options layout.
    const rowH = Math.min(84 * u * fs, safe.h * 0.088);
    const rowGap = rowH * 0.24;
    const optsH = options.length > 0 ? options.length * rowH + (options.length - 1) * rowGap : 0;
    const noteSize = Math.max(19 * u * fs, Math.min(28 * u * fs, safe.w * 0.028));
    const noteLines = note ? wrapLines(ctx, note, cardW, noteSize, 600).slice(0, 2) : [];
    const noteLH = noteSize * 1.32;
    const noteH = noteLines.length * noteLH;

    const gapQ = qH > 0 && optsH > 0 ? 36 * u : 0;
    const gapNote = noteH > 0 && (optsH > 0 || qH > 0) ? 26 * u : 0;
    const totalH = qH + gapQ + optsH + gapNote + noteH;
    const top = Math.max(safe.y + 16 * u, cy - totalH / 2);

    // Question lines slide up with a small stagger.
    let y = top;
    for (let i = 0; i < qLines.length; i++) {
      const qp = ease("expo-out", clamp01((local - 0.05 - i * 0.09) / 0.45));
      if (qp > 0.002) {
        drawText(ctx, qLines[i], cx, y + i * qLH + (1 - qp) * 22 * u, {
          size: qSize,
          weight: 800,
          color: primary,
          align: "center",
          baseline: "top",
          alpha: qp,
          maxWidth: cardW,
        });
      }
    }
    y += qH + gapQ;

    const revealAt = Math.max(0.7, Math.min(avail - 0.4, Math.max(1.1, avail * 0.56)));
    const rev = ease("expo-out", clamp01((local - revealAt) / 0.32));
    const checkPop = springProgress(local, revealAt, "memantul", 0.45);
    const ink = tsInk(accent);

    // Option rows.
    if (options.length > 0) {
      const padX = rowH * 0.34;
      const badgeR = rowH * 0.27;
      const badgeCx = x0 + padX + badgeR;
      const textX = badgeCx + badgeR + rowH * 0.28;
      const rightPad = rowH * 0.3;
      const textMaxW = cardW - (textX - x0) - rightPad - rowH * 0.55;
      const letterSize = rowH * 0.3;
      const optSize = Math.max(20 * u * fs, Math.min(rowH * 0.38, 36 * u * fs));
      const radius = rowH * 0.32;

      for (let i = 0; i < options.length; i++) {
        const inP = ease("expo-out", clamp01((local - 0.28 - i * 0.085) / 0.4));
        if (inP <= 0.002) continue;
        const ry = y + i * (rowH + rowGap) + (1 - inP) * 20 * u;
        const isCorrect = i === answerIdx;
        const dim = isCorrect ? 1 : 1 - 0.62 * rev;

        ctx.save();
        ctx.globalAlpha *= inP * dim;

        // Base card.
        fillRR(ctx, x0, ry, cardW, rowH, radius, withAlpha(theme.surfaceSolid, 0.92));
        strokeRR(ctx, x0 + 1, ry + 1, cardW - 2, rowH - 2, radius - 1, theme.border, Math.max(1, 1.5 * u));

        // Correct answer: accent fill wipes in from the left.
        if (isCorrect && rev > 0.002) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x0, ry - 2, cardW * rev + 2, rowH + 4);
          ctx.clip();
          fillRR(ctx, x0, ry, cardW, rowH, radius, accent);
          ctx.restore();
        }

        const onAccent = isCorrect && rev > 0.55;

        // Letter badge.
        fillCircle(ctx, badgeCx, ry + rowH / 2, badgeR, onAccent ? withAlpha(ink, 0.16) : withAlpha(accent, 0.18));
        drawText(ctx, LETTERS[i], badgeCx, ry + rowH / 2 + letterSize * 0.03, {
          size: letterSize,
          weight: 800,
          color: onAccent ? ink : accent,
          align: "center",
          baseline: "middle",
        });

        // Option text.
        drawText(ctx, options[i], textX, ry + rowH / 2 + optSize * 0.03, {
          size: optSize,
          weight: 600,
          color: onAccent ? ink : primary,
          baseline: "middle",
          maxWidth: Math.max(40, textMaxW),
        });

        // Check mark on the correct row.
        if (isCorrect && checkPop > 0.002) {
          const cs = rowH * 0.46 * Math.min(1.15, checkPop);
          const ccx = x0 + cardW - rightPad - rowH * 0.26;
          ctx.save();
          ctx.globalAlpha *= clamp01(checkPop * 2.2);
          fillCircle(ctx, ccx, ry + rowH / 2, rowH * 0.26, onAccent ? ink : accent);
          drawGlyph(ctx, "check", ccx, ry + rowH / 2, cs, onAccent ? accent : ink, Math.max(2, rowH * 0.055));
          ctx.restore();
        }
        ctx.restore();
      }
    }
    y += optsH + gapNote;

    // Note fades in after the answer is revealed.
    if (noteLines.length > 0) {
      const np = ease("expo-out", clamp01((local - revealAt - 0.16) / 0.4));
      if (np > 0.002) {
        for (let i = 0; i < noteLines.length; i++) {
          drawText(ctx, noteLines[i], cx, y + i * noteLH + (1 - np) * 14 * u, {
            size: noteSize,
            weight: 600,
            color: accent,
            align: "center",
            baseline: "top",
            alpha: np * 0.95,
            maxWidth: cardW,
          });
        }
      }
    }
  },
});
