import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, linearGradient, measureWidth, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  clipCard,
  closeScene,
  drawHeart,
  drawRefPhoto,
  drawStrokeGlyph,
  formatCompact,
  inkOn,
  mixHex,
  normalizeHandle,
  openScene,
  photoAt,
  pop,
  reveal,
  socialAvatar,
  timeScale,
} from "../../_shared/social-kit";

interface WordBox {
  text: string;
  x: number;
  y: number;
  w: number;
  index: number;
}

export const tiktokCaption: TemplateDef = defineTemplate({
  id: "tiktok-caption",
  omitFields: ["color"],
  name: "Caption per word TikTok",
  category: "social",
  categoryLabel: "Social",
  description: "Vertical videos with captions that appear word by word and active words are highlighted with accent pills, complete with TikTok action rails.",
  schema: [
    { key: "username", label: "Creator username", type: "text", group: "Content" },
    { key: "caption", label: "Captions", type: "textarea", group: "Content" },
    { key: "hashtags", label: "Hashtags", type: "text", group: "Content", placeholder: "#motion #tutorial" },
    { key: "music", label: "Audio name", type: "text", group: "Content" },
    { key: "likes", label: "Number of likes", type: "number", group: "Content", min: 0, max: 99999999, step: 100 },
    { key: "comments", label: "Number of comments", type: "number", group: "Content", min: 0, max: 999999, step: 10 },
    { key: "highlight", label: "Highlight active words with accent pills", type: "boolean", group: "Style" },
    { key: "showTabs", label: "Show the top tabs", type: "boolean", group: "Style" },
    { key: "showRail", label: "Show the action rail", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#FE2C55",
    username: "@nadia.motion",
    caption: "One small, consistent movement can turn an ordinary frame into a story.",
    hashtags: "#motion #tutorial #transition",
    music: "Original sound · nadia.motion",
    likes: 128000,
    comments: 1284,
    highlight: true,
    showTabs: true,
    showRail: true,
    duration: 5.5,
    enter: "fade",
    enterDur: 0.4,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.5625, { panel: false, maxW: 0.92, maxH: 0.94, radius: 48 });
    const { ctx, W, H, fs: S, t, avail, accent } = sc;
    const ts = timeScale(avail, 3.8);
    const at = (sec: number) => sec * ts;

    const username = normalizeHandle(str(c.params, "username", "nadia.motion"));
    const captionText = str(c.params, "caption", "");
    const hashtags = str(c.params, "hashtags", "");
    const music = str(c.params, "music", "Original sound");
    const likes = num(c.params, "likes", 128000);
    const comments = num(c.params, "comments", 1284);
    const highlight = bool(c.params, "highlight", true);
    const showTabs = bool(c.params, "showTabs", true);
    const showRail = bool(c.params, "showRail", true);

    // Video background.
    clipCard(sc, 48);
    const kb = 1.04 + 0.06 * ease("ease-out", t / Math.max(0.4, avail));
    drawRefPhoto(ctx, photoAt(sc, 2), 0, 0, W, H, { zoomBoost: kb });
    ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 320, [
      [0, "rgba(4,6,12,0.62)"],
      [1, "rgba(4,6,12,0)"],
    ]);
    ctx.fillRect(0, 0, W, 320);
    ctx.fillStyle = linearGradient(ctx, 0, H - 1080, 0, H, [
      [0, "rgba(4,6,12,0)"],
      [0.5, "rgba(4,6,12,0.5)"],
      [1, "rgba(4,6,12,0.94)"],
    ]);
    ctx.fillRect(0, H - 1080, W, 1080);
    // Centered soft vignette behind the caption so it stays legible over bright footage.
    const mid = ctx.createRadialGradient(W / 2, 1010, 60, W / 2, 1010, 520);
    mid.addColorStop(0, "rgba(4,6,12,0.42)");
    mid.addColorStop(1, "rgba(4,6,12,0)");
    ctx.fillStyle = mid;
    ctx.fillRect(0, 600, W, 820);

    // Top tabs.
    if (showTabs) {
      const tabsIn = reveal(t, at(0.04), 0.4);
      ctx.save();
      ctx.globalAlpha *= tabsIn;
      drawText(ctx, "Following", 250, 82, { size: 30 * S, weight: 550, color: "rgba(255,255,255,0.62)", align: "center", baseline: "middle", maxWidth: 260 });
      drawText(ctx, "For you", 616, 82, { size: 32 * S, weight: 750, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 320 });
      fillRR(ctx, 616 - 62, 112, 124, 6, 3, accent);
      drawStrokeGlyph(ctx, "search", 926, 80, 42, "#ffffff", 4.2);
      ctx.restore();
    }

    // Right rail (compact).
    const railX = 896;
    if (showRail) {
      const railIn = reveal(t, at(0.16), 0.42);
      ctx.save();
      ctx.globalAlpha *= railIn;
      const avP = pop(sc, at(0.14), 0.9, "memantul");
      if (avP > 0.002) {
        ctx.save();
        ctx.globalAlpha *= clamp01(avP * 2.2);
        ctx.translate(railX, 944);
        const s = 0.7 + 0.3 * Math.min(1.08, avP);
        ctx.scale(s, s);
        ctx.translate(-railX, -944);
        socialAvatar(ctx, railX, 944, 46, { img: avatarImg(sc), name: username, accent, ring: "#ffffff", ringWidth: 4 });
        ctx.restore();
      }
      drawHeart(ctx, railX, 1130, 82 * S, { filled: true, color: accent });
      drawText(ctx, formatCompact(likes), railX, 1204, { size: 29 * S, weight: 650, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 240 });
      drawGlyph(ctx, "comment", railX, 1300, 70 * S, "#ffffff", 5.5);
      drawText(ctx, formatCompact(comments), railX, 1364, { size: 29 * S, weight: 650, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 240 });
      drawGlyph(ctx, "share", railX, 1456, 68 * S, "#ffffff", 5.5);
      drawText(ctx, "Share", railX, 1520, { size: 22 * S, weight: 600, color: "rgba(255,255,255,0.86)", align: "center", baseline: "middle", maxWidth: 240 });
      ctx.restore();
    }

    // Caption word layout.
    const words = captionText.trim().split(/\s+/).filter(Boolean);
    const size = 58 * S;
    const weight = 800;
    const lh = size * 1.36;
    const spaceW = size * 0.27;
    // Sisakan ruang untuk rel aksi di kanan agar caption tidak menabrak ikon.
    const maxW = 700;
    const captionCenter = 450;
    const maxLines = 5;
    const boxes: WordBox[] = [];
    const lineWidths: number[] = [];
    const lineOf: number[] = [];
    let idx = 0;
    let li = 0;
    let curW = 0;
    let curLine: { text: string; w: number; wordIndex: number }[] = [];
    const flush = () => {
      if (curLine.length === 0) return;
      const total = curW;
      lineWidths.push(total);
      let x = captionCenter - total / 2;
      for (const wbox of curLine) {
        boxes.push({ text: wbox.text, x, y: 0, w: wbox.w, index: wbox.wordIndex });
        lineOf.push(li);
        x += wbox.w + spaceW;
      }
      li++;
      curLine = [];
      curW = 0;
    };
    for (let i = 0; i < words.length && li < maxLines; i++) {
      const w = words[i];
      const ww = measureWidth(ctx, w, size, weight);
      const add = curLine.length === 0 ? ww : spaceW + ww;
      if (curLine.length > 0 && curW + add > maxW) flush();
      if (li >= maxLines) break;
      curLine.push({ text: w, w: ww, wordIndex: idx });
      curW += curLine.length === 1 ? ww : spaceW + ww;
      idx++;
    }
    flush();
    const totalWords = idx;
    const totalH = lineWidths.length * lh;
    const centerY = 990;
    const blockTop = centerY - totalH / 2;

    const start = at(0.3);
    const per = Math.min(0.17, Math.max(0.045, (avail * 0.58) / Math.max(1, totalWords)));
    const currentWord = t < start ? -1 : Math.min(totalWords - 1, Math.floor((t - start) / per));
    const highlightEnd = start + totalWords * per + 0.5 * ts;
    const activeIdx = highlight ? (t >= start && t <= highlightEnd ? currentWord : -1) : -1;

    for (let b = 0; b < boxes.length; b++) {
      const box = boxes[b];
      const appearAt = start + box.index * per;
      const raw = clamp01((t - appearAt) / 0.17);
      if (raw <= 0.001) continue;
      const p = ease("expo-out", raw);
      const yc = blockTop + (lineOf[b] + 0.5) * lh;
      const isActive = box.index === activeIdx;
      const popScale = isActive ? 1 + 0.07 * Math.sin(clamp01((t - appearAt) / 0.26) * Math.PI) + 0.02 : 1;
      const s = (0.82 + 0.18 * p) * popScale;

      ctx.save();
      ctx.globalAlpha *= clamp01(p * 1.25);
      ctx.translate(box.x + box.w / 2, yc + (1 - p) * 30);
      ctx.scale(s, s);

      if (isActive) {
        const pillW = box.w + 34;
        const pillH = size * 1.12;
        ctx.save();
        ctx.shadowColor = withAlpha(accent, 0.45);
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 6;
        fillRR(ctx, -pillW / 2, -pillH / 2, pillW, pillH, 20, accent);
        ctx.restore();
        drawText(ctx, box.text, 0, 2, {
          size,
          weight,
          color: inkOn(accent),
          align: "center",
          baseline: "middle",
          maxWidth: box.w + 24,
        });
      } else {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.55)";
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 5;
        drawText(ctx, box.text, 0, 2, {
          size,
          weight,
          color: "#ffffff",
          align: "center",
          baseline: "middle",
          maxWidth: box.w + 20,
        });
        ctx.restore();
      }
      ctx.restore();
    }

    // Bottom-left creator info.
    const capIn = reveal(t, at(0.38), 0.45);
    ctx.save();
    ctx.globalAlpha *= capIn;
    ctx.translate(0, (1 - capIn) * 20);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    drawText(ctx, username, 56, H - 300, { size: 36 * S, weight: 750, color: "#ffffff", baseline: "middle", maxWidth: 640 });
    if (hashtags.trim()) {
      drawText(ctx, hashtags, 56, H - 250, { size: 26 * S, weight: 600, color: mixHex(accent, "#ffffff", 0.42), baseline: "middle", maxWidth: 660 });
    }
    ctx.restore();

    // Music ticker.
    const my = H - 142;
    fillCircle(ctx, 84, my, 28, "rgba(255,255,255,0.18)");
    drawGlyph(ctx, "mic", 84, my, 28, "#ffffff", 3.2);
    const label = `${music}  ·  ${music}`;
    const lw = measureWidth(ctx, label, 25 * S, 550);
    ctx.save();
    ctx.beginPath();
    ctx.rect(128, my - 30, 680, 60);
    ctx.clip();
    const shift = (t * 46) % Math.max(1, lw);
    drawText(ctx, label, 128 - shift, my + 1, { size: 25 * S, weight: 550, color: "rgba(255,255,255,0.9)", baseline: "middle" });
    drawText(ctx, label, 128 - shift + lw, my + 1, { size: 25 * S, weight: 550, color: "rgba(255,255,255,0.9)", baseline: "middle" });
    ctx.restore();
    ctx.restore();
    ctx.restore();
    closeScene(sc);
  },
});
