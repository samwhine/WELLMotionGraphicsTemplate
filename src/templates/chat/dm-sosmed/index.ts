import { PLATFORM_OPTIONS, type PlatformId } from "../../../engine/icons";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { readMessages, renderChatScene } from "../../_shared/chat";

export const dmSosmed: TemplateDef = defineTemplate({
  id: "dm-sosmed",
  omitFields: ["color"],
  name: "DM sosmed",
  category: "chat",
  categoryLabel: "Chat",
  description: "Direct message bergaya sosial media dengan slide dan fade, avatar, serta status dilihat.",
  schema: [
    {
      key: "platform",
      label: "Platform",
      type: "select",
      group: "Konten",
      options: PLATFORM_OPTIONS,
    },
    { key: "showPlatform", label: "Tampilkan logo platform", type: "boolean", group: "Konten" },
    { key: "contactName", label: "Nama akun", type: "text", group: "Konten" },
    { key: "subtitle", label: "Status", type: "text", group: "Konten" },
    { key: "avatar", label: "Foto avatar (opsional)", type: "image", group: "Konten" },
    {
      key: "messages",
      label: "Daftar pesan",
      type: "list",
      group: "Konten",
      itemLabelKey: "text",
      defaultItem: { from: "them", text: "Halo!", reaction: "", photo: false, time: "" },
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
        { key: "text", label: "Teks", type: "textarea" },
        { key: "photo", label: "Sertakan foto contoh", type: "boolean" },
        { key: "reaction", label: "Reaksi (emoji)", type: "text" },
      ],
    },
    { key: "speed", label: "Kecepatan pesan", type: "slider", group: "Gerak", min: 0.5, max: 2, step: 0.05 },
    { key: "showTyping", label: "Typing indicator", type: "boolean", group: "Gerak" },
    { key: "showSeen", label: "Tampilkan status dilihat", type: "boolean", group: "Konten" },
  ],
  defaults: {
    platform: "instagram",
    showPlatform: true,
    contactName: "alex.works",
    subtitle: "Aktif sekarang",
    avatar: "",
    messages: [
      { from: "them", text: "Hai! Aku lihat kontenmu di explore 👀", reaction: "", photo: false, time: "" },
      { from: "me", text: "Wah, makasih ya! Senang banget 🙏", reaction: "", photo: false, time: "" },
      { from: "them", text: "Boleh kolaborasi buat konten minggu depan?", reaction: "", photo: false, time: "" },
      { from: "me", text: "Boleh banget. Aku kirim detailnya nanti ya.", reaction: "", photo: false, time: "" },
    ],
    speed: 1,
    showTyping: true,
    showSeen: true,
    duration: 6,
    enter: "pop",
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    renderChatScene({
      c,
      variant: "dm",
      header: {
        name: str(c.params, "contactName", "Pengguna"),
        subtitle: str(c.params, "subtitle", "Aktif sekarang"),
        avatar: str(c.params, "avatar", ""),
        platform: str(c.params, "platform", "instagram") as PlatformId,
        showPlatform: c.params.showPlatform !== false,
      },
      messages: readMessages(c),
      showTyping: c.params.showTyping !== false,
      showChecks: false,
      showSeen: c.params.showSeen !== false,
      reactionStyle: true,
      inputPlaceholder: "Kirim pesan…",
      speed: num(c.params, "speed", 1),
    });
  },
});
