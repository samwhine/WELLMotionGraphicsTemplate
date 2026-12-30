# THIRD_PARTY_NOTICES.md

WELLMotionGraphicsTemplate memakai paket pihak ketiga berikut. Versi dikunci di `package-lock.json`.
Teks lisensi lengkap setiap paket tersedia di `node_modules/<paket>/LICENSE*` setelah `npm install`.

## Runtime

| Paket | Versi | Lisensi | Pemakaian |
|---|---|---|---|
| mediabunny | 1.66.8 | MPL-2.0 (https://mozilla.org/MPL/2.0/) | Decode/encode video & audio (MP4 H.264/AAC, WebM VP9/Opus), probe hasil export, baca metadata media impor Studio |
| fflate | 0.8.4 | MIT | Membuat ZIP PNG/JPG sequence dan membaca isi ZIP di test |
| simple-icons | 16.41.0 | CC0-1.0 | Logo platform (Instagram, YouTube, X, TikTok, WhatsApp, iMessage, Discord, Reddit) digambar apa adanya hanya untuk menunjukkan platform. Merek tetap milik pemiliknya |
| lucide-react | 1.96.0 | ISC | Ikon antarmuka editor |
| @fontsource-variable/inter | 5.3.2 | OFL-1.1 | Font UI dan teks template (Inter Variable) |
| @fontsource/noto-color-emoji | 5.3.4 | OFL-1.1 | Emoji berwarna di template dan UI (Noto Color Emoji) |
| glisse | 1.0.2 | MIT | Komponen bergaya liquid glass (tombol/segmented control) di halaman `/check`, tombol "Tampilkan semua template" di galeri, dan komponen UI lain yang memakainya |
| motion | 15.0.3 | MIT | Animasi antarmuka editor saja (bukan hasil video; video selalu digambar Canvas 2D) |
| next | 16.5.3 | MIT | Framework React, static export (`output: "export"`) |
| react / react-dom | 19.3.1 | MIT | Antarmuka |
| zustand | 5.1.1 | MIT | State di memori (tanpa penyimpanan browser) |
| tailwindcss / @tailwindcss/postcss | 4.3.5 | MIT | Styling |

## Build & development

| Paket | Versi | Lisensi |
|---|---|---|
| typescript | 5.9.3 | Apache-2.0 |
| eslint | 9.39.5 | MIT |
| eslint-config-next | 16.5.3 | MIT |
| postcss | 8.5.35 | MIT |
| vitest | 5.1.2 | MIT |
| @playwright/test | 1.66.1 | Apache-2.0 |
| pngjs | 7.0.0 | MIT |
| @types/node | 26.6.12 | MIT |
| @types/react | 19.3.4 | MIT |
| @types/react-dom | 19.3.0 | MIT |

## Alat eksternal (tidak dibundel)

- `ffmpeg` / `ffprobe`: hanya dipakai oleh test E2E (bila tersedia di PATH) untuk memverifikasi independen codec, durasi, dan kanal alpha WebM. Aplikasi tidak memanggil ffmpeg.
- Playwright Chromium diunduh ke `.cache/browsers` (tidak masuk hasil build).

## Aset

- Logo dan favicon WELL adalah aset milik proyek ini sendiri: `logo.png` dan `favicon.png` di root workspace (sumber), lalu `public/well-logo.png` (1051×266, wordmark untuk header aplikasi), `public/favicon.png` (512×512, transparan; app icon), dan `src/app/icon.png` di aplikasi. Tidak ada watermark yang digambar ke video hasil export.
- Tidak ada foto, logo, atau gambar dari Google Images.
- Foto contoh dibuat prosedural di dalam aplikasi (`sample:1..20`, Canvas 2D), bukan file eksternal.
- Tidak membundel font SF Pro, emoji Apple, atau ikon aplikasi Apple. Gaya chat iOS ditiru dengan Inter, Noto Color Emoji, dan simple-icons. Urutan font emoji di canvas menaruh font emoji sistem (`Segoe UI Emoji`, `Apple Color Emoji`) sebelum `Noto Color Emoji` karena subset Noto yang dibundel tidak tergambar di canvas Chromium pada mesin pengujian.
- Suara contoh untuk test (`tests/e2e/fixtures/sample-audio.wav`, audio di `sample-video.mp4`) dibuat sendiri dengan ffmpeg (nada sinus), bukan rekaman pihak ketiga.
- `docs/` dan `TEMPLATES.md`/`STUDIO.md`/`PRD.md` adalah dokumen proyek ini.
