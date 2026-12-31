# WELL Motion — Motion Graphics Template

<p>
  <img src="public/well-logo.png" alt="WELL Motion" height="44" />
</p>

Pembuat motion graphics yang berjalan sepenuhnya di browser (UI dan template sepenuhnya berbahasa Inggris): **117 template siap pakai** dengan editor parameter, Studio timeline, dan export video/gambar. Semua render, preset, dan export diproses lokal memakai Canvas 2D + WebCodecs — tanpa backend, tanpa akun, tanpa analytics, dan tanpa penyimpanan permanen.

## Fitur

- **117 template dalam 10 kategori** (background, chart, chat, kolase foto, mockup, notifikasi, sosmed, teks & sosial, judul, tutorial).
- **URL statis per template**: setiap template punya halaman `/template/<id>/`; tombol Back browser kembali ke template sebelumnya lalu ke galeri.
- **Galeri** dengan pencarian, filter kategori, dan panel preset JSON (simpan / muat / unduh `.wellpreset.json`).
- **Editor parameter** dengan field yang muncul sesuai konteks, undo/redo, reset, dan pemilih font global (19 font lokal `@fontsource`, default "Ikuti template").
- **Export**: PNG frame, PNG sequence (ZIP), JPG, MP4 (H.264), WebM (VP9 alpha), feed carousel (ZIP PNG/JPG), dan verifikasi file hasil dengan Mediabunny.
- **Studio**: timeline multi-track, import video/audio/gambar, teks, transform + keyframe, export.
- **Halaman `/check`**: diagnostik encoder WebCodecs, font, ikon, Glisse, Motion, dan registry.
- **Tampilan iOS/HIG**: tema terang default, mode gelap otomatis lewat `prefers-color-scheme`.
- **Tanpa unggahan**: foto/video/audio yang dimuat tetap di memori browser.

## Menjalankan secara lokal

Prasyarat: Node.js 20+ dan npm (diuji dengan Node 24).

```bash
npm install
npm run dev
```

Buka http://localhost:4870.

Build statis (hasil ada di `out/`):

```bash
npm run build
npm run start        # server statis out/ → http://127.0.0.1:4871
```

## Script

| Script | Perintah | Keterangan |
| --- | --- | --- |
| `dev` | `next dev -p 4870` | Server pengembangan di port 4870 |
| `build` | `next build` | Static export ke `out/` (117 halaman template) |
| `start` | `node scripts/serve-out.mjs` | Server statis `out/` (default 4871) |
| `lint` | `eslint .` | Lint |
| `typecheck` | `tsc --noEmit` | Type check strict |
| `test` | `vitest run` | Unit test |
| `test:e2e` | `playwright test` | E2E Playwright (Chromium) |

E2E membutuhkan browser Playwright: `npx playwright install chromium`. Server E2E berjalan di `127.0.0.1:4871` (`reuseExistingServer: false`).

## Rute

| Path | Isi |
| --- | --- |
| `/` | Landing page |
| `/templates/` | Galeri 117 template |
| `/template/<id>/` | Editor template (halaman statis, 117 halaman) |
| `/studio` | Studio timeline |
| `/check` | Diagnostik browser |

## Kategori template

| Kategori | Jumlah | Label |
| --- | ---: | --- |
| `background` | 5 | Background |
| `chart` | 6 | Chart |
| `chat` | 3 | Chat |
| `collage` | 25 | Foto: kolase |
| `mockup` | 4 | Mockup |
| `notification` | 15 | Notifikasi |
| `social` | 36 | Sosmed |
| `text-social` | 9 | Teks & sosial |
| `title` | 10 | Judul |
| `tutorial` | 4 | Tutorial |
| **Total** | **117** | |

## Struktur proyek

```text
src/
├─ app/            Next.js App Router (halaman, layout, globals.css)
├─ components/     UI: galeri, editor, panel kontrol, stage, Studio, dialog export
├─ engine/         Mesin render & export (tidak bergantung React)
│                  draw, theme, easing, spring, random, schema, preset,
│                  export (Mediabunny), assets, inspect, timeline, fonts, icons
├─ lib/            Util, hooks, navigasi (History API)
├─ state/          Store editor & UI (zustand)
└─ templates/
   ├─ registry.ts  Satu-satunya registry 117 template
   ├─ <kategori>/<id>/index.ts   Satu template satu folder
   └─ _shared/     Helper bersama (ios-kit, chat, design-kit, social-kit,
                   match-cut, collage-*, counter-*, chart-utils, ...)
tests/
├─ unit/           Vitest: easing, spring, kolase, batas foto, determinisme,
│                  audit schema/opsi 117 template, font, match-cut, ...
└─ e2e/            Playwright: 117 template, galeri/editor, rute, font, export,
                   Studio, unggah kolase, /check
docs/              TEMPLATE_API.md, COLLAGE_TEMPLATES.md, NEW_TEMPLATES_92.md
scripts/           serve-out.mjs (server statis untuk out/)
public/            Logo & favicon
```

Template baru cukup membuat satu folder di `src/templates/<kategori>/<id>/index.ts` dan mendaftarkannya lewat registry. Detail API render ada di [`docs/TEMPLATE_API.md`](docs/TEMPLATE_API.md).

## Batasan browser & catatan

- Direkomendasikan Chromium/Chrome desktop. Export video membutuhkan WebCodecs; opsi yang tidak didukung browser dinonaktifkan dengan alasan di dialog export.
- H.264 (MP4) tergantung encoder yang tersedia di browser; WebM VP9 alpha tersedia di Chromium.
- Batas durasi: template maks. 60 detik, Studio maks. 3 menit.
- Semua data (foto/video/audio/preset) tetap di memori browser; muat ulang halaman berarti mulai dari awal. Tidak ada localStorage, backend, atau analytics.
- Template green screen (`green-counter`, `green-counter-pop`) bisa di-key; pilih `bg: transparan` untuk export alpha.

## Dokumen lain

- [`PROGRESS.md`](PROGRESS.md) — catatan status, keputusan, dan hal yang belum terverifikasi.
- [`docs/TEMPLATE_API.md`](docs/TEMPLATE_API.md) — cara membuat template baru (RenderContext, `defineTemplate`).
- [`docs/COLLAGE_TEMPLATES.md`](docs/COLLAGE_TEMPLATES.md) — detail template kolase.
- [`docs/NEW_TEMPLATES_92.md`](docs/NEW_TEMPLATES_92.md) — detail template tambahan.
- [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) — lisensi pihak ketiga.
