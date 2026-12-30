# Penambahan 16 Template (total 92) + Perbaikan Penghitung & Chat WhatsApp

Dokumen ini mencatat pekerjaan batch 30 Des 2026: 16 template baru, perbaikan bug waktu chat WhatsApp, dan perbaikan cara angka menghitung di `text-social/counter`.

## Ringkasan kategori

| Kategori | Sebelum | Tambahan | Sesudah |
|---|---|---|---|
| `title` | 5 | 5 | 10 |
| `notification` | 4 | 3 | 7 |
| `social` | 22 | 3 | 25 |
| `text-social` | 4 | 4 | 8 |
| `chart` | 5 | 1 | 6 |
| Kategori lain | 36 | 0 | 36 |
| **Total** | **76** | **16** | **92** |

## 16 template baru

### Judul (`src/templates/title/`)
- `chapter-card` — kartu bab: nomor besar bayangan di belakang, label "BAB 0X", judul huruf besar dengan reveal bermask, garis aksen, subjudul.
- `question-reveal` — kuis pilihan ganda A–D; jawaban benar disapu warna aksen, memantul, dan diberi centang; muncul pembahasan singkat.
- `promo-flash` — pita promo miring warna aksen, nilai diskon memantul, pil kupon putus-putus, percikan bintang.
- `match-cut-news` — halaman koran (masthead, edisi, kicker, judul, isi, foto grayscale, garis kolom) yang kamera-zoom ke frasa `highlight` yang ditandai stabilo, lalu **hard cut** ke teks layar penuh dengan penanda yang sama. Semua kata bisa diganti: `masthead`, `date`, `tag`, `headline`, `highlight`, `body`, `photo`, `cutText`, `cutSub`.
- `match-cut-book` — versi buku bersampul kertas krem + serif: judul buku, bab, nomor halaman, isi paragraf dengan frasa `highlight` bergaris bawah stabilo, lalu match cut ke teks layar penuh. Field: `bookTitle`, `chapter`, `body`, `highlight`, `pageNo`, `cutText`, `cutSub`.

### Notifikasi (`src/templates/notification/`)
- `toast-alert` — toast gaya Android di bawah layar: ikon aplikasi, judul + pesan, tombol aksi, bilah hitung mundur.
- `follower-alert` — kartu notifikasi pengikut baru turun dari atas: avatar berdering, lencana plus memantul, tombol "Ikuti balik".
- `order-ticket` — tiket pesanan dengan perforasi putus-putus: nama toko, status, nomor pesanan, total, pil "Dikonfirmasi".

### Sosmed (`src/templates/social/`)
- `ig-story-share` — story Instagram 9:16 dengan foto, bilah progres cerita, stiker repost "membagikan postinganmu ke cerita", pil mention, kolom balasan.
- `yt-like-counter` — deretan pil YouTube (Suka / Tidak suka / Bagikan); kursor menekan Suka, pil tersapu merah, lalu angka suka bergulir odometer. Field hitung: `from`, `to`, `prefix`, `suffix`, `separator`, `speed`, `note`, `likeDemo`.
- `x-repost` — post X; kursor menekan ikon repost (berputar, berubah hijau, chip "+1", border kartu menyala), lalu total repost bergulir odometer. Field: `from`, `to`, `prefix`, `suffix`, `separator`, `speed`, `note`, `repostDemo`, termasuk `replies`, `reposts`, `likes`, `views`.

### Teks & sosial (`src/templates/text-social/`)
- `green-counter` — **green screen polos**: latar hijau chroma `#00B140` solid penuh, angka putih dengan outline hijau tua bergulir odometer, label, prefix/suffix, garis aksen. Field `chroma` mengganti warna latar (default `#00B140`); latar tetap solid meski tema/gaya diganti, kecuali `bg` diset `transparent`. Field hitung: `from`, `to`, `prefix`, `suffix`, `separator`, `speed`.
- `green-counter-pop` — varian ceria di atas green screen: sinar berputar, pil label kuning, kilau dan ledakan confetti saat angka mendarat. Tetap latar hijau solid, semua konten di depan.
- `dynamic-caption` — caption gaya video pendek: kata muncul satu per satu sebagai chip, kata yang sedang "diucapkan" dan kata kunci (`emphasis`) disorot warna aksen, bilah progres di bawah. `position` center/bottom, `showProgress`.
- `ticker-tape` — 1–4 strip teks berjalan miring bergantian arah dengan warna aksen/bidang/inversi, pemisah percikan, reveal sapuan, dan pil label live berdenyut. Item dipisah `|` atau baris baru (`items`), `rows`, `speed`, `label`.

### Chart (`src/templates/chart/`)
- `area-chart` — grafik area dengan isian gradient, kurva halus, scan line + titik kepala selama menggambar, titik data memantul, denyut halo di titik terakhir, pil puncak (`showPeak`), label sumbu (`showGrid`). Field: `title`, `data`, `labels`, `suffix`.

## Perbaikan bug

### 1. Waktu di chat WhatsApp menimpa teks (`_shared/chat.ts`)
- Akar masalah: gelembung `whatsapp` tidak memesan baris untuk waktu + centang; metadata digambar di ruang yang sama dengan teks/emoji/foto.
- Perbaikan: fungsi murni `chatBubbleBox` menghitung kotak gelembung dengan baris meta khusus + lebar minimum; `measureBubble` menerima `metaW`/`metaSize`; meta digambar di baris yang sudah dipesan. Hanya `variant === "whatsapp"` yang berubah.
- Regression test: `tests/unit/chat.test.ts` (5 test).

### 2. Angka penghitung tidak mulus / meleset (`text-social/counter`)
- Akar masalah: digit dihitung dari `Math.round` per tempat saat diam (mis. `12480` tampil `12·580`, `1999` → `2.000`), pemisah ribuan salah posisi, dan lompatan di akhir karena snap `rawP >= 1`; easing `expo-out` terlalu mendadak.
- Perbaikan: helper murni `_shared/counter-motion.ts` (`counterSlots` — slot digit tetap dari angka maksimum, pemisah tiap 3 dari kanan; `counterValueAt` — interpolasi linier target bulat; `counterDigit` — roda odometer mekanis per tempat) dan `_shared/counter-ui.ts` (`drawCounterNumber`, `counterDigitWidth`, `counterNumberWidth`). `counter` kini memakai easing `ease-out`, lebar auto-fit, dan roda digit bergulir di jendela klip setinggi ±1.02× font (keluar dari atas, masuk dari bawah) sehingga angka mendarat tepat di nilai target.
- Regression test: `tests/unit/counter-motion.test.ts` (13 test).

## Helper bersama baru
- `_shared/counter-motion.ts`, `_shared/counter-ui.ts` — matematika + gambar odometer; dipakai `counter`, `green-counter`, `green-counter-pop`, `yt-like-counter`, `x-repost`.
- `_shared/green-counter.ts` — `DEFAULT_CHROMA`, `greenChroma`, `paintGreenScreen`, `layoutGreenNumber`, `outlinedLabel`.
- `_shared/match-cut.ts` — `layoutPhrase`, `fitPhrase`, `drawPhrase`, `cutSettle` untuk frasa yang di-highlight dan transisi cut.

## Catatan & batasan
- **Green screen + export transparan**: `RenderContext` belum punya flag transparan, jadi export alpha (`forceTransparent`) tetap mendapat lapisan hijau bila `params.bg` bukan `transparent`. Untuk keying, pakai latar hijau dan chroma-key di editor video; untuk background transparan, set field Latar ke transparan.
- **Odometer di screenshot**: digit yang sedang bergulir tampak terpotong rapi oleh jendela roda (habis itu masuk dari bawah). Ini sengaja; di video terbaca seperti odometer mekanis dan frame akhir selalu angka target utuh.
- **Match cut**: `highlight` harus ada di dalam `headline` (koran) / `body` (buku) agar ditandai dan di-zoom. Jika tidak ditemukan, kamera tetap zoom ke tengah blok judul/paragraf tanpa penanda. `cutText` kosong memakai `highlight` (huruf besar) lalu judul sebagai fallback.
- **`carousel-feed`** tetap satu-satunya template `exportKind: "feed"` dengan rasio `["4:5","1:1"]`.
- Semua template baru memakai rasio default 16:9 (kecuali `ig-story-share` 9:16, `yt-like-counter` 1.18, `x-repost` 1.12) dan lulus E2E buka → ubah parameter → screenshot 3 fase → export PNG.

## File test yang diperbarui
- `tests/unit/chat.test.ts` (+5), `tests/unit/counter-motion.test.ts` (+13) — baru.
- `tests/unit/registry.test.ts` (92 total, kategori baru, `REQUIRED_IDS` 92).
- `tests/unit/determinism.test.ts` (92 template).
- `tests/e2e/templates.spec.ts`, `gallery-editor.spec.ts`, `check.spec.ts` (76 → 92).
