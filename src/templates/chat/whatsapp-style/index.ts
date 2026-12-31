import { defineTemplate, num, simpleDuration } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { readMessages, renderChatScene } from "../../_shared/chat";

export const whatsappStyle: TemplateDef = defineTemplate({
  id: "whatsapp-style",
  omitFields: ["color"],
  name: "WhatsApp-style",
  category: "chat",
  categoryLabel: "Chat",
  description: "Chat bergaya WhatsApp dengan wallpaper, jam, centang berubah, typing, dan auto scroll.",
  schema: [
    { key: "contactName", label: "Nama kontak", type: "text", group: "Konten" },
    { key: "subtitle", label: "Status", type: "text", group: "Konten", placeholder: "online" },
    { key: "avatar", label: "Foto avatar (opsional)", type: "image", group: "Konten" },
    {
      key: "messages",
      label: "Daftar pesan",
      type: "list",
      group: "Konten",
      itemLabelKey: "text",
      defaultItem: { from: "them", text: "Pesan baru", reaction: "", photo: false, time: "09:41" },
      minItems: 1,
      maxItems: 10,
      itemFields: [
        {
          key: "from",
          label: "Pengirim",
          type: "select",
          options: [
            { value: "them", label: "Lawan bicara" },
            { value: "me", label: "Saya" },
          ],
        },
        { key: "text", label: "Teks", type: "textarea", placeholder: "Tulis pesan…" },
        { key: "time", label: "Jam", type: "text", placeholder: "09:41" },
        { key: "photo", label: "Sertakan foto contoh", type: "boolean" },
        { key: "reaction", label: "Reaksi (emoji)", type: "text" },
      ],
    },
    { key: "speed", label: "Kecepatan pesan", type: "slider", group: "Gerak", min: 0.5, max: 2, step: 0.05 },
    { key: "showTyping", label: "Typing indicator", type: "boolean", group: "Gerak" },
    { key: "showChecks", label: "Centang berubah jadi biru", type: "boolean", group: "Konten" },
    { key: "showReactions", label: "Tampilkan reaksi", type: "boolean", group: "Konten" },
  ],
  defaults: {
    contactName: "Rina",
    subtitle: "online",
    avatar: "",
    messages: [
      { from: "them", text: "Kamu udah buka link-nya belum?", reaction: "", photo: false, time: "09:38" },
      { from: "me", text: "Udah, tinggal aku rapihin dikit", reaction: "", photo: false, time: "09:39" },
      { from: "them", text: "Siap, kabarin kalau udah ya 🙌", reaction: "", photo: false, time: "09:41" },
      { from: "me", text: "Oke, nanti aku kirim file-nya", reaction: "", photo: false, time: "09:41" },
    ],
    speed: 1,
    showTyping: true,
    showChecks: true,
    showReactions: true,
    duration: 6,
    spring: "lembut",
    enter: "slide-up",
  },
  getDuration: simpleDuration,
  render(c) {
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
      inputPlaceholder: "Ketik pesan",
      speed: num(c.params, "speed", 1),
    });
  },
});
