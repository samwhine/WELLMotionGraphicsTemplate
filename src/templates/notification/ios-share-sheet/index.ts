import { clamp01 } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, linearGradient, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, initialsOf, openScene, timeScale } from "../../_shared/social-kit";

export const iosShareSheet: TemplateDef = defineTemplate({
  id: "ios-share-sheet",
  omitFields: ["color"],
  name: "iOS share sheets",
  category: "notification",
  categoryLabel: "Notification",
  description: "An iOS-style share sheet that slides up from the bottom: content preview, AirDrop row, row of app icons, and action list.",
  schema: [
    { key: "title", label: "Content title", type: "text", group: "Content" },
    { key: "link", label: "Link", type: "text", group: "Content" },
    { key: "people", label: "Contact name (separate commas)", type: "text", group: "Content" },
    { key: "screen", label: "Phone screen", type: "select", group: "Style", options: [{ value: "full", label: "Full screen (wallpaper)" }, { value: "bare", label: "Share sheet only (no phone)" }] },
    { key: "sheetRadius", label: "Sheet corner radius", type: "slider", group: "Style", min: 24, max: 80, step: 1 },
    { key: "showAirDrop", label: "AirDrop row", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    screen: "full",
    title: "2026 Motion Portfolio",
    link: "your.studio/portfolio",
    people: "Sinta, Raka, Bima, Nadia",
    duration: 4.6,
    enter: "fade",
    enterDur: 0.35,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
    sheetRadius: 64,
    showAirDrop: true,
  },
  getDuration: simpleDuration,
  render(c) {
    const bare = str(c.params, "screen", "full") === "bare";
    const sc = openScene(c, 0.4615, bare ? { panel: false } : {});
    const { ctx, W, H, fs: S, t, avail, spring, theme } = sc;
    const pal = iosPalette(theme);
    const ts = timeScale(avail, 4.0);
    const at = (sec: number) => sec * ts;
    const title = str(c.params, "title", "2026 Motion Portfolio").trim();
    const link = str(c.params, "link", "your.studio/portfolio").trim();
    const people = str(c.params, "people", "Sinta, Raka, Bima, Nadia")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    const sheetRadius = Math.max(16, Math.min(80, num(c.params, "sheetRadius", 64)));
    const showAirDrop = bool(c.params, "showAirDrop", true);

    if (!bare) {
      clipCard(sc, 44);
      ctx.save();
      roundRectPath(ctx, 0, 0, W, H, 44);
      ctx.clip();

      // Blurred wallpaper.
      const g = linearGradient(ctx, 0, 0, W, H, [
        [0, "#16345f"],
        [0.5, "#3d3b8f"],
        [1, "#8f3d78"],
      ]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(0, 0, W, H);

    }

    const sheetH = 1240;
    const slide = clamp01(springProgress(t, at(0.05), spring, 0.62));
    const sheetY = (bare ? (H - sheetH) / 2 : H - sheetH) + (1 - slide) * (sheetH + 80);
    const sheetFill = theme.dark || theme.isGlass ? "rgba(30,30,34,0.97)" : "rgba(242,242,247,0.98)";
    const ink = theme.dark || theme.isGlass ? "#ffffff" : "#000000";
    const muted = theme.dark || theme.isGlass ? "rgba(235,235,245,0.6)" : "rgba(60,60,67,0.62)";
    const hair = theme.dark || theme.isGlass ? "rgba(255,255,255,0.12)" : "rgba(60,60,67,0.16)";

    fillRR(ctx, 0, sheetY, W, sheetH + 80, sheetRadius, sheetFill);
    // Grabber.
    fillRR(ctx, W / 2 - 60, sheetY + 26, 120, 14, 7, withAlpha(muted, 0.6));

    // Content preview row.
    const rowY = sheetY + 78;
    const thumb = linearGradient(ctx, 56, rowY, 56 + 104, rowY + 104, [
      [0, pal.blue],
      [0.55, pal.indigo],
      [1, pal.pink],
    ]);
    fillRR(ctx, 56, rowY, 104, 104, 24, thumb);
    drawGlyph(ctx, "play", 108, rowY + 52, 42, "#ffffff", 2);
    drawText(ctx, title, 186, rowY + 36, { size: 32 * S, weight: 600, color: ink, baseline: "middle", maxWidth: 620 });
    drawText(ctx, link, 186, rowY + 80, { size: 25 * S, weight: 450, color: muted, baseline: "middle", maxWidth: 620 });
    // Close (X) button.
    const xc = W - 76;
    const yc = rowY + 52;
    fillCircle(ctx, xc, yc, 34, withAlpha(muted, 0.28));
    ctx.save();
    ctx.strokeStyle = muted;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(xc - 12, yc - 12);
    ctx.lineTo(xc + 12, yc + 12);
    ctx.moveTo(xc + 12, yc - 12);
    ctx.lineTo(xc - 12, yc + 12);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = hair;
    ctx.fillRect(40, rowY + 140, W - 80, 1.5);

    // AirDrop row.
    if (showAirDrop) {
      const ad = clamp01(springProgress(t, at(0.3), spring, 0.5));
      ctx.save();
      ctx.globalAlpha *= ad;
      const adY = rowY + 250;
      const adX = 108;
      // AirDrop-radar icon.
      fillCircle(ctx, adX, adY, 62, withAlpha(pal.blue, 0.18));
      ctx.save();
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      for (const r of [16, 28, 40]) {
        ctx.beginPath();
        ctx.arc(adX, adY, r, -Math.PI * 0.78, -Math.PI * 0.22);
        ctx.stroke();
      }
      ctx.restore();
      fillCircle(ctx, adX, adY + 8, 8, pal.blue);
      drawText(ctx, "AirDrop", adX, adY + 88, { size: 24 * S, weight: 500, color: muted, align: "center", baseline: "middle", maxWidth: 180 });
      people.forEach((name, i) => {
        const cx = adX + 172 * (i + 1);
        fillCircle(ctx, cx, adY, 62, withAlpha(pal.blue, 0.9));
        drawText(ctx, initialsOf(name), cx, adY + 2, { size: 38 * S, weight: 600, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 100 });
        drawText(ctx, name, cx, adY + 88, { size: 24 * S, weight: 500, color: muted, align: "center", baseline: "middle", maxWidth: 160 });
      });
      ctx.restore();
    }

    // App icon row.
    const apps: { label: string; glyph: "comment" | "send" | "bookmark" | "check" | "phone" | "more"; color: string }[] = [
      { label: "Messages", glyph: "comment", color: pal.green },
      { label: "Mail", glyph: "send", color: pal.blue },
      { label: "Note", glyph: "bookmark", color: pal.yellow },
      { label: "Reminder", glyph: "check", color: "#ffffff" },
      { label: "WhatsApp", glyph: "phone", color: "#25d366" },
      { label: "Others", glyph: "more", color: pal.gray },
    ];
    const appY = rowY + 520;
    const startX = 98;
    const stepX = 161;
    apps.forEach((a, i) => {
      const p = clamp01(springProgress(t, at(0.36 + i * 0.04), spring, 0.45));
      if (p <= 0.002) return;
      const cx = startX + i * stepX;
      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate(cx, appY);
      const s = 0.8 + 0.2 * Math.min(1.04, p);
      ctx.scale(s, s);
      ctx.translate(-cx, -appY);
      fillRR(ctx, cx - 56, appY - 56, 112, 112, 28, a.color);
      drawGlyph(ctx, a.glyph, cx, appY, 54, a.color === pal.yellow || a.color === "#ffffff" ? "#1c1c1e" : "#ffffff", 4);
      drawText(ctx, a.label, cx, appY + 86, { size: 23 * S, weight: 500, color: muted, align: "center", baseline: "middle", maxWidth: 150 });
      ctx.restore();
    });

    // Action list.
    const actions: { label: string; glyph: "bookmark" | "heart" | "star" | "check" }[] = [
      { label: "Copy Link", glyph: "bookmark" },
      { label: "Add to Favorites", glyph: "heart" },
      { label: "Mark Important", glyph: "star" },
      { label: "Save to Files", glyph: "check" },
    ];
    const listY = rowY + 690;
    ctx.fillStyle = hair;
    ctx.fillRect(40, listY, W - 80, 1.5);
    actions.forEach((a, i) => {
      const y = listY + 42 + i * 112;
      const p = clamp01(springProgress(t, at(0.5 + i * 0.05), spring, 0.45));
      ctx.save();
      ctx.globalAlpha *= p;
      drawGlyph(ctx, a.glyph, 86, y + 34, 40, ink, 4);
      drawText(ctx, a.label, 160, y + 36, { size: 32 * S, weight: 450, color: ink, baseline: "middle", maxWidth: 620 });
      ctx.strokeStyle = withAlpha(muted, 0.6);
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(W - 70, y + 24);
      ctx.lineTo(W - 56, y + 36);
      ctx.lineTo(W - 70, y + 48);
      ctx.stroke();
      ctx.restore();
      if (i < actions.length - 1) {
        ctx.fillStyle = hair;
        ctx.fillRect(160, y + 80, W - 200, 1.5);
      }
    });

    if (!bare) fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, withAlpha(ink, 0.75));
    closeScene(sc);
  },
});
