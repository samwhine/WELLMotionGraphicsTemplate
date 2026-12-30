# Template Kolase Foto (12 template baru)

Dokumen ini mencatat 12 template kolase yang ditambahkan di kategori `collage` (label "Foto: kolase").
Dengan tambahan ini kategori `collage` berisi 20 template; total registry saat itu menjadi 76 template (kini 92 setelah batch berikutnya).
Semua template memakai `photoFields(...)` dari `src/templates/_shared/collage-layout.ts` sehingga
mendukung unggah multi-foto, drag-drop, replace per foto, urutkan ulang, zoom/pan, transisi foto,
Ken Burns, jarak, radius, dan jeda antar foto dengan perilaku yang sama seperti template kolase lama.

## Daftar template

| id | Nama | Foto | Parameter khusus (default) | Gerak |
|---|---|---|---|---|
| `collage/slide-left` | Slide kiri | 2–10 | `title` ("Momen kita"), `hold` 0.95 dtk, `transDur` 0.55 dtk, `frame` true | Foto keluar ke kiri, berikutnya masuk dari kanan |
| `collage/slide-right` | Slide kanan | 2–10 | sama dengan `slide-left` | Foto keluar ke kanan, berikutnya masuk dari kiri |
| `collage/slide-up` | Slide naik | 2–10 | sama dengan `slide-left` | Foto keluar ke atas, berikutnya masuk dari bawah |
| `collage/slide-down` | Slide turun | 2–10 | sama dengan `slide-left` | Foto keluar ke bawah, berikutnya masuk dari atas |
| `collage/card-stack` | Tumpukan kartu | 2–10 | `title`, `captions` (5 baris), `hold` 0.85, `transDur` 0.45, `showDots` true | Kartu depan digeser keluar, tumpukan di belakang maju ke depan |
| `collage/flip-deck` | Kartu flip | 2–10 | `title`, `hold` 0.95, `transDur` 0.6, `showDots` true | Kartu berputar 3D pada sumbu vertikal untuk membuka foto berikutnya |
| `collage/photo-tunnel` | Terowongan foto | 2–10 | `title`, `tempo` 0.85, `lanes` 4, `showRings` true | Foto terbang dari titik jauh, membesar, lalu melewati kamera |
| `collage/split-duo` | Dua panel | 2–10 | `title`, `slant` 10°, `hold` 1.05, `transDur` 0.5, `showBadges` true | Dua panel miring kiri-kanan bergantian ganti foto |
| `collage/triptych` | Triptych | 3–10 | `title`, `subtitle`, `hold` 0.9, `transDur` 0.55 | Tiga panel vertikal; foto bergeser naik dari kolom ke kolom dengan jeda |
| `collage/orbit-ring` | Orbit | 2–10 | `title`, `speed` 1, `orbitRadius` 100 | Foto mengorbit di elips; yang di depan lebih besar dan menutupi yang di belakang |
| `collage/editorial-collage` | Editorial | 3–5 | `title`, `subtitle`, `tilt` 4° | Satu foto besar dengan judul, ditemani 2–4 foto kecil miring yang muncul bergantian |
| `collage/scrapbook` | Scrapbook | 2–6 | `title`, `captions` (5 baris), `sticker` (✨) | Polaroid miring bertumpuk di kertas berbintik dengan selotip washi dan caption |

Semua template juga menerima field umum dari `defineTemplate` (gaya Light/Dark/Glass, accent, warna teks,
ukuran font, latar, enter/exit, efek, durasi, rasio, fps). Keempat template slide memakai satu pabrik kode
`_shared/collage-slide.ts` agar perilakunya identik dan hanya arah geraknya yang berbeda.

## Helper bersama: `src/templates/_shared/collage-motion.ts`

Fungsi murni (tanpa React, tanpa state, tanpa `Math.random`) yang dipakai template dan diuji unit:

| Fungsi | Kegunaan |
|---|---|
| `wrapIndex(i, n)` | Indeks modulo yang aman untuk nilai negatif |
| `trackStep(local, n, hold, trans)` | Timeline satu lajur: tahan tiap foto lalu transisi ke berikutnya, berhenti di foto terakhir (`p === 1` berarti sudah tenang) |
| `loopStep(local, hold, trans)` | Timeline berulang untuk template yang memutar terus (kartu, tunnel, orbit) |
| `slideOffset(dir, p, spanX, spanY)` | Offset ternormalisasi untuk slide 4 arah |
| `flipAngle(p)`, `flipScaleX(angle)` | Sudut dan skala horizontal kartu yang berputar |
| `tunnelScale(p)`, `tunnelAlpha(p)`, `tunnelItems(local, step, count, lanes, lifeFactor)` | Skala/alpha/daftar foto aktif di terowongan |
| `splitDuoGeometry(x, y, w, h, slantDeg, gap)`, `duoState(local, hold, trans, leftCount, rightCount)` | Posisi panel miring dan status ganti foto tiap panel |
| `orbitPlacements(...)` | Posisi/kedalaman tiap foto di elips orbit |
| `editorialLayout(count, x, y, w, h, tiltDeg, gap)` | Bidang foto besar dan kartu kecil untuk editorial (3–5 foto) |
| `scrapbookPlacements(n, area)` | Posisi polaroid untuk scrapbook (2–6 foto) |
| `scrapbookMetrics(w, h)` | Proporsi kartu polaroid (lebar, tinggi, padding, tinggi caption) dari ukuran bidang |

### Aturan tata letak scrapbook

- Bidang lanskap (16:9): tabel sebar `SCRAPBOOK_TABLE` yang ditulis tangan; setiap kartu digambar
  berurutan sehingga kartu berikutnya hanya menumpuk area foto/selotip kartu sebelumnya, tidak pernah
  menutupi strip caption.
- Bidang potret/persegi (9:16, 4:5, 1:1): kartu disusun dalam maksimal tiga baris bertingkat, digambar
  dari baris bawah ke atas dengan alasan yang sama.
- `scrapbookMetrics` dipakai bersama oleh template dan unit test supaya geometri yang diuji sama dengan
  yang digambar.

## Catatan font emoji

Canvas Chromium di mesin ini tidak menggambar glyph dari subset `@fontsource/noto-color-emoji` (font
termuat tetapi kosong saat digambar ke canvas). Karena itu urutan font emoji di `src/engine/draw.ts`
(`FONT`), `_shared/social-kit.ts`, `_shared/chat.ts`, dan stiker scrapbook menaruh font emoji sistem
(`Segoe UI Emoji`, `Apple Color Emoji`) sebelum `Noto Color Emoji`, dengan `sans-serif` sebagai cadangan.
Di Windows stiker ✨ tampil berwarna; di platform tanpa font emoji berwarna, emoji jatuh ke Noto.

## Test

- `tests/unit/collage-motion.test.ts` (37 test): semua helper di atas, termasuk uji geometri bahwa
  caption tiap polaroid tidak tertutup kartu lain dan semua kartu muat di bidang untuk 16:9, 1:1, 4:5,
  dan 9:16 dengan 2–6 foto.
- `tests/unit/collage.test.ts`, `registry.test.ts`, `determinism.test.ts`: batas jumlah foto, jumlah
  registry (saat itu 76 template, 20 kolase; kini 92), validasi registry, dan determinisme render.
- `tests/e2e/templates.spec.ts`: ke-12 template dibuka, parameter diubah, screenshot awal/tengah/akhir,
  dan export PNG diperiksa.
- `tests/e2e/collage-upload.spec.ts`: unggah multi-foto, drag-drop, urutkan ulang, replace, zoom/pan,
  export PNG `well-slide-left.png` 1920×1080, dan batas maksimal 6 foto scrapbook.
