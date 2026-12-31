import { clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, recordList, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { closeScene, openScene, reveal, timeScale } from "../../_shared/social-kit";

export const endCredits: TemplateDef = defineTemplate({
  id: "end-credits",
  name: "End credits",
  category: "title",
  categoryLabel: "Title",
  description: "The closing credits scroll neatly inside the card, title above, and acknowledgments below.",
  schema: [
    { key: "title", label: "Title", type: "text", group: "Content" },
    {
      key: "credits",
      label: "List of credits",
      type: "list",
      group: "Content",
      minItems: 1,
      maxItems: 10,
      itemLabelKey: "name",
      itemFields: [
        { key: "role", label: "Role", type: "text", placeholder: "Director" },
        { key: "name", label: "Name", type: "text", placeholder: "Person's name" },
      ],
      defaultItem: { role: "Peran", name: "Name" },
    },
    { key: "footer", label: "Closing text", type: "text", group: "Content" },
    { key: "showNumbers", label: "Number the credits (01, 02, ...)", type: "boolean", group: "Content" },
    { key: "scrollSpeed", label: "Scroll speed", type: "slider", group: "Motion", min: 0.5, max: 1.8, step: 0.05 },
  ],
  defaults: {
    title: "Kredit",
    credits: [
      { role: "Sutradara", name: "Raka Mahendra" },
      { role: "Design & Animation", name: "Kayla Putri" },
      { role: "Scriptwriter", name: "Dimas Anggara" },
      { role: "Music", name: "Studio Tone" },
      { role: "Produksi", name: "Studio Eleven" },
    ],
    footer: "Thanks for watching",
    showNumbers: false,
    scrollSpeed: 1,
    duration: 8,
    enter: "fade",
    exit: "fade",
    enterDur: 0.45,
    exitDur: 0.45,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.62, { panel: true, maxW: 0.9, maxH: 0.94, radius: 48 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 4.6);
    const at = (s: number) => s * ts;
    const title = str(c.params, "title", "Kredit").trim();
    const footer = str(c.params, "footer", "").trim();
    const showNumbers = bool(c.params, "showNumbers", false);
    const scrollSpeed = Math.min(1.8, Math.max(0.5, num(c.params, "scrollSpeed", 1)));
    const rows = recordList(c.params, "credits")
      .map((r) => ({ role: str(r, "role", "").trim(), name: str(r, "name", "").trim() }))
      .filter((r) => r.role || r.name);

    const pad = 74;
    const roleSize = 21 * S;
    const nameSize = 34 * S;
    const rowGap = 26 * S;
    const rowH = roleSize * 1.5 + nameSize * 1.28 + rowGap;

    // Header.
    const titleIn = reveal(t, at(0.06), 0.45);
    const headerH = title ? 108 * S : 40 * S;
    if (title) {
      drawText(ctx, title.toUpperCase(), W / 2, 62 + (1 - titleIn) * 14, {
        size: 36 * S,
        weight: 650,
        color: primary,
        align: "center",
        baseline: "top",
        maxWidth: W - pad * 2,
        alpha: titleIn,
        tracking: 6 * S,
      });
      const barP = ease("expo-out", clamp01((t - at(0.22)) / 0.5));
      if (barP > 0.001) fillRR(ctx, W / 2 - 32 * S * barP, 62 + 58 * S, 64 * S * barP, 4 * S, 2 * S, accent);
    }

    // Scrolling credits region.
    const clipTop = 62 + headerH + 26 * S;
    const footerH = footer ? 84 * S : 28 * S;
    const clipBottom = H - 44 - footerH;
    const clipH = Math.max(120 * S, clipBottom - clipTop);
    const contentH = rows.length * rowH;
    // Empty space above first row so it enters from below the clip edge.
    const travel = contentH + clipH * 0.55;
    const scrollP = ease("ease-in-out", clamp01(((t - at(0.28)) * scrollSpeed) / Math.max(0.5, (avail - at(0.28)) * 0.86)));
    const offset = clipH * 0.55 - scrollP * travel;

    if (rows.length > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(pad * 0.7, clipTop, W - pad * 1.4, clipH);
      ctx.clip();
      // Soft edge fade overlays using destination-out gradient.
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const rowTop = clipTop + offset + i * rowH;
        const yRole = rowTop + roleSize * 0.2;
        const roleText = showNumbers ? `${String(i + 1).padStart(2, "0")}  ·  ${r.role.toUpperCase()}` : r.role.toUpperCase();
        drawText(ctx, roleText, W / 2, yRole, {
          size: roleSize,
          weight: 600,
          color: accent,
          align: "center",
          baseline: "top",
          maxWidth: W - pad * 1.8,
          tracking: 2.6 * S,
        });
        drawText(ctx, r.name, W / 2, yRole + roleSize * 1.55, {
          size: nameSize,
          weight: 650,
          color: primary,
          align: "center",
          baseline: "top",
          maxWidth: W - pad * 1.6,
        });
      }
      ctx.restore();
    }

    // Fade masks at the clip edges (match panel colour closely enough on all themes).
    const maskColor = theme.isGlass ? "rgba(18,20,28,0)" : null;
    if (maskColor === null) {
      ctx.save();
      const topG = ctx.createLinearGradient(0, clipTop, 0, clipTop + 34 * S);
      topG.addColorStop(0, withAlpha(theme.surfaceSolid, 0.92));
      topG.addColorStop(1, withAlpha(theme.surfaceSolid, 0));
      ctx.fillStyle = topG;
      ctx.fillRect(pad * 0.6, clipTop - 1, W - pad * 1.2, 36 * S);
      const botG = ctx.createLinearGradient(0, clipBottom - 34 * S, 0, clipBottom);
      botG.addColorStop(0, withAlpha(theme.surfaceSolid, 0));
      botG.addColorStop(1, withAlpha(theme.surfaceSolid, 0.92));
      ctx.fillStyle = botG;
      ctx.fillRect(pad * 0.6, clipBottom - 35 * S, W - pad * 1.2, 36 * S);
      ctx.restore();
    }

    // Footer pinned at the bottom.
    if (footer) {
      const fp = reveal(t, at(0.55), 0.5);
      if (fp > 0.002) {
        drawText(ctx, footer, W / 2, H - 54 - 22 * S + (1 - fp) * 12, {
          size: 23 * S,
          weight: 550,
          color: muted,
          align: "center",
          baseline: "middle",
          maxWidth: W - pad * 1.8,
          alpha: fp,
        });
      }
    }
    closeScene(sc);
  },
});
