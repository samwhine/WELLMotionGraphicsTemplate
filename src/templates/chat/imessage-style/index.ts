import { defineTemplate, num, simpleDuration } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { readMessages, renderChatScene } from "../../_shared/chat";

export const imessageStyle: TemplateDef = defineTemplate({
  id: "imessage-style",
  omitFields: ["color"],
  name: "iMessage-style",
  category: "chat",
  categoryLabel: "Chat",
  description: "Percakapan bergaya iMessage dengan bubble pop, typing dots, reaksi, dan auto scroll.",
  schema: [
    { key: "contactName", label: "Nama kontak", type: "text", group: "Konten", placeholder: "Nama" },
    { key: "subtitle", label: "Subjudul header", type: "text", group: "Konten", placeholder: "iMessage" },
    { key: "avatar", label: "Foto avatar (opsional)", type: "image", group: "Konten" },
    {
      key: "messages",
      label: "Daftar pesan",
      type: "list",
      group: "Konten",
      itemLabelKey: "text",
      defaultItem: { from: "them", text: "Pesan baru", reaction: "", photo: false, time: "" },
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
        { key: "photo", label: "Sertakan foto contoh", type: "boolean" },
        { key: "reaction", label: "Reaksi (emoji)", type: "text", placeholder: "❤️" },
      ],
    },
    { key: "speed", label: "Kecepatan pesan", type: "slider", group: "Gerak", min: 0.5, max: 2, step: 0.05 },
    { key: "showTyping", label: "Typing indicator", type: "boolean", group: "Gerak" },
    { key: "showReactions", label: "Tampilkan reaksi", type: "boolean", group: "Konten" },
    { key: "showSeen", label: "Status terkirim", type: "boolean", group: "Konten" },
  ],
  defaults: {
    contactName: "Sinta",
    subtitle: "iMessage",
    avatar: "",
    messages: [
      { from: "them", text: "Jadi bikin kontennya kapan?", reaction: "", photo: false, time: "" },
      { from: "me", text: "Hari ini. Lagi di jalan nih 😄", reaction: "", photo: false, time: "" },
      { from: "them", text: "Boleh lihat preview-nya dong!", reaction: "❤️", photo: false, time: "" },
      { from: "me", text: "Nih, hasilnya kayak gini", reaction: "", photo: true, time: "" },
      { from: "me", text: "Tinggal ganti teks sama fotonya aja.", reaction: "", photo: false, time: "" },
    ],
    speed: 1,
    showTyping: true,
    showReactions: true,
    showSeen: true,
    duration: 6.5,
    spring: "memantul",
    enter: "pop",
  },
  getDuration: simpleDuration,
  render(c) {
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
  },
});
