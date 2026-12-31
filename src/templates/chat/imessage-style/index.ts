import { withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { readMessages, renderChatScene } from "../../_shared/chat";

export const imessageStyle: TemplateDef = defineTemplate({
  id: "imessage-style",
  omitFields: ["color"],
  name: "iMessage-style",
  category: "chat",
  categoryLabel: "Chat",
  description: "iMessage style conversations with bubble pop, typing dots, reactions, and auto scroll.",
  schema: [
    { key: "contactName", label: "Contact name", type: "text", group: "Content", placeholder: "Name" },
    { key: "subtitle", label: "Header subtitle", type: "text", group: "Content", placeholder: "iMessage" },
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    {
      key: "messages",
      label: "Message list",
      type: "list",
      group: "Content",
      itemLabelKey: "text",
      defaultItem: { from: "them", text: "New message", reaction: "", photo: false, time: "" },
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
        { key: "photo", label: "Include example photos", type: "boolean" },
        { key: "reaction", label: "Reaction (emoji)", type: "text", placeholder: "❤️" },
      ],
    },
    { key: "speed", label: "Message speed", type: "slider", group: "Motion", min: 0.5, max: 2, step: 0.05 },
    { key: "showTyping", label: "Typing indicators", type: "boolean", group: "Motion" },
    { key: "showReactions", label: "Show reaction", type: "boolean", group: "Content" },
    { key: "showSeen", label: "Sent status", type: "boolean", group: "Content" },
    { key: "glow", label: "Accent glow behind chat", type: "boolean", group: "Style" },
    { key: "vignette", label: "Corner vignette", type: "boolean", group: "Style" },
  ],
  defaults: {
    contactName: "Sinta",
    subtitle: "iMessage",
    avatar: "",
    messages: [
      { from: "them", text: "So when will you create the content?", reaction: "", photo: false, time: "" },
      { from: "me", text: "Today. I'm on the road now 😄", reaction: "", photo: false, time: "" },
      { from: "them", text: "Can you see the preview?", reaction: "❤️", photo: false, time: "" },
      { from: "me", text: "Here, the result is like this", reaction: "", photo: true, time: "" },
      { from: "me", text: "Just replace the text with the photo.", reaction: "", photo: false, time: "" },
    ],
    speed: 1,
    showTyping: true,
    showReactions: true,
    showSeen: true,
    glow: true,
    vignette: true,
    duration: 6.5,
    spring: "memantul",
    enter: "pop",
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, theme, width: W, height: H } = c;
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

    renderChatScene({
      c,
      variant: "imessage",
      header: {
        name: String(c.params.contactName ?? "Kontak"),
        subtitle: String(c.params.subtitle ?? "iMessage"),
        avatar: String(c.params.avatar ?? ""),
      },
      messages: readMessages(c),
      showTyping: c.params.showTyping !== false,
      showChecks: false,
      showSeen: c.params.showSeen !== false,
      reactionStyle: c.params.showReactions !== false,
      inputPlaceholder: "iMessage",
      speed: num(c.params, "speed", 1),
    });

    if (bool(c.params, "vignette", true)) {
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.hypot(W, H) * 0.62);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, theme.dark ? "rgba(0,0,0,0.45)" : "rgba(18,22,36,0.18)");
      ctx.save();
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  },
});
