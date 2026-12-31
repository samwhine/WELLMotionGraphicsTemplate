# PROGRESS.md

Status project WELLMotionGraphicsTemplate. Diperbarui koordinator di akhir pengerjaan (30 Des 2026).
Semua item di bawah sudah dikerjakan dan diverifikasi kecuali yang ditandai **belum terverifikasi** di bagian akhir.

## Sesi 31 Des 2026 (lanjutan 12): audit final
- [x] Audit penuh: typecheck 0, lint 0 error (17 warning), unit 212 lulus, build sukses, full E2E **146 lulus** (3,5 mnt).
- [x] Batch 7 sub-agent (111 template) + 6 template sebelumnya = 117 template semua sudah premium pass.
- [x] `anti-slop/audit-003-2026-12-31.md`: 0 temuan.

## Sesi 31 Des 2026 (lanjutan 11): status bar iPhone sesuai ukuran asli (referensi react-mockframe + Apple)
- [x] Referensi: react-mockframe (iPhone 18 Pro 402x874pt, screen radius 63.6pt, Dynamic Island 94x36pt top 30pt), artikel status bar iPhone (jam 9:41 semibold, 4 bar sinyal, Wi-Fi 2 lengkung, baterai pill).
- [x] `drawIphoneChrome` ditulis ulang dengan ukuran terukur; island 234x90 di y=72 (design unit 1000 = 402pt).
- [x] Sudut layar 150 (?63.6pt) untuk 13 template iOS; jarak konten yang bertabrakan dengan island dirapikan (weather, facetime, wallet, spotlight, notes).
- [x] Cek visual via Playwright di port 4000 (sesuai izin pemilik); screenshot dicek: weather, notes, spotlight, alarm, calculator, facetime.
- Verifikasi: tsc 0; unit 212 lulus; E2E ios-* 20 lulus.
## Sesi 31 Des 2026 (lanjutan 10): iOS 9:16 + Dynamic Island, README English
- [x] Semua template `ios-*` (social + notification) memakai layar **19.5:9 (0.4615)** sesuai iPhone 18 Pro (1206x2622) dan status bar iPhone: jam, sinyal, Wi-Fi, baterai, Dynamic Island. Format story/TikTok tetap 9:16 (0.5625).
- [x] Helper baru `drawIphoneChrome` di `_shared/ios-kit.ts`; dipakai 14 template (weather, calculator, notes, reminders, photos, spotlight, wallet, alarm, facetime, alert, control center, music player, share sheet, widget).
- [x] `README.md` ditulis ulang full English.
- Verifikasi: build sukses; unit 212 lulus; full E2E 145/146 (1 flaky: gallery-editor 'editor: ubah parameter...' lulus saat dijalankan sendiri & saat gallery-editor spec diulang 6/6).
## Sesi 31 Des 2026 (lanjutan 9): premium pass SEMUA kategori (7 sub-agent) + audit 002
- [x] 7 sub-agent paralel: collage (19), background+chart (11), notification (15), social iOS (14), social non-iOS (22), chat+text-social+tutorial (16), mockup+title (14). Tiap template dapat 1-2 field baru yang dipakai di render; default lama tidak diubah.
- [x] Perbaikan pasca-sub-agent: `ios-calculator.pressKey` (label opsi deskriptif + efek tekan persisten agar lolos no-op), default `connectedLabel`/`joinLabel`/`eyebrow` dikembalikan ke English.
- [x] Verifikasi: typecheck 0; unit 16 file/212 test lulus (audit no-op 117 template); lint 0 error; build sukses; full E2E 146 lulus.
- [x] Audit antislop 002: 0 temuan tersisa (lihat `anti-slop/audit-002-2026-12-31.md`).
## Sesi 31 Des 2026 (lanjutan 8): premium pass collage gelombang 2
- [x] `collage/accordion`, `collage/photo-carousel`: tambah field `border` (hairline putih tipis di tiap foto).
- [ ] Sisa collage: polaroid, filmstrip, photo-strip, editorial-collage, orbit-ring, scrapbook, triptych, split-duo, swipe-cards, card-stack, flip-deck, photo-tunnel, carousel-3d, carousel-feed, loop-marquee, reel, slide-* (factory), photo-strip.
- Verifikasi: tsc 0, unit 212 lulus, build sukses, E2E accordion + photo-carousel lulus.

## Sesi 31 Des 2026 (lanjutan 7): audit antislop AFTER + perbaikan semua temuan
- [x] Audit `anti-slop/audit-001-2026-12-31.md`: 10 temuan (1 HIGH, 7 MEDIUM, 2 LOW). Semua dikerjakan: em dash dihapus (UI+template), badge kapsul landing dihapus, panah CTA dihapus, kartu fitur landing dibuat hierarkis tanpa ikon generik, section 3 langkah dihapus, font UI tanpa Inter, shadow panel dihapus (border saja), CTA teks spesifik, glow radial landing dihapus.
- [x] Bonus: `scripts/serve-out.mjs` melayani prefetch payload rute dinamis (fix 404 prefetch di landing).
- Verifikasi: typecheck 0, unit 212 lulus, lint 0 error (14 warning), E2E routes+gallery-editor 15 lulus, build sukses.

## Sesi 31 Des 2026 (lanjutan 6): premium pass batch 1 (collage)
- [x] Checklist premium ditulis di `docs/PREMIUM_CHECKLIST.md` (berlaku untuk semua 117 template).
- [x] `collage/grid`, `collage/bento`, `collage/masonry`: tambah field `caption` (pill kaca di bawah) dan `border` (hairline putih tipis) sebagai finishing premium; default tetap komposisi lama.
- [ ] Sisa batch 1 (collage): accordion, polaroid, filmstrip, photo-strip, editorial-collage, orbit-ring, scrapbook, photo-carousel, triptych, split-duo, swipe-cards, card-stack, flip-deck, photo-tunnel, editorial, carousel-3d, carousel-feed, slide-*.
- Verifikasi: typecheck 0, unit 212 lulus, build sukses, E2E 3 template (grid/bento/masonry) lulus.
## Sesi 31 Des 2026 (lanjutan 5): 2 template iOS premium
- [x] `ios-dynamic-island` (kategori social): Dynamic Island membuka dengan spring jadi live activity (Now Playing / Timer / Call) lalu menutup lagi; field mode, title, subtitle, value, hold.
- [x] `ios-app-open` (kategori social): home screen ? ikon ditekan ? zoom membuka layar aplikasi ? UI app fade in; field appName, headline, subtitle, zoomAt.
- Total menjadi 117 (social 36).
## Sesi 31 Des 2026 (lanjutan 4): 9 template iOS baru (mengganti draf non-Apple)
- [x] 9 draf non-Apple dihapus (pixel-stretch, text-morph, gradient-shine, text-scramble, glitch-text, ui-match-cut, ig-tag-bubble, stamp-photo, wigglegram) karena tidak sesuai bahasa desain Apple.
- [x] 9 template iOS baru (kategori `social`): `ios-spotlight` (Spotlight search + hasil app), `ios-weather` (aplikasi Cuaca + kartu prakiraan per jam), `ios-notes` (Notes app: judul, tanggal, isi baris-per-baris), `ios-reminders` (daftar tugas dengan centang), `ios-photos` (grid foto + tab bar), `ios-calculator` (kalkulator gelap, tombol = ditekan), `ios-facetime` (FaceTime masuk), `ios-alarm` (alarm berdering), `ios-wallet` (tumpukan kartu Wallet).
- Total tetap 115 (title 10, social 34, notification 15, collage 25, text-social 9, chart 6, mockup 4, tutorial 4, background 5, chat 3).
- Verifikasi: typecheck 0; unit 212 lulus (audit no-op 115 template); build sukses; screenshot 9 template baru dicek visual (iOS look).
## Sesi 31 Des 2026 (lanjutan 3): opsi tanpa HP (element only) + green screen di semua template
- [x] **Background green screen global**: opsi baru `bg: "green"` (Green screen #00B140) di BASE_SCHEMA; `drawBackground` di `src/engine/engine.ts` mengisi #00b140 (juga tetap bisa `transparent` untuk alpha / solid warna custom).
- [x] **Opsi `screen` di template Apple**: `ios-call-banner`, `ios-alert`, `ios-control-center`, `ios-music-player`, `ios-share-sheet`, `ios-widget`, `ios-incoming-call` ? pilih "Full screen (wallpaper)" atau "... only (no phone)". Mode bare tidak menggambar wallpaper/status bar/home indicator, elemen inti (banner/alert/tile/player/sheet/widget/call UI) tampil sendirian di atas latar yang dipilih (transparent untuk alpha, green untuk keying).
- Verifikasi: typecheck 0; unit 16 file/212 test lulus; full E2E 133 lulus; screenshot bare+green/transparent dicek visual.
## Sesi 31 Des 2026 (lanjutan 2): full English, green screen angka, carousel custom
- [x] **Full English**: seluruh UI (landing, galeri, editor, panel kontrol, field control, export dialog, Studio, /check, toast, pesan error engine/preset/media) diterjemahkan ke bahasa Inggris; metadata template (nama, deskripsi, label field, opsi select, placeholder, help), kategori, grup field (Content/Style/Motion/Transform/Format), serta teks contoh/default dan label kanvas di dalam template juga diterjemahkan (via bulk translate + koreksi manual). Test E2E yang meng-assert teks lama ikut diperbarui.
- [x] **Template green screen angka** (`text-social/green-counter-digits`): angka bergulir odometer di atas chroma `#00B140`, tanpa label/garis; field from, to, separator, speed, chroma, bg (solid/transparent).
- [x] **Carousel custom** (`collage/photo-carousel`): field `moves` (urutan transisi per slide: left/right/up/down/zoom/fade) dan `holds` (jeda tiap foto dalam detik, dipisah koma; kosong = bagi rata dari Duration), `transDur`; total durasi mengikuti daftar holds.
- [x] Hitungan 102 ? **104** (`text-social` 8?9, `collage` 24?25) di registry/determinism/template-audit/collage/gallery-editor/check/templates.spec, layout.tsx, README.
- Verifikasi: typecheck exit 0; lint 0 error (13 warning lama); unit 16 file / 212 test lulus (audit no-op 104 template); build 109 halaman (104 template + `/` + `/templates` + `/studio` + `/check`); full E2E **133 lulus** (2,7 mnt) termasuk 104 template + export PNG, Studio, export nyata, unggah kolase, rute, font, check. Screenshot 3 fase template baru (green-counter-digits, photo-carousel) bersih.
- **Audit visual penuh (104 template + UI)**: 25 contact sheet (312 screenshot 3 fase) + screenshot UI desktop/mobile (landing, galeri, editor, Studio, /check; tanpa overflow di 390?844). Temuan sisa teks Indonesia di kanvas setelah terjemahan diperbaiki: tombol `ios-alert` (Nanti/Perbarui), label aplikasi `Order` -> `Messages`, `Bagikan` -> `Share`, `suka/komentar/Mengikuti`, `Foto N` -> `Photo N`, `N foto` -> `N photos`, `BAB` -> `CHAPTER`, `EKSKLUSIF` -> `EXCLUSIVE`, `HEMAT50` -> `SAVE50`, `sederhana` -> `simple`, `Merkurius/Bumi` -> `Mercury/Earth`, `Kenangan/Sorotan` -> `Memories/Highlights`, `12,4 rb` -> `12.4k`, caption `carousel-feed` (newline rusak) diperbaiki, fallback `dynamic-caption`/`match-cut-book`, pesan validasi foto, `#konten` -> `#content`; UI: pemisah `?` di landing jadi `?`/`?`, `Gratis` -> `Free`, `font lokal`/`file diunggah` -> English, `Lihat semua` -> `See all`, `Transparan` -> `Transparent`, `{n} template` -> plural, /check (`siap` -> ready, `didukung` -> supported, `Aktif` -> On, `Ikon Lucide` -> Lucide icons, dst), `Export lagi` -> Export again, aria-label foto. Setelah perbaikan: typecheck 0, lint 0 error (13 warning lama), full E2E 133 lulus, screenshot ulang bersih.
- Referensi: situs yang dikirim (jitter.video/templates, javii.tools, effectsnap.com, animos.app/editor, zlabz.io) sudah dicek daftar fiturnya (llms.txt Jitter, daftar tool javii.tools: PopLab chroma-key counter, dump/carousel templates, dll) dan dipakai sebagai arah fitur baru.
## Sesi 31 Des 2026 (lanjutan): landing page, 10 template baru (Apple + kolase), galeri di /templates/
- [x] **Landing page di `/`**: `src/components/LandingPage.tsx` — hero dengan 2 CTA + pratinjau template, statistik (102 template, 10 kategori, 19 font, 0 unggahan), 6 kartu fitur, showcase 10 template (TemplateThumb), 3 langkah, CTA penutup, footer. Tautan lama `/?template=<id>` tetap dialihkan ke `/template/<id>/`; id tidak dikenal diarahkan ke `/templates/`.
- [x] **Galeri pindah ke `/templates/`**: `src/app/templates/page.tsx`; `closeToGalleryRoute()` mendorong `/templates/`; tombol `check-back` dan tombol Galeri Studio ikut; logo brand menuju `/`. Test rute diperbarui + test landing CTA (17 test).
- [x] **6 template Apple-style baru** (kategori `notification`): `ios-call-banner` (banner panggilan turun dari Dynamic Island), `ios-alert` (dialog alert iOS), `ios-control-center` (Pusat Kontrol: blok konektivitas, kartu musik, slider kecerahan/volume, tombol cepat), `ios-music-player` (Now Playing), `ios-share-sheet` (AirDrop + ikon aplikasi + daftar aksi), `ios-widget` (layar beranda: widget cuaca + kalender, grid ikon, dock).
- [x] **4 template kolase baru** (kategori `collage`): `masonry` (3 kolom masonry), `photo-strip` (strip foto booth 3–5 foto), `accordion` (panel bergantian melebar), `reel` (reel 9:16 layar penuh + rail suka/komentar).
- [x] **Hitungan 92 → 102**: `notification` 7→13, `collage` 20→24; diperbarui di `registry.test.ts`, `determinism.test.ts`, `template-audit.test.ts`, `collage.test.ts`, `gallery-editor.spec.ts`, `check.spec.ts`, `templates.spec.ts`, `layout.tsx`, `README.md`.
- Verifikasi: typecheck exit 0; lint 0 error (13 warning lama); unit 16 file / 212 test lulus (audit no-op 102 template); build 109 halaman (102 template + `/` + `/templates` + `/studio` + `/check`); full E2E **130 lulus** (2,7 mnt) termasuk 102 template + export PNG; test landing mobile 390×844 tanpa overflow + CTA landing ditambahkan (`routes.spec.ts` 9 lulus); visual 10 template baru (screenshot 3 fase) bersih; landing desktop & mobile bersih.
## Sesi 31 Des 2026 (rencana disetujui: fix text-reveal, audit 92 template + semua opsi, UI iOS/HIG, route per template, font lokal, ZLabz match cut, QA akhir + security)
- [x] **Fix `text-social/text-reveal`**: jadwal reveal dipusatkan di `revealSchedule()`; unit test `text-reveal.test.ts` (3 test).
- [x] **Font lokal**: 19 font offline `@fontsource` dimuat di `layout.tsx`; `src/engine/fonts.ts` (`FONT_OPTIONS`, `fontStackFor`, `withActiveFont`); override global `RenderFrameOptions.fontId` diteruskan lewat `draw.ts`, `engine.ts`, `editorStore.ts`, `TemplateStage.tsx`, `EditorView.tsx`, `ControlPanel.tsx` (default "Ikuti template"); urutan emoji sistem tetap sebelum `Noto Color Emoji`. Unit test `fonts.test.ts` (7 test).
- [x] **Route per template**: `/template/<id>/` statis untuk 92 template (`src/app/template/[id]/page.tsx`, `generateStaticParams`, `dynamicParams=false`, `trailingSlash:true`); `AppShell` memegang URL sebagai sumber kebenaran (`src/lib/navigation.ts`, event `well:navigate` + `popstate`, `pushState`/`replaceState`); `/?template=` dialihkan dengan `replaceState`; tombol Back kembali ke template sebelumnya lalu galeri. E2E `routes.spec.ts` (7 test) + `fonts.spec.ts` (2 test) lulus.
- [x] **Audit 92 template**: 0 error schema, 0 error render, 0 opsi select no-op (test permanen `template-audit.test.ts`); audit field non-select 1.734 field, `showReactions`/`showSeen` terverifikasi false positive.
- [x] **Semantik field**: `ParamField.visibleWhen` + `isFieldVisible` (base `bg1`/`bg2`/`enterDur`, `carousel-feed.radius` saat `bleed=false`, `green-counter`/`green-counter-pop` `bg1` saat `bg=solid`, `bg2` diomit); `omitFields` + `photoFields(...omit)` membersihkan field yang tidak pernah dipakai (38 template tanpa `color`, 12 tanpa `fontSize`, dll); test invariant `omitFields` + `visibleWhen` ditambahkan.
- [x] **Match cut ZLabz**: `_shared/match-cut.ts` ditulis ulang (palet koran Color/Faded/B&W/Noir/Sepia/Print, buku Old book/Ink/Lines/Photocopy, marker Stabilo/Blok/Hand drawn, tekstur kertas, `flowPhraseColumns`/`drawColumnFlow`); `match-cut-news` (koran 4 kolom + kicker + foto + subjudul + footer) dan `match-cut-book` (2 kolom + bab + nomor halaman) dirombak; hard cut ke frasa kinetik + marker swipe. Unit test `match-cut.test.ts` (8 test).
- [x] **Unit suite 31 Des**: 16 file, 212 test lulus (`typecheck` exit 0). `match-cut.test.ts` 8, `template-audit.test.ts` 6, `registry.test.ts` 16, `determinism.test.ts` 10.
- [x] **UI iOS/HIG** (aplikasi + template generik + mockup platform): aplikasi memakai token HIG (`globals.css` light default + dark via `prefers-color-scheme`; semua komponen pindah ke token semantik; `layout.tsx` themeColor light/dark). Template: `_shared/ios-kit.ts` (palet sistem iOS, kartu, pil, warna chart), `engine/theme.ts` + `schema.ts` default `light` (surface #fff, grouped #f2f2f7, label #1c1c1e), 39 template di-flip ke `style: light`, `_shared/design-kit.ts` (frame HP ala iPhone: titanium, Dynamic Island, home indicator; browser frame), `_shared/chat.ts` (palet iOS: header material, grey bubbles, input pill), `social/wa-chat` (header light material + ikon hijau), mockup IG/X/YouTube/TikTok memakai tema terang (iOS) via default light.
- [x] **QA akhir 31 Des**: `typecheck` exit 0; `lint` 0 error (13 warning lama); unit 16 file / 212 test lulus; `build` sukses (98 halaman, 92 route template); full E2E **119 lulus** (2.6 mnt) termasuk 92 template + export PNG; screenshot 3 fase 92 template (276 file) + contact sheet per kategori di `test-results/contact/` diaudit visual - semua bersih di tema terang/iOS; security review (security-audit, guidance): tidak ada temuan (tanpa innerHTML/eval, server statis anti path-traversal + GET/HEAD, preset di-sanitize per schema, teks pengguna hanya ke canvas). `templates.spec.ts` disesuaikan memakai `duration` saat template meng-omit `fontSize` (bukan melonggarkan assertion).
- Catatan: angka 92 tetap; `carousel-feed` tetap satu-satunya `exportKind:"feed"` dengan rasio `["4:5","1:1"]`.
- Selesai: mojibake di `src/` bersih (hanya tanda kali yang sah). Catatan lama (sudah tidak berlaku): teks mojibake lama (`�?"`, `�+'`) di beberapa deskripsi/placeholder template dan `PROGRESS.md` akan dirapikan saat pass UI/template.

## Ringkasan verifikasi akhir (dijalankan dari folder `SOURCE CODE/`, 30 Des 2026)
- `npm run lint` → exit 0 (13 warning `no-unused-vars` lama di file non-batch, 0 error; tidak ada warning di template/helper baru)
- `npm run typecheck` → exit 0
- `npm test` → 12 file, 186 test lulus (168 test sesi kolase + 5 test `chat.test.ts` + 13 test `counter-motion.test.ts`)
- `npm run build` → exit 0 (static export ke `out/`, route `/`, `/studio`, `/check`, `/icon.png`, `/_not-found`)
- `npm run test:e2e` (Chromium Playwright, 2 worker, server `127.0.0.1:4871`) → **110 lulus, 0 gagal, 0 flaky** (93 test template termasuk cek registry, 6 galeri & editor, 4 export, 3 Studio, 2 `/check`, 2 unggah kolase)
- Audit integritas kode sesi kolase (30 Des 2026): 170 file dicek (162 TS/TSX di-parse dengan TypeScript API), 0 masalah; semua file berakhir newline, tanpa U+FFFD, tidak ada file kosong/terpotong.
- Registry: 92 template, 10 kategori, 20 kolase, `validateRegistry()` = `[]`.
- Screenshot QA visual: 92 template × 3 fase (276 file di `test-results/screenshots/`); 16 template baru + 2 template yang diperbaiki (`counter`, `whatsapp-style`) diperiksa lewat contact sheet start/mid/end + frame penuh, ditambah frame zoom pra-cut `match-cut-news`/`match-cut-book` dan beberapa frame waktu `counter`/`green-counter`/`yt-like-counter`/`x-repost`. Fase awal = frame t=0 (latar saja untuk template beranimasi masuk), fase tengah & akhir menampilkan konten. Dua hal yang tampak "terpotong" adalah disengaja: digit odometer yang sedang bergulir terklip rapi di jendela roda (frame akhir selalu angka utuh), dan pil label live `ticker-tape` menempel solid di atas strip. Selain itu tidak ada teks terpotong/tumpang tindih.
- Lokasi: seluruh aplikasi di subfolder `SOURCE CODE/` (lihat bagian "Lokasi & repo"). Root workspace hanya menyimpan brief asli (`AGENTS.md`, `BAHAN.md`, `PRD.md`, `STUDIO.md`, `TEMPLATES.md`, `SKILL-WORKFLOW.md`), `.opencode/`, `logo.png`, `favicon.png`, dan `.gitignore` root.

## Pekerjaan terbaru (30 Des 2026): 16 template baru, fix hitung counter, fix waktu WhatsApp
- [x] **Bug waktu chat WhatsApp** (`src/templates/_shared/chat.ts`): waktu + centang menimpa teks/emoji/foto karena tidak ada baris yang dipesan. Ditambahkan fungsi murni `chatBubbleBox` (kotak gelembung + baris meta + lebar minimum) dan `measureBubble` menerima `metaW`/`metaSize`; meta digambar di baris yang sudah dipesan. Hanya `variant === "whatsapp"` yang berubah. Regression test: `tests/unit/chat.test.ts` (5 test).
- [x] **Bug hitung `text-social/counter`**: `Math.round` per digit saat diam membuat angka salah (`12480` → `12·580`, `1999` → `2.000`), pemisah ribuan salah posisi, dan snap di akhir membuat lompatan. Ditulis ulang memakai `_shared/counter-motion.ts` (`counterSlots`, `counterValueAt`, `counterDigit` roda odometer mekanis) + `_shared/counter-ui.ts` (`drawCounterNumber`), easing `ease-out`, lebar auto-fit, jendela roda setinggi ±1.02× font; angka mendarat tepat di target. Regression test: `tests/unit/counter-motion.test.ts` (13 test).
- [x] **Green screen counter** (2 template): `text-social/green-counter` (polos: angka putih outline hijau tua, label, prefix/suffix, garis aksen) dan `text-social/green-counter-pop` (sinar berputar, pil label kuning, confetti, pantulan). Latar `bg: "solid"` `#00B140` default, field `chroma` (default `#00B140`) mengganti warna; `_shared/green-counter.ts` (`paintGreenScreen`, `greenChroma`, `layoutGreenNumber`, `outlinedLabel`). Latar selalu solid penuh kecuali `bg` diset `transparent`.
- [x] **Match cut koran & buku** (2 template): `title/match-cut-news` dan `title/match-cut-book` memakai `_shared/match-cut.ts` (`layoutPhrase`, `fitPhrase`, `drawPhrase`, `cutSettle`). Halaman koran/buku digambar langsung, kamera zoom ke frasa `highlight` yang ditandai, lalu hard cut (`cutAt = max(0.5, min(avail*0.5, 2.1))`) ke teks layar penuh. Semua kata bisa diubah lewat field.
- [x] **12 template campuran**: `title/chapter-card`, `title/question-reveal`, `title/promo-flash`, `notification/toast-alert`, `notification/follower-alert`, `notification/order-ticket`, `social/ig-story-share`, `social/yt-like-counter`, `social/x-repost`, `text-social/dynamic-caption`, `text-social/ticker-tape`, `chart/area-chart`. Detail ada di `docs/NEW_TEMPLATES_92.md`.
- [x] **Kategori & registry**: `title` 5→10, `notification` 4→7, `social` 22→25, `text-social` 4→8, `chart` 5→6; total 76→**92 template**. `carousel-feed` tetap satu-satunya `exportKind: "feed"` dengan rasio `["4:5","1:1"]`.
- [x] **Test**: `tests/unit/chat.test.ts` (+5), `tests/unit/counter-motion.test.ts` (+13), `registry.test.ts` (92 total, kategori & `REQUIRED_IDS`), `determinism.test.ts` (92), `templates.spec.ts`/`gallery-editor.spec.ts`/`check.spec.ts` (76→92). Total unit 186 test/12 file; E2E 110 lulus.
- Keputusan: odometer memakai roda digit mekanis penuh (semua tempat bergulir saat carry) karena paling "mulus" dan angka selalu konsisten; `x-repost` memakai rasio 1.12, `yt-like-counter` 1.18; `ig-story-share` 9:16; `green-counter` memaksa latar solid meski tema diganti agar siap di-key.
- Catatan/batasan: export alpha (`forceTransparent`) untuk template green screen masih mendapat lapisan hijau bila `params.bg` bukan `transparent` (RenderContext belum punya flag transparan); `docs/NEW_TEMPLATES_92.md` mencatat detailnya.

## Pekerjaan sebelumnya (29–30 Des 2026): 12 template kolase, branding WELL, UI Glisse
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

## Template (92/92) — semua lulus E2E buka → ubah parameter → screenshot 3 fase → export PNG

### Chat (3/3)
- [x] `chat/dm-sosmed` (DM sosmed)
- [x] `chat/imessage-style` (iMessage-style)
- [x] `chat/whatsapp-style` (WhatsApp-style)

### Notifikasi (7/7)
- [x] `notification/banner`
- [x] `notification/bertumpuk`
- [x] `notification/incoming-call`
- [x] `notification/now-playing`
- [x] `notification/toast-alert` (toast bawah ala Android, bilah hitung mundur, tombol aksi)
- [x] `notification/follower-alert` (kartu turun dari atas, avatar + lencana plus, tombol ikuti balik)
- [x] `notification/order-ticket` (tiket perforasi, nomor pesanan, total, pil status)

### Teks & sosmed (8/8)
- [x] `text-social/lower-third`
- [x] `text-social/text-reveal`
- [x] `text-social/follow-subscribe`
- [x] `text-social/counter` (diperbaiki: odometer mulus, angka & pemisah benar, mendarat tepat di target)
- [x] `text-social/green-counter` (green screen polos, chroma `#00B140`, `from`/`to`/`prefix`/`suffix`/`separator`/`speed`/`chroma`)
- [x] `text-social/green-counter-pop` (green screen + sinar, pil kuning, confetti)
- [x] `text-social/dynamic-caption` (chip kata muncul satu per satu, sorot kata aktif + kata kunci, bilah progres)
- [x] `text-social/ticker-tape` (1–4 strip berjalan miring dua arah, label live berdenyut)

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

### Chart (6/6)
- [x] `chart/bar-chart`
- [x] `chart/line-chart`
- [x] `chart/area-chart` (area gradient, scan line, titik data memantul, pil puncak)
- [x] `chart/donut-chart`
- [x] `chart/candlestick-chart`
- [x] `chart/progress-ring`

### Mockup (4/4)
- [x] `mockup/phone-mockup`
- [x] `mockup/laptop-mockup`
- [x] `mockup/browser-mockup`
- [x] `mockup/card-3d`

### Judul (10/10)
- [x] `title/kinetic-typography`
- [x] `title/quote-card`
- [x] `title/countdown`
- [x] `title/year-change`
- [x] `title/end-credits`
- [x] `title/chapter-card` (nomor bayangan, reveal bermask, label bab, garis aksen)
- [x] `title/question-reveal` (pilihan A–D, jawaban benar disapu aksen + centang)
- [x] `title/promo-flash` (pita miring, nilai diskon memantul, kupon putus-putus)
- [x] `title/match-cut-news` (halaman koran → zoom kata highlight → match cut teks layar penuh)
- [x] `title/match-cut-book` (halaman buku serif → zoom kata highlight → match cut teks layar penuh)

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

### Sosmed (25/25)
- [x] `social/ig-profile-card`
- [x] `social/ig-follow`
- [x] `social/ig-comment`
- [x] `social/ig-story`
- [x] `social/ig-story-share` (story 9:16, foto, stiker repost, pil mention, kolom balasan)
- [x] `social/ig-post-popup`
- [x] `social/ig-dm`
- [x] `social/ios-chat`
- [x] `social/ios-notification`
- [x] `social/ios-incoming-call`
- [x] `social/yt-subscribe`
- [x] `social/yt-channel-card`
- [x] `social/yt-comment`
- [x] `social/yt-progress-chapter`
- [x] `social/yt-like-counter` (pil Suka/Tidak suka/Bagikan, klik kursor, odometer)
- [x] `social/x-post-card`
- [x] `social/x-profile-card`
- [x] `social/x-follow`
- [x] `social/x-repost` (post X, klik repost berputar + chip +1, total repost odometer)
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
- [x] Unit (186 test, 12 file): easing, spring, chart-utils, audio, layout kolase + batas jumlah foto, gerak/tata letak kolase baru (`collage-motion.test.ts`, 37 test termasuk uji caption scrapbook tidak tertutup), preset, timeline (termasuk batas 180 dtk), registry (14 test, 92 total), determinisme render (92 template), `chat.test.ts` (5 test: kotak gelembung WhatsApp memesan baris meta), `counter-motion.test.ts` (13 test: slot digit, nilai target, roda odometer, 12480 → "12.480", 1999 → "1.999", naik/turun monoton, tanpa lompatan akhir)
- [x] E2E template: 92 template dibuka, parameter diubah, screenshot awal/tengah/akhir, export PNG diperiksa (hash berubah di fase tengah) + cek registry
- [x] E2E galeri/editor: 92 template, kategori, pencarian, kosong; buka/kembali; ubah parameter, undo/redo, reset, Space, preset simpan/buka/error, preset lintas template; Buka di Studio; mobile tanpa overflow; logo WELL termuat dan favicon terpasang
- [x] E2E unggah kolase (`collage-upload.spec.ts`): `slide-left` menerima multi-upload 4→6, drag-drop, urutkan ulang, zoom/pan, replace per foto, export PNG 1920×1080 `well-slide-left.png`; `scrapbook` menolak foto ke-7 dan tetap bisa hapus
- [x] E2E export nyata: ZIP PNG transparan, WebM VP9 alpha (decode + piksel kosong transparan), MP4 H.264 (verifikasi ffprobe/ffmpeg), JPG, unduh ulang; batal export; `carousel-feed` ZIP PNG & JPG semua slide + still slide aktif; batas 60 dtk
- [x] E2E Studio: impor video+audio, template, teks, transform+keyframe, timeline, export MP4 ber-audio & ZIP PNG transparan (cek durasi/posisi/audio); teks saja → PNG & JPG; drag-drop gambar, tolak `.txt`, hapus aset
- [x] E2E `/check`: diagnostik dan mobile
- [x] QA visual awal/tengah/akhir 92 template (contact sheet) dan perbaikan temuan; 12 template kolase baru diperiksa ulang setelah perbaikan scrapbook/card-stack/split-duo; 16 template baru + `counter` + `whatsapp-style` diperiksa ulang lewat contact sheet + frame penuh + frame zoom pra-cut match cut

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
- **Waktu + centang WhatsApp menimpa teks/emoji/foto**: gelembung `whatsapp` tidak memesan baris untuk metadata. Diperbaiki di `_shared/chat.ts` dengan `chatBubbleBox` (baris meta + lebar minimum) dan `measureBubble(metaW, metaSize)`; regression test `tests/unit/chat.test.ts` (5 test: baris meta di bawah teks, lebar minimum untuk jam + centang, bubble tanpa meta tetap ringkas, tinggi foto + teks + meta, lebar tidak melebihi maksimum).
- **Penghitung tidak mulus/meleset** (`text-social/counter`): `Math.round` per tempat saat diam menghasilkan digit salah (`12480` → `12·580`, `1999` → `2.000`), pemisah ribuan bergeser, snap akhir melompat. Diperbaiki dengan `counter-motion.ts` + `counter-ui.ts` (slot tetap, pemisah tiap 3 dari kanan, nilai interpolasi target bulat, roda odometer mekanis, easing `ease-out`); regression test `tests/unit/counter-motion.test.ts` (13 test).
- Odometer versi awal memakai jendela klip 1.3× font sehingga digit yang bergulir tampak melayang jauh dari garis dan terlihat membesar → jendela dirapatkan ke 1.02× font dan `pop`/warna digit masuk dihapus di `yt-like-counter`/`x-repost`; digit kini bergulir rapi di dalam baris.
- `match-cut-news`: teks isi default masih berisi instruksi meta ("Tulis kalimat pendukung di sini…") yang ikut terlihat di halaman koran → diganti contoh berita biasa yang enak dibaca.
- `ticker-tape`: label live sengaja dipasang sebagai pil solid di atas strip (gaya bug siaran); tidak dianggap tumpang tindih karena pil menutup penuh teks di belakangnya.
- Hitungan test setelah penambahan 16 template → diperbarui ke 92/186/110 (registry, determinisme, `gallery-editor`, `check`, `templates.spec`).

## Artefak test
- `test-results/screenshots/<id>-{start,mid,end}.png` (92 template, 276 file)
- `test-results/exports/` (108 file: PNG tiap template, ZIP/WebM/MP4/JPG dari test export nyata)
- `test-results/studio/` (6 file, artefak E2E Studio)
- `contact-collage-new-{1,2}.png` (contact sheet sesi kolase)
- Log E2E terakhir: `.tmp/e2e-full.log` (dibersihkan saat hygiene akhir; ringkasan: `110 passed (4.3m)`)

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
- **Green screen + export alpha (`forceTransparent`)** — `green-counter`/`green-counter-pop` melukis latar chroma penuh selama `params.bg` bukan `transparent`; export WebM alpha/ZIP PNG transparan untuk template ini tetap berisi lapisan hijau (belum ada flag transparan di `RenderContext`). Untuk keying pakai latar hijau; untuk alpha set `bg` ke transparan.
- **Keying di software video (OBS/Premiere/CapCut)** — tidak diuji; yang diverifikasi hanya bahwa latar solid seragam `#00B140` (atau `chroma` pilihan) dan semua konten berada di depan.
- **16 template baru di rasio selain default** — screenshot E2E diambil pada kanvas 16:9 (default tiap template); tata letak mengikuti `openScene`/`chartFrame` yang menyesuaikan tinggi, tetapi belum diperiksa satu per satu di 1:1, 4:5, 9:16, 21:9.
- **Mid-roll odometer di screenshot** — digit yang sedang bergulir tampak terpotong rapi oleh jendela roda (disengaja, seperti odometer mekanis); frame akhir selalu angka target utuh.

## Server & port
- Port terlarang tidak pernah dipakai: 3000, 5555, 8000, 8080, 8090, 8443, 9999.
- Dev server memakai 4870 (tidak dijalankan pada sesi final 30 Des 2026).
- E2E memakai 4871 (Playwright `webServer` start/stop sendiri per run, `reuseExistingServer: false`; dua run: filter 18 template lalu full suite 110 test).
- Pemeriksaan visual manual sesi ini memakai server static sementara di 4871 (PID 20908, child 20536) dan sudah dihentikan dengan `taskkill /PID 20908 /T /F`; setelah penghentian port 4871 tidak LISTENING.
- Verifikasi akhir 30 Des 2026 setelah E2E final dan pembersihan `.tmp`: `netstat -ano | findstr ":4870 :4871 :4893"` tidak mengembalikan baris LISTENING; tidak ada proses `node.exe` dengan command line `serve-out`, `playwright`, `next dev`, atau `next-server` yang tersisa (yang tersisa hanya proses lain milik mesin: `node server.js`, `meshcentral`, tidak disentuh). Tidak ada proses Chrome/Chromium dengan command line yang merujuk workspace/playwright.
- Isi `SOURCE CODE/.tmp/` sudah dibersihkan (0 item). `test-results/` berisi artefak sah: `screenshots/` (276 PNG), `exports/` (108 file), `studio/` (6 file), `playwright/`, dan `contact-collage-new-{1,2}.png`.
