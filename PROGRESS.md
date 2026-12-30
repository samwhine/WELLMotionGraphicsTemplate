# PROGRESS.md

Status project WELLMotionGraphicsTemplate. Diperbarui koordinator di akhir pengerjaan (30 Des 2026).
Semua item di bawah sudah dikerjakan dan diverifikasi kecuali yang ditandai **belum terverifikasi** di bagian akhir.

## Ringkasan verifikasi akhir (dijalankan dari folder `SOURCE CODE/`, 30 Des 2026)
- `npm run lint` → exit 0 (16 warning `no-unused-vars` lama, 0 error; tidak ada warning baru di file template kolase baru)
- `npm run typecheck` → exit 0
- `npm test` → 10 file, 168 test lulus
- `npm run build` → exit 0 (static export ke `out/`, route `/`, `/studio`, `/check`, `/icon.png`, `/_not-found`)
- `npm run test:e2e` (Chromium Playwright, 2 worker, server `127.0.0.1:4871`) → **94 lulus, 0 gagal, 0 flaky** (77 test template termasuk cek registry, 6 galeri & editor, 4 export, 3 Studio, 2 `/check`, 2 unggah kolase)
- Audit integritas kode (30 Des 2026): 170 file dicek (162 TS/TSX di-parse dengan TypeScript API), 0 masalah; semua file berakhir newline, tanpa U+FFFD, tidak ada file kosong/terpotong.
- Registry: 76 template, 10 kategori, 20 kolase, `validateRegistry()` = `[]`.
- Screenshot QA visual: 76 template × 3 fase (228 file di `test-results/screenshots/`); 12 template kolase baru diperiksa lewat contact sheet start/mid/end + beberapa frame penuh (`scrapbook`, `card-stack`, `split-duo`, `slide-left-upload`). Fase awal = frame t=0 (latar saja untuk template beranimasi masuk), fase tengah & akhir menampilkan konten. Tidak ada teks terpotong/tumpang tindih.
- Lokasi: seluruh aplikasi di subfolder `SOURCE CODE/` (lihat bagian "Lokasi & repo"). Root workspace hanya menyimpan brief asli (`AGENTS.md`, `BAHAN.md`, `PRD.md`, `STUDIO.md`, `TEMPLATES.md`, `SKILL-WORKFLOW.md`), `.opencode/`, `logo.png`, `favicon.png`, dan `.gitignore` root.

## Pekerjaan terbaru (29–30 Des 2026): 12 template kolase, branding WELL, UI Glisse
- [x] 12 template kolase baru di kategori `collage` (label "Foto: kolase"): `slide-left`, `slide-right`, `slide-up`, `slide-down`, `card-stack`, `flip-deck`, `photo-tunnel`, `split-duo`, `triptych`, `orbit-ring`, `editorial-collage`, `scrapbook`. Kategori `collage` kini 20 template, total registry 76.
- [x] Empat template slide dibuat dari satu pabrik kode `_shared/collage-slide.ts` (satu kartu galeri per arah); field foto bersama memakai `photoFields`/`photoBaseDefaults` yang sudah ada.
- [x] Helper murni deterministik di `_shared/collage-motion.ts` (`trackStep`, `loopStep`, `wrapIndex`, `slideOffset`, `flipAngle`, `flipScaleX`, `tunnelScale`, `tunnelAlpha`, `tunnelItems`, `splitDuoGeometry`, `duoState`, `orbitPlacements`, `editorialLayout`, `scrapbookPlacements`, `scrapbookMetrics`). Detail di `docs/COLLAGE_TEMPLATES.md`.
- [x] Branding opsi A: `public/well-logo.png` (1051×266, hasil trim `logo.png`), `public/favicon.png` (512×512 transparan) + `src/app/icon.png`, metadata `applicationName: "WELL Motion"` dan ikon `/favicon.png` di `layout.tsx`; header galeri, Studio, dan `/check` memakai wordmark WELL (`data-testid` = `brand-logo`, `studio-logo`, `check-logo`). Tidak ada watermark di video export. File `logo.png`/`favicon.png` di root tidak diubah.
- [x] UI: tombol keadaan kosong galeri "Tampilkan semua template" memakai `Button` Glisse (`variant="filled"`); header `/check` dirapikan agar tidak overflow di 390×844.
- [x] Emoji: urutan font di `FONT` (`src/engine/draw.ts`), `_shared/social-kit.ts`, `_shared/chat.ts`, dan stiker `scrapbook` kini menaruh font emoji sistem sebelum `Noto Color Emoji` (subset Noto yang dibundel tampil kosong di canvas Chromium mesin ini; sebelumnya badge reaksi chat juga terdampak).
- [x] Scrapbook: tabel sebar lanskap `SCRAPBOOK_TABLE` direvisi agar tidak ada caption tertutup; bidang potret/persegi/1:1 memakai susunan baris bertingkat; unit test geometri caption (16:9, 1:1, 4:5, 9:16 × 2–6 foto) ditambahkan.
- [x] `card-stack`: kartu belakang dibuat melebar bergantian kiri/kanan + miring agar tumpukan terlihat; `split-duo`: `hold` default 0.95 → 1.05 dtk agar frame akhir template jatuh di foto yang sudah tenang.
- [x] Test: `collage.test.ts` (12 batas baru), `registry.test.ts` (20 kolase/76 total), `determinism.test.ts` (76), `collage-motion.test.ts` (37 test), `tests/e2e/collage-upload.spec.ts` (2 test: multi-upload/drag-drop/reorder/zoom-pan/replace/export PNG 1920×1080 `well-slide-left.png`; batas 6 foto scrapbook), asersi logo/favicon di `gallery-editor.spec.ts`, `check.spec.ts`, `studio.spec.ts`; hitungan E2E 64 → 76 diperbarui.
- Keputusan: arah slide dibuat 4 kartu terpisah dengan satu pabrik kode; branding opsi A; tidak ada dependensi baru; tanpa mengubah `data-testid` lama.
- Catatan: `carousel-feed` tetap satu-satunya template `exportKind: "feed"` dan satu-satunya dengan rasio terbatas `["4:5","1:1"]`.

## Lokasi & repo
- Kode aplikasi: `SOURCE CODE/` (berisi `src/`, `tests/`, `scripts/`, `docs/`, `out/`, `PROGRESS.md`, `THIRD_PARTY_NOTICES.md`, konfigurasi, `.gitignore` aplikasi).
- Root workspace: brief asli + `.opencode/` + `.gitignore` root yang mengabaikan `.opencode/`, brief asli (`AGENTS.md`, `BAHAN.md`, `PRD.md`, `SKILL-WORKFLOW.md`, `STUDIO.md`, `TEMPLATES.md`), dan artefak generate. Dengan begitu repo GitHub bisa di-init di root (hanya `SOURCE CODE/` yang masuk) atau langsung di dalam `SOURCE CODE/`.
- Semua perintah npm/Playwright dijalankan dari dalam `SOURCE CODE/`.

## Keputusan yang diambil
- Next.js 16.5.3 (App Router, `output: "export"`, static) + React 19.3.1 + TypeScript 5.9.3 strict + Tailwind CSS v4.
- Versi terkunci di `package-lock.json`: mediabunny 1.66.8, fflate 0.8.4, simple-icons 16.41.0, lucide-react 1.96.0, @fontsource-variable/inter 5.3.2, @fontsource/noto-color-emoji 5.3.4, glisse 1.0.2, motion 15.0.3, zustand 5.1.1, vitest 5.1.2, @playwright/test 1.66.1, pngjs 7.0.0.
- Semua state di memori (Zustand). Tidak ada localStorage/IndexedDB/backend/analytics. Refresh = state hilang. `beforeunload` aktif di Studio saat ada proyek.
- Engine (`src/engine/`) murni TypeScript + Canvas 2D, tanpa React. `renderFrame` satu-satunya jalur render untuk preview, export template, dan Studio.
- `defineTemplate` selalu menambahkan `BASE_SCHEMA` (gaya light/dark/glass, accent, `field-fontSize`, `field-duration`, enter/exit, effects, posX/posY/scale/rotate/opacity); setiap template punya `field-fontSize` dan `field-duration`.
- Template: satu folder per template di `src/templates/<kategori>/<id>/index.ts`, registry tunggal di `src/templates/registry.ts`, helper bersama di `src/templates/_shared/`.
- Foto contoh = gambar prosedural deterministik (`sample:1..20`), bukan file eksternal.
- Export template: MP4 (H.264, tanpa alpha), WebM (VP9 alpha), ZIP PNG sequence (`frame_01.png`…), PNG/JPG satu frame, ZIP PNG/JPG multi-slide untuk `carousel-feed` (`slide_01..0N`), still slide aktif bernama `well-<id>-slide-03.png` bila `activeSlide=2`.
- Batas durasi: template maks 60 dtk (UI export), Studio maks 180 dtk (`MAX_TIMELINE_DURATION = 180`, `MAX_CLIP_DURATION = 180`).
- Studio: template/teks/gambar baru ditambahkan di playhead pada track visual; klip video di track 0 dan boleh overlap. Nama proyek default "Proyek Studio". File export `studio-<slug>.<ext>`.
- Mode Glass: background preset gradien lembut, panel kaca gelap semi-transparan + highlight tepi. Di UI ada keterangan bahwa pada export transparan panel tidak bisa mem-blur footage editor.
- Audio Studio: mixdown Web Audio (AudioBuffer), decode via Mediabunny `AudioBufferSink` (fallback `decodeAudioData`).
- Dev server port 4870 (`next dev -p 4870`), E2E server port 4871 (`node scripts/serve-out.mjs`, `reuseExistingServer: false`). `next start` tidak dipakai karena Next 16 menolak `output: "export"`; script static server juga meng-alias prefetch payload Next (`<seg>/__next.<seg>.__PAGE__.txt` → `<seg>/__next.<seg>/__PAGE__.txt`).
- Deviasi dari `BAHAN.md`: skill `apple-design` (perintah `npx skills add dickwu/apple-design-skill -a opencode`) tidak dijalankan karena batas penggunaan; prinsip HIG dibaca dari skill yang tersedia di `.opencode/skills/apple-design/references/`. Dicatat sebagai belum terverifikasi.

## Paket & gerbang BAHAN.md
- [x] Semua paket terpasang dan terkunci di package-lock.json
- [x] Font Inter & Noto Color Emoji tersedia (fontsource), tampil di `/check`
- [x] Logo simple-icons tampil di `/check` (strip platform)
- [x] Komponen Glisse & animasi Motion tampil di `/check`
- [x] THIRD_PARTY_NOTICES.md dibuat (lisensi semua paket, aset prosedural, tanpa Google Images/SF Pro/emoji Apple)
- [x] Halaman `/check` lulus E2E (diagnostik font, ikon, Glisse, Motion, WebCodecs, registry; tidak overflow di mobile 390×844)
- [ ] Instalasi skill `apple-design` via `npx skills add` — belum dijalankan (batas penggunaan), bukan penghalang aplikasi

## Engine
- [x] types, easing, spring, random, theme, schema
- [x] draw helpers, icons (simple-icons), sample photos, assets
- [x] timing (enter/exit/effects), transitions (foto)
- [x] engine `renderFrame` (background, layer effects, overlay, compositing)
- [x] `renderStaticFrame` untuk still PNG/JPG dan preview feed
- [x] export (mediabunny MP4 H.264/AAC & WebM VP9 alpha/Opus, fflate ZIP PNG/JPG, single PNG/JPG, probe codec)
- [x] audio (decode & mixdown) dan media (metadata impor)
- [x] timeline Studio (komposisi multi-track, keyframe, transisi, mix audio)
- [x] preset (validasi JSON, tanpa foto)
- [x] inspect (probe hasil export)

## Effect
- [x] Masuk/keluar: `none`, `fade`, `slide-up`, `slide-down`, `slide-left`, `slide-right`, `scale`, `pop`, `blur`, `wipe`, `mask-reveal`, `flip-3d`
- [x] Teks: `typewriter`, `stagger`, `glitch`, `gradient-sweep`
- [x] Look: `glass`, `glow`, `shadow`, `grain`, `vignette`, `motion-blur`
- [x] Overlay: `confetti`, `light-sweep`, `sparkle`
- [x] Transisi foto: `crossfade`, `zoom`, `push`, `page-curl`

## Template (76/76) — semua lulus E2E buka → ubah parameter → screenshot 3 fase → export PNG

### Chat (3/3)
- [x] `chat/dm-sosmed` (DM sosmed)
- [x] `chat/imessage-style` (iMessage-style)
- [x] `chat/whatsapp-style` (WhatsApp-style)

### Notifikasi (4/4)
- [x] `notification/banner`
- [x] `notification/bertumpuk`
- [x] `notification/incoming-call`
- [x] `notification/now-playing`

### Teks & sosmed (4/4)
- [x] `text-social/lower-third`
- [x] `text-social/text-reveal`
- [x] `text-social/follow-subscribe`
- [x] `text-social/counter`

### Foto: kolase + carousel (20/20)
- [x] `collage/grid` (grid rapi 1-9)
- [x] `collage/bento` (2-6)
- [x] `collage/polaroid` (2-8)
- [x] `collage/filmstrip` (film strip berjalan 3-12)
- [x] `collage/carousel-3d` (coverflow, maks 10)
- [x] `collage/swipe-cards` (maks 10)
- [x] `collage/loop-marquee` (maks 20, 1-3 baris)
- [x] `collage/carousel-feed` (maks 10 slide, PNG/JPG; ZIP multi-slide diuji di `exports.spec.ts`) - tetap satu-satunya `exportKind: "feed"` dengan rasio `["4:5","1:1"]`
- [x] `collage/slide-left` (2-10 foto; keluar kiri, masuk dari kanan; `hold`, `transDur`, `frame`, `title`)
- [x] `collage/slide-right` (2-10; keluar kanan, masuk dari kiri)
- [x] `collage/slide-up` (2-10; keluar atas, masuk dari bawah)
- [x] `collage/slide-down` (2-10; keluar bawah, masuk dari atas)
- [x] `collage/card-stack` (2-10; tumpukan kartu + caption per kartu + dot indikator)
- [x] `collage/flip-deck` (2-10; kartu flip 3D + dot indikator)
- [x] `collage/photo-tunnel` (2-10; foto terbang dari kejauhan; `tempo`, `lanes`, `showRings`)
- [x] `collage/split-duo` (2-10; dua panel miring; `slant`, `hold`, `transDur`, `showBadges`)
- [x] `collage/triptych` (3-10; tiga kolom bergeser naik bergantian; `subtitle`, `hold`, `transDur`)
- [x] `collage/orbit-ring` (2-10; orbit elips; `speed`, `orbitRadius`)
- [x] `collage/editorial-collage` (3-5; foto besar + 2-4 kartu kecil miring; `subtitle`, `tilt`)
- [x] `collage/scrapbook` (2-6; polaroid + selotip + caption + stiker emoji; tabel lanskap dan susunan baris untuk potret/persegi)

### Chart (5/5)
- [x] `chart/bar-chart`
- [x] `chart/line-chart`
- [x] `chart/donut-chart`
- [x] `chart/candlestick-chart`
- [x] `chart/progress-ring`

### Mockup (4/4)
- [x] `mockup/phone-mockup`
- [x] `mockup/laptop-mockup`
- [x] `mockup/browser-mockup`
- [x] `mockup/card-3d`

### Judul (5/5)
- [x] `title/kinetic-typography`
- [x] `title/quote-card`
- [x] `title/countdown`
- [x] `title/year-change`
- [x] `title/end-credits`

### Tutorial (4/4)
- [x] `tutorial/callout`
- [x] `tutorial/hand-arrow`
- [x] `tutorial/highlight`
- [x] `tutorial/magnifier`

### Background loop (5/5)
- [x] `background/gradient-mesh`
- [x] `background/background-grid`
- [x] `background/dot-wave`
- [x] `background/aurora`
- [x] `background/particles`

### Sosmed (22/22)
- [x] `social/ig-profile-card`
- [x] `social/ig-follow`
- [x] `social/ig-comment`
- [x] `social/ig-story`
- [x] `social/ig-post-popup`
- [x] `social/ig-dm`
- [x] `social/ios-chat`
- [x] `social/ios-notification`
- [x] `social/ios-incoming-call`
- [x] `social/yt-subscribe`
- [x] `social/yt-channel-card`
- [x] `social/yt-comment`
- [x] `social/yt-progress-chapter`
- [x] `social/x-post-card`
- [x] `social/x-profile-card`
- [x] `social/x-follow`
- [x] `social/tiktok-comment`
- [x] `social/tiktok-like-counter`
- [x] `social/tiktok-caption`
- [x] `social/wa-chat`
- [x] `social/discord-notification`
- [x] `social/reddit-post`

## Studio (semua fitur STUDIO.md)
- [x] Canvas preview, timeline multi-track, playhead, zoom, snapping
- [x] Layer: template, video, gambar/logo, teks, audio
- [x] Klip: geser, trim, split, duplikat, hapus, urutkan track, sembunyikan, kunci
- [x] Transform di canvas + input angka
- [x] Keyframe + easing
- [x] Effect & transisi
- [x] Undo/redo + shortcut
- [x] Import drag & drop + penolakan file tidak didukung + penghapusan aset dari bin
- [x] Volume & mute per klip, suara ikut di export
- [x] Export timeline MP4, WebM alpha, PNG sequence, still PNG/JPG; progress + tombol batal
- [x] Peringatan beforeunload, batas 3 menit (180 dtk)

## UI
- [x] Galeri (pencarian, kategori, jumlah, keadaan kosong, preview kartu)
- [x] Canvas preview (play/pause/scrub, rasio, Space shortcut)
- [x] Panel kontrol otomatis dari schema (teks, angka, slider, color, select, switch, list, foto/upload, image upload, effect chips)
- [x] Export dialog (progress, batal, cek codec, alasan opsi nonaktif, unduh ulang)
- [x] Preset JSON simpan/buka (tanpa foto) + validasi dan pesan error
- [x] Undo/redo, reset, shortcut keyboard
- [x] Tombol "Buka di Studio" membawa template + parameter
- [x] Dark mode default, UI Bahasa Indonesia
- [x] Halaman `/check`
- [x] Responsif mobile 390×844 (galeri, editor, Studio, /check) — diuji tanpa overflow horizontal
- [x] Aksesibilitas: `:focus-visible` outline global, label `aria-label` pada kolom pencarian/ikon, target sentuh memadai
- [x] Scroll ke atas saat berpindah template/galeri/Studio
- [x] Branding WELL: wordmark `public/well-logo.png` di header galeri (`brand-logo`), Studio (`studio-logo`), dan `/check` (`check-logo`); ikon `/favicon.png` + `src/app/icon.png`; `applicationName: "WELL Motion"`; tanpa watermark di video
- [x] Tombol "Tampilkan semua template" di keadaan kosong galeri memakai `Button` Glisse (`variant="filled"`, `size="md"`)

## Test
- [x] Unit (168 test, 10 file): easing, spring, chart-utils, audio, layout kolase + batas jumlah foto, gerak/tata letak kolase baru (`collage-motion.test.ts`, 37 test termasuk uji caption scrapbook tidak tertutup), preset, timeline (termasuk batas 180 dtk), registry (14 test), determinisme render (76 template)
- [x] E2E template: 76 template dibuka, parameter diubah, screenshot awal/tengah/akhir, export PNG diperiksa (hash berubah di fase tengah) + cek registry
- [x] E2E galeri/editor: 76 template, kategori, pencarian, kosong; buka/kembali; ubah parameter, undo/redo, reset, Space, preset simpan/buka/error, preset lintas template; Buka di Studio; mobile tanpa overflow; logo WELL termuat dan favicon terpasang
- [x] E2E unggah kolase (`collage-upload.spec.ts`): `slide-left` menerima multi-upload 4→6, drag-drop, urutkan ulang, zoom/pan, replace per foto, export PNG 1920×1080 `well-slide-left.png`; `scrapbook` menolak foto ke-7 dan tetap bisa hapus
- [x] E2E export nyata: ZIP PNG transparan, WebM VP9 alpha (decode + piksel kosong transparan), MP4 H.264 (verifikasi ffprobe/ffmpeg), JPG, unduh ulang; batal export; `carousel-feed` ZIP PNG & JPG semua slide + still slide aktif; batas 60 dtk
- [x] E2E Studio: impor video+audio, template, teks, transform+keyframe, timeline, export MP4 ber-audio & ZIP PNG transparan (cek durasi/posisi/audio); teks saja → PNG & JPG; drag-drop gambar, tolak `.txt`, hapus aset
- [x] E2E `/check`: diagnostik dan mobile
- [x] QA visual awal/tengah/akhir 76 template (contact sheet) dan perbaikan temuan; 12 template kolase baru diperiksa ulang setelah perbaikan scrapbook/card-stack/split-duo

## Masalah yang ditemukan & perbaikan
- Kebocoran save/restore canvas di beberapa template → `ctx.save()/restore()` diseimbangkan; audit render tidak menemukan underflow.
- Id ganda `grid` (template kolase vs background) → background memakai `background-grid`, kolase tetap `grid`.
- Penamaan slide export `carousel-feed` → `slide_01..0N`, still slide aktif `well-<id>-slide-03.png`.
- 404 prefetch Next di server static → alias di `scripts/serve-out.mjs`.
- WebM VP9 alpha lossy: sudut piksel alpha 1–3 → toleransi test ≤ 8 (bukan 0), diverifikasi juga via ffprobe `alpha_mode=1` + decode ffmpeg.
- Klip overlap di Studio sulit dipilih untuk test → helper `clickClipRight` memilih via tepi kanan.
- Nama proyek Studio default → "Proyek Studio", tombol "Proyek baru".
- Preview feed blank (render t=0 frame transparan) → preview memakai `renderStaticFrame`; test mengatur `activeSlide`.
- Teks `\n` literal di carousel-feed / swipe-cards → diperbaiki.
- Glyph mojibake di chat → diperbaiki; offset `viewY` chat diperbaiki.
- Bubble chat menempel ke tepi viewport (sudut/tail terpotong) → inset `sidePad`/`sideTail` di `_shared/chat.ts`.
- Banner keluar sendiri sebelum exit engine (screenshot akhir terpotong) → exit sendiri dihapus, memakai exit engine `slide-down`.
- `mockup/laptop-mockup` judul tidak terpusat, pivot salah, laptop kecil → diperbaiki.
- `mockup/card-3d` jumlah baris judul dinamis (`wrapLines`, maks 3) agar tidak menabrak subtitle.
- `social/tiktok-caption` lebar caption 700 dan pusat 450 agar tidak menabrak rail aksi kanan.
- Padding kiri ikon pencarian tertimpa preflight (galeri & Studio) → inline style.
- Input nama proyek di header Studio menyusut → `min-w-[110px]`.
- Navigasi template/Studio mempertahankan posisi scroll → `window.scrollTo(0,0)`.
- Fokus keyboard tidak terlihat → outline `:focus-visible` global.
- Test template: fase akhir bisa sama dengan fase tengah saat animasi diam → waktu "peak" dihitung dari `exitDur` dan assertion perubahan hash hanya di fase tengah.
- Test template flaky setelah relokasi (banner, quote-card, kinetic-typography gagal di assertion "tengah berbeda dari awal"): fase "start" diambil saat autoplay masih berjalan sehingga bisa jatuh setelah animasi masuk selesai dan identik dengan fase tengah. Diperbaiki dengan mengunci `time-slider` ke 0 sebelum screenshot awal (deterministik, bukan melonggarkan assertion); 65/65 template lulus lalu full suite 80/80 lulus.
- Stiker emoji scrapbook (✨) tidak tergambar di canvas Chromium: subset `@fontsource/noto-color-emoji` termuat tetapi kosong saat digambar → font emoji sistem (`Segoe UI Emoji`, `Apple Color Emoji`) didahulukan sebelum `Noto Color Emoji` di `FONT` (`src/engine/draw.ts`), `_shared/social-kit.ts`, `_shared/chat.ts`, dan `scrapbook`; diverifikasi stiker tampil berwarna di `scrapbook-end.png` (dan badge reaksi chat ikut membaik).
- Caption polaroid scrapbook tertutup kartu lain pada 5–6 foto → tabel sebar lanskap `SCRAPBOOK_TABLE` direvisi, bidang potret/persegi memakai susunan baris bertingkat (`scrapbookPlacements(n, area)`), dan ditambah unit test geometri caption untuk 16:9, 1:1, 4:5, 9:16 × n=2..6.
- Kartu belakang `card-stack` hampir tidak terlihat → offset samping bergantian + kemiringan + skala diperbesar; fan terlihat di `card-stack-mid.png`.
- `split-duo` frame akhir (t≈5.5 dtk) jatuh di tengah transisi panel kanan → `hold` default 0.95 → 1.05 dtk; `split-duo-end.png` kini menampilkan dua panel yang sudah tenang.
- Header `/check` di 390×844 berisiko terpotong (logo + judul) → logo `h-5 sm:h-7`, judul `min-w-0 text-[13px] leading-tight sm:text-base`; label "/check · lokal" disembunyikan di mobile; diuji tanpa overflow.
- Hitungan test E2E/unit yang masih 64/131/80 setelah penambahan 12 template → diperbarui ke 76/168/94; satu typo `ToHaveLength` di `registry.test.ts` diperbaiki (bukan melonggarkan test).

## Artefak test
- `test-results/screenshots/<id>-{start,mid,end}.png` (76 template, 228 file)
- `test-results/exports/` (file export nyata: PNG/ZIP/WebM/MP4/JPG)
- `test-results/studio/` (artefak E2E Studio)
- Log E2E terakhir: `.tmp/e2e-full.log` (dibersihkan saat hygiene akhir; ringkasan: `94 passed (3.7m)`)

## Belum terverifikasi / batasan
- **H.264 di browser tanpa encoder H.264** — di mesin ini Chromium bawaan Playwright berhasil encode MP4 H.264 (diverifikasi `ffprobe` → `codec_name=h264`, durasi 0.4–0.95 dtk, tanpa audio). Perilaku di browser yang tidak menyediakan encoder H.264 (opsi MP4 dinonaktifkan dengan alasan di dialog export) belum diuji langsung.
- **Decode MOV/MKV dan codec eksotis** di Studio — tidak diuji; import memakai dukungan WebCodecs browser (MP4 H.264/AAC dan WebM umum diuji via fixture).
- **Browser lain (Firefox/Safari) dan perangkat sentuh nyata** — hanya Chromium desktop + emulasi mobile 390×844 yang diuji.
- **Batas 3 menit Studio** dan **batas 60 detik template** — logika batas diuji di unit/UI, bukan dengan export berdurasi penuh 180 dtk.
- **Skill `apple-design` via `npx skills add`** — tidak dijalankan (batas penggunaan).
- **Perekaman suara mikrofon / webcam** — tidak termasuk lingkup.
- **Emoji berwarna di platform tanpa font emoji sistem** — di Windows stiker scrapbook tampil berwarna; tampilan emoji di Linux headless/CI atau browser tanpa font emoji berwarna belum diuji (jatuh ke `Noto Color Emoji`).
- **Tampilan favicon di tab bar browser nyata** — diverifikasi lewat `link[rel~="icon"]` → `/favicon.png` dan file PNG 512×512 transparan; tampilan tab bar / ikon home screen tidak bisa diperiksa dari Chromium headless.
- **12 template kolase di rasio selain 16:9** — E2E template memakai rasio default 16:9; scrapbook sudah diuji visual di 1:1, 4:5, 9:16 dan gerak/tata letak 11 template lain diuji lewat helper murni, tetapi screenshot E2E 1:1/4:5/9:16 untuk 11 template itu belum diambil (sebagian perilakunya dicakup unit test helper murni).

## Server & port
- Port terlarang tidak pernah dipakai: 3000, 5555, 8000, 8080, 8090, 8443, 9999.
- Dev server memakai 4870 (tidak dijalankan pada sesi final 29–30 Des 2026).
- E2E memakai 4871 (Playwright `webServer` start/stop sendiri per run, `reuseExistingServer: false`).
- Pemeriksaan UI manual sesi sebelumnya memakai port sementara 4893 (PID 15108, sudah dihentikan dengan `taskkill /PID 15108 /T /F`); setelah penghentian port 4893 tidak LISTENING.
- Verifikasi akhir 30 Des 2026 setelah E2E final dan pembersihan `.tmp`: `netstat -ano | findstr ":4870 :4871 :4893"` tidak mengembalikan satu baris pun (tidak ada yang LISTENING); tidak ada proses `node.exe` dengan command line `serve-out`, `playwright`, `next dev`, atau `next-server` yang tersisa. Proses `node.exe` lain yang sudah ada sebelumnya tidak disentuh.
- Isi `SOURCE CODE/.tmp/` sudah dibersihkan (0 item). `test-results/` berisi artefak sah: `screenshots/` (228 PNG), `exports/` (92 file), `studio/`, dan `contact-collage-new-{1,2}.png`.
