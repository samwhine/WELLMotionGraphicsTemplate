import { clamp } from "../../../engine/easing";
import { withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { readMessages, renderChatScene } from "../../_shared/chat";

export const whatsappStyle: TemplateDef = defineTemplate({
  id: "whatsapp-style",
  omitFields: ["color"],
  name: "WhatsApp-style",
  category: "chat",
  categoryLabel: "Chat",
  description: "WhatsApp style chat with wallpaper, clock, changing ticks, typing, and auto scroll.",
  schema: [
    { key: "contactName", label: "Contact name", type: "text", group: "Content" },
    { key: "subtitle", label: "Status", type: "text", group: "Content", placeholder: "online" },
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    {
      key: "messages",
      label: "Message list",
      type: "list",
      group: "Content",
      itemLabelKey: "text",
      defaultItem: { from: "them", text: "New message", reaction: "", photo: false, time: "09:41" },
      minItems: 1,
      maxItems: 10,
      itemFields: [
        {
          key: "from",
          label: "Sender",
          type: "select",
          options: [
            { value: "them", label: "Interlocutor" },
            { value: "me", label: "I am" },
          ],
        },
        { key: "text", label: "Text", type: "textarea", placeholder: "Write a message…" },
        { key: "time", label: "Hours", type: "text", placeholder: "09:41" },
        { key: "photo", label: "Include example photos", type: "boolean" },
        { key: "reaction", label: "Reaction (emoji)", type: "text" },
      ],
    },
    { key: "speed", label: "Message speed", type: "slider", group: "Motion", min: 0.5, max: 2, step: 0.05 },
    { key: "showTyping", label: "Typing indicators", type: "boolean", group: "Motion" },
    { key: "showChecks", label: "The tick turns blue", type: "boolean", group: "Content" },
    { key: "showReactions", label: "Show reaction", type: "boolean", group: "Content" },
    { key: "glow", label: "Accent glow behind chat", type: "boolean", group: "Style" },
    { key: "tilt", label: "Card tilt (degrees)", type: "slider", group: "Style", min: -5, max: 5, step: 0.1 },
  ],
  defaults: {
    contactName: "Rina",
    subtitle: "online",
    avatar: "",
    messages: [
      { from: "them", text: "Have you opened the link yet?", reaction: "", photo: false, time: "09:38" },
      { from: "me", text: "OK, I just need to tidy it up a bit", reaction: "", photo: false, time: "09:39" },
      { from: "them", text: "Ready, let me know when it's ready 🙌", reaction: "", photo: false, time: "09:41" },
      { from: "me", text: "OK, I'll send the files later", reaction: "", photo: false, time: "09:41" },
    ],
    speed: 1,
    showTyping: true,
    showChecks: true,
    showReactions: true,
    glow: true,
    tilt: 1.5,
    duration: 6,
    spring: "lembut",
    enter: "slide-up",
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, theme } = c;
    const tilt = clamp(num(c.params, "tilt", 1.5), -5, 5);
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    if (bool(c.params, "glow", true)) {
      const cardW = Math.min(safe.w * 0.94, Math.max(safe.h * 0.46, safe.w * 0.36));
      const cardH = Math.min(safe.h * 0.9, safe.w * 1.8);
      const g = ctx.createRadialGradient(cx, cy, Math.min(cardW, cardH) * 0.42, cx, cy, Math.hypot(cardW, cardH) * 0.72);
      g.addColorStop(0, withAlpha(theme.accent, theme.mode === "light" ? 0.34 : 0.4));
      g.addColorStop(1, withAlpha(theme.accent, 0));
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(safe.x, safe.y, safe.w, safe.h);
      ctx.restore();
    }

    ctx.save();
    if (tilt !== 0) {
      const fit = 1 - Math.min(0.08, Math.abs(tilt) * 0.014);
      ctx.translate(cx, cy);
      ctx.rotate((tilt * Math.PI) / 180);
      ctx.scale(fit, fit);
      ctx.translate(-cx, -cy);
    }
    renderChatScene({
      c,
      variant: "whatsapp",
      header: {
        name: String(c.params.contactName ?? "Kontak"),
        subtitle: String(c.params.subtitle ?? "online"),
        avatar: String(c.params.avatar ?? ""),
      },
      messages: readMessages(c),
      showTyping: c.params.showTyping !== false,
      showChecks: c.params.showChecks !== false,
      showSeen: false,
      reactionStyle: c.params.showReactions !== false,
      inputPlaceholder: "Type a message",
      speed: num(c.params, "speed", 1),
    });
    ctx.restore();
  },
});
