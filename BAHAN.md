# BAHAN.md: siapkan dan verifikasi SEMUA ini sebelum menulis fitur

## Paket (npm, versi dikunci di package-lock)
| Paket | Untuk | Lisensi |
|---|---|---|
| mediabunny | decode/encode video | MPL-2.0 |
| fflate | ZIP PNG sequence | MIT |
| simple-icons | logo Instagram, YouTube, X, TikTok, WhatsApp, iMessage, Discord, Reddit | CC0 (merek tetap milik pemiliknya) |
| lucide-react | ikon UI | ISC |
| @fontsource-variable/inter | font | OFL-1.1 |
| @fontsource/noto-color-emoji | emoji | OFL-1.1 |
| glisse | komponen UI editor bergaya liquid glass | MIT |
| motion | animasi UI editor saja | MIT |

Glisse dan Motion hanya untuk antarmuka web. Hasil video selalu digambar oleh fungsi `render` di Canvas.

## Skill desain
`npx skills add dickwu/apple-design-skill -a opencode` (pihak ketiga: baca isinya dulu). Pakai sebagai panduan review desain.

## Aturan aset
- Jangan ambil gambar atau logo dari Google Images.
- Logo dari simple-icons, dipakai apa adanya, hanya untuk menunjukkan platform.
- Jangan membundel font SF Pro, emoji Apple, atau ikon aplikasi Apple.
- Foto contoh dan background dibuat sendiri (gradient/procedural).
- Catat semua lisensi di `THIRD_PARTY_NOTICES.md`.

## Gerbang
Semua paket terpasang, font dan logo tampil di satu halaman cek, lalu baru lanjut.
