import { clamp } from "../../../engine/easing";
import { withAlpha } from "../../../engine/draw";
import { PLATFORM_OPTIONS, type PlatformId } from "../../../engine/icons";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { readMessages, renderChatScene } from "../../_shared/chat";

export const dmSosmed: TemplateDef = defineTemplate({
  id: "dm-sosmed",
  omitFields: ["color"],
  name: "DM social media",
  category: "chat",
  categoryLabel: "Chat",
  description: "Social media style direct messages with slides and fades, avatars, and viewed status.",
  schema: [
    {
      key: "platform",
      label: "Platforms",
      type: "select",
      group: "Content",
      options: PLATFORM_OPTIONS,
    },
    { key: "showPlatform", label: "Show platform logo", type: "boolean", group: "Content" },
    { key: "contactName", label: "Account name", type: "text", group: "Content" },
    { key: "subtitle", label: "Status", type: "text", group: "Content" },
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    {
      key: "messages",
      label: "Message list",
      type: "list",
      group: "Content",
      itemLabelKey: "text",
      defaultItem: { from: "them", text: "Hello!", reaction: "", photo: false, time: "" },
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
        { key: "text", label: "Text", type: "textarea" },
        { key: "photo", label: "Include example photos", type: "boolean" },
        { key: "reaction", label: "Reaction (emoji)", type: "text" },
      ],
    },
    { key: "speed", label: "Message speed", type: "slider", group: "Motion", min: 0.5, max: 2, step: 0.05 },
    { key: "showTyping", label: "Typing indicators", type: "boolean", group: "Motion" },
    { key: "showSeen", label: "Show viewed status", type: "boolean", group: "Content" },
    { key: "glow", label: "Accent glow behind chat", type: "boolean", group: "Style" },
    { key: "tilt", label: "Card tilt (degrees)", type: "slider", group: "Style", min: -5, max: 5, step: 0.1 },
  ],
  defaults: {
    platform: "instagram",
    showPlatform: true,
    contactName: "alex.works",
    subtitle: "Active now",
    avatar: "",
    messages: [
      { from: "them", text: "Hi! I saw your content in explore 👀", reaction: "", photo: false, time: "" },
      { from: "me", text: "Wow, thanks! Very happy 🙏", reaction: "", photo: false, time: "" },
      { from: "them", text: "Can we collaborate to create next week's content?", reaction: "", photo: false, time: "" },
      { from: "me", text: "That's really fine. I'll send you the details later.", reaction: "", photo: false, time: "" },
    ],
    speed: 1,
    showTyping: true,
    showSeen: true,
    glow: true,
    tilt: -1.5,
    duration: 6,
    enter: "pop",
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, theme } = c;
    const glow = bool(c.params, "glow", true);
    const tilt = clamp(num(c.params, "tilt", -1.5), -5, 5);
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    if (glow) {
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
      variant: "dm",
      header: {
        name: str(c.params, "contactName", "User"),
        subtitle: str(c.params, "subtitle", "Active now"),
        avatar: str(c.params, "avatar", ""),
        platform: str(c.params, "platform", "instagram") as PlatformId,
        showPlatform: c.params.showPlatform !== false,
      },
      messages: readMessages(c),
      showTyping: c.params.showTyping !== false,
      showChecks: false,
      showSeen: c.params.showSeen !== false,
      reactionStyle: true,
      inputPlaceholder: "Send message…",
      speed: num(c.params, "speed", 1),
    });
    ctx.restore();
  },
});
