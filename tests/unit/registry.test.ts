import { describe, expect, it } from "vitest";
import { BASE_SCHEMA, ENTER_EXIT, TEXT_EFFECTS, LOOK_EFFECTS, OVERLAY_EFFECTS, PHOTO_TRANSITION_OPTIONS } from "@/engine/schema";
import { FONT } from "@/engine/draw";
import { RATIOS } from "@/engine/types";
import {
  TEMPLATES,
  TEMPLATE_BY_ID,
  getTemplate,
  listCategories,
  templateIdFromPath,
  templatePath,
  validateRegistry,
} from "@/templates/registry";

const EXPECTED_COUNTS: Record<string, number> = {
  chat: 3,
  notification: 15,
  "text-social": 9,
  collage: 25,
  chart: 6,
  mockup: 4,
  title: 10,
  tutorial: 4,
  background: 5,
  social: 36,
};

const REQUIRED_IDS = [
  // Chat
  "imessage-style",
  "whatsapp-style",
  "dm-sosmed",
  // Notifikasi
  "banner",
  "bertumpuk",
  "incoming-call",
  "now-playing",
  "toast-alert",
  "follower-alert",
  "order-ticket",
  "ios-call-banner",
  "ios-alert",
  "ios-control-center",
  "ios-music-player",
  "ios-share-sheet",
  "ios-widget",
  "ios-spotlight",
  "ios-weather",
  "ios-notes",
  "ios-reminders",
  "ios-photos",
  "ios-calculator",
  "ios-facetime",
  "ios-alarm",
  "ios-wallet",
  "ios-dynamic-island",
  "ios-app-open",
  "location-pill",
  "credit-card",
  // Teks & sosmed
  "lower-third",
  "text-reveal",
  "follow-subscribe",
  "counter",
  "green-counter",
  "green-counter-pop",
  "green-counter-digits",
  "dynamic-caption",
  "ticker-tape",
  // Kolase + carousel
  "grid",
  "bento",
  "polaroid",
  "filmstrip",
  "carousel-3d",
  "swipe-cards",
  "loop-marquee",
  "carousel-feed",
  // Kolase tambahan
  "slide-left",
  "slide-right",
  "slide-up",
  "slide-down",
  "card-stack",
  "flip-deck",
  "photo-tunnel",
  "split-duo",
  "triptych",
  "orbit-ring",
  "editorial-collage",
  "scrapbook",
  "masonry",
  "photo-strip",
  "accordion",
  "reel",
  "photo-carousel",
  // Chart
  "bar-chart",
  "line-chart",
  "area-chart",
  "donut-chart",
  "candlestick-chart",
  "progress-ring",
  // Mockup
  "phone-mockup",
  "laptop-mockup",
  "browser-mockup",
  "card-3d",
  // Judul
  "kinetic-typography",
  "quote-card",
  "countdown",
  "year-change",
  "end-credits",
  "chapter-card",
  "question-reveal",
  "promo-flash",
  "match-cut-news",
  "match-cut-book",
  // Tutorial
  "callout",
  "hand-arrow",
  "highlight",
  "magnifier",
  // Background
  "gradient-mesh",
  "background-grid",
  "dot-wave",
  "aurora",
  "particles",
  // Sosmed
  "ig-profile-card",
  "ig-follow",
  "ig-comment",
  "ig-story",
  "ig-story-share",
  "ig-post-popup",
  "ig-dm",
  "ios-chat",
  "ios-notification",
  "ios-incoming-call",
  "yt-subscribe",
  "yt-channel-card",
  "yt-comment",
  "yt-progress-chapter",
  "yt-like-counter",
  "x-post-card",
  "x-profile-card",
  "x-follow",
  "x-repost",
  "tiktok-comment",
  "tiktok-like-counter",
  "tiktok-caption",
  "wa-chat",
  "discord-notification",
  "reddit-post",
];

describe("registry template", () => {
  it("berisi 117 template unik tanpa error validasi", () => {
    expect(TEMPLATES).toHaveLength(117);
    expect(TEMPLATE_BY_ID.size).toBe(117);
    expect(validateRegistry()).toEqual([]);
  });

  it("jumlah per kategori sesuai PRD dan TEMPLATES.md", () => {
    const counts: Record<string, number> = {};
    for (const t of TEMPLATES) counts[t.category] = (counts[t.category] ?? 0) + 1;
    expect(counts).toEqual(EXPECTED_COUNTS);
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(117);
  });

  it("10 kategori tampil dengan label Indonesia", () => {
    const cats = listCategories();
    expect(cats.map((c) => c.id)).toEqual(Object.keys(EXPECTED_COUNTS));
    for (const c of cats) expect(c.label.length).toBeGreaterThan(1);
  });

  it("semua id template dari TEMPLATES.md tersedia", () => {
    // Background grid memakai id "background-grid" agar tidak bentrok dengan kolase "grid".
    expect(REQUIRED_IDS).toHaveLength(117);
    const ids = new Set(TEMPLATES.map((t) => t.id));
    for (const id of REQUIRED_IDS) {
      expect(ids.has(id), `template ${id} ada`).toBe(true);
    }
    expect(getTemplate("background-grid")).toBeDefined();
    expect(getTemplate("grid")?.category).toBe("collage");
    expect(getTemplate("tidak-ada")).toBeUndefined();
  });

  it("setiap template punya identitas lengkap", () => {
    for (const t of TEMPLATES) {
      expect(t.name.length, `${t.id} name`).toBeGreaterThan(1);
      expect(t.description.length, `${t.id} description`).toBeGreaterThan(8);
      expect(t.categoryLabel.length, `${t.id} categoryLabel`).toBeGreaterThan(1);
      expect(typeof t.render, `${t.id} render`).toBe("function");
      expect(typeof t.getDuration, `${t.id} getDuration`).toBe("function");
    }
  });

  it("setiap template mewarisi parameter umum BASE_SCHEMA kecuali yang dinyatakan di omitFields", () => {
    const baseKeys = BASE_SCHEMA.map((f) => f.key);
    const baseKeySet = new Set(baseKeys);
    // Green-screen murni: preset Light/Dark/Glass tidak mengubah tampilan, jadi field style sengaja disembunyikan.
    const styleOmitted = ["green-counter", "green-counter-digits", "green-counter-pop"];
    const omittedSeen: string[] = [];
    for (const t of TEMPLATES) {
      const keys = new Set(t.schema.map((f) => f.key));
      const omit = new Set(t.omitFields ?? []);
      // omitFields hanya boleh menyembunyikan field umum dan alasannya harus eksplisit di template.
      for (const k of omit) expect(baseKeySet.has(k), `${t.id} omit ${k} adalah field umum`).toBe(true);
      if (omit.has("style")) omittedSeen.push(t.id);
      for (const k of baseKeys) {
        expect(keys.has(k), `${t.id} field ${k}`).toBe(!omit.has(k));
      }
      // Tidak ada key ganda dalam satu schema.
      expect(keys.size, `${t.id} key unik`).toBe(t.schema.length);
    }
    // Hanya green-screen murni yang boleh menyembunyikan preset gaya.
    expect(omittedSeen.sort()).toEqual(styleOmitted);
  });

  it("setiap template punya default untuk semua field non-effects", () => {
    for (const t of TEMPLATES) {
      for (const f of t.schema) {
        if (f.type === "effects") continue;
        expect(Object.prototype.hasOwnProperty.call(t.defaults, f.key), `${t.id}.${f.key}`).toBe(true);
      }
      // Base defaults lengkap.
      for (const k of baseKeysOf()) {
        expect(Object.prototype.hasOwnProperty.call(t.defaults, k), `${t.id} default ${k}`).toBe(true);
      }
    }
  });

  it("setiap template mendukung 3 preset gaya: Light, Dark, Glass", () => {
    const styleOmitted = new Set(["green-counter", "green-counter-pop", "green-counter-digits"]);
    for (const t of TEMPLATES) {
      const style = t.schema.find((f) => f.key === "style");
      if (styleOmitted.has(t.id)) {
        // Lihat test BASE_SCHEMA: green-screen tidak memakai preset gaya.
        expect(style, `${t.id} tanpa style`).toBeUndefined();
        continue;
      }
      expect(style?.type, `${t.id} style select`).toBe("select");
      expect((style?.options ?? []).map((o) => o.value)).toEqual(["light", "dark", "glass"]);
      expect((style?.options ?? []).map((o) => o.label)).toEqual(["Light", "Dark", "Glass"]);
      expect(typeof t.defaults.style, `${t.id} default style`).toBe("string");
    }
  });

  it("setiap template punya durasi default yang wajar dan getDuration deterministik", () => {
    for (const t of TEMPLATES) {
      const d1 = t.getDuration(t.defaults);
      const d2 = t.getDuration({ ...t.defaults });
      expect(Number.isFinite(d1), `${t.id} durasi finite`).toBe(true);
      expect(d1, `${t.id} durasi`).toBeGreaterThanOrEqual(0.5);
      expect(d1, `${t.id} durasi maks`).toBeLessThanOrEqual(20);
      expect(d2, `${t.id} getDuration deterministik`).toBe(d1);
    }
  });

  it("field durasi slider ada di semua template", () => {
    for (const t of TEMPLATES) {
      const field = t.schema.find((f) => f.key === "duration");
      expect(field?.type, `${t.id} duration`).toBe("slider");
      expect(field?.min).toBe(0.5);
      expect(field?.max).toBe(20);
    }
  });

  it("pilihan select hanya berisi opsi yang valid", () => {
    const valid: Record<string, string[]> = {
      enter: ENTER_EXIT.map((o) => o.value),
      exit: ENTER_EXIT.map((o) => o.value),
      style: ["light", "dark", "glass"],
      ratio: Object.keys(RATIOS),
      fps: ["30", "60"],
    };
    for (const t of TEMPLATES) {
      for (const f of t.schema) {
        if (f.type !== "select") continue;
        expect(f.options && f.options.length > 0, `${t.id}.${f.key} punya opsi`).toBe(true);
        for (const o of f.options ?? []) expect(o.label.length, `${t.id}.${f.key} label`).toBeGreaterThan(0);
        if (valid[f.key]) {
          const values = (f.options ?? []).map((o) => o.value);
          for (const v of values) expect(valid[f.key], `${t.id}.${f.key}=${v}`).toContain(v);
          if (t.ratios && f.key === "ratio") {
            for (const v of values) expect(t.ratios, `${t.id} rasio ${v}`).toContain(v);
          }
        }
      }
    }
  });

  it("hanya carousel-feed yang berekspor feed dengan rasio 4:5 dan 1:1", () => {
    const feeds = TEMPLATES.filter((t) => t.exportKind === "feed");
    expect(feeds.map((t) => t.id)).toEqual(["carousel-feed"]);
    expect(feeds[0].ratios).toEqual(["4:5", "1:1"]);
    for (const t of TEMPLATES) {
      if (t.exportKind !== "feed") expect(t.ratios, `${t.id} rasio`).toBeUndefined();
    }
  });

  it("semua effect dari TEMPLATES.md terdaftar", () => {
    expect(TEXT_EFFECTS.map((e) => e.value)).toEqual(["typewriter", "stagger", "glitch", "gradient-sweep"]);
    expect(LOOK_EFFECTS.map((e) => e.value)).toEqual(["glass", "glow", "shadow", "grain", "vignette", "motion-blur"]);
    expect(OVERLAY_EFFECTS.map((e) => e.value)).toEqual(["confetti", "light-sweep", "sparkle"]);
    expect(PHOTO_TRANSITION_OPTIONS.map((e) => e.value)).toEqual(["crossfade", "zoom", "push", "page-curl"]);
    expect(ENTER_EXIT.map((e) => e.value)).toEqual([
      "none",
      "fade",
      "slide-up",
      "slide-down",
      "slide-left",
      "slide-right",
      "scale",
      "pop",
      "blur",
      "wipe",
      "mask-reveal",
      "flip-3d",
    ]);
  });

  it("engine memakai font Inter untuk canvas", () => {
    expect(FONT).toContain("Inter Variable");
  });
});

describe("rute statis template", () => {
  it("templatePath membuat URL /template/<id>/ dan templateIdFromPath memvalidasinya", () => {
    expect(templatePath("lower-third")).toBe("/template/lower-third/");
    expect(templatePath("carousel-feed")).toBe("/template/carousel-feed/");
    expect(templateIdFromPath("/template/lower-third/")).toBe("lower-third");
    expect(templateIdFromPath("/template/lower-third")).toBe("lower-third");
    expect(templateIdFromPath("/")).toBeNull();
    expect(templateIdFromPath("/studio/")).toBeNull();
    expect(templateIdFromPath("/template/")).toBeNull();
    expect(templateIdFromPath("/template/tidak-ada/")).toBeNull();
    expect(templateIdFromPath("/template/../studio/")).toBeNull();
    expect(templateIdFromPath("/template/%E0%A4%A/")).toBeNull();
    expect(templateIdFromPath("/template/lower-third/extra/")).toBeNull();
  });

  it("setiap template punya path unik yang bisa dibaca kembali", () => {
    const paths = TEMPLATES.map((t) => templatePath(t.id));
    expect(new Set(paths).size).toBe(117);
    for (const t of TEMPLATES) {
      expect(templateIdFromPath(templatePath(t.id))).toBe(t.id);
    }
  });
});

function baseKeysOf(): string[] {
  return BASE_SCHEMA.map((f) => f.key);
}
