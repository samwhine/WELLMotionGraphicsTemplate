# TEMPLATES.md: spesifikasi template dan arah visual

## Arah visual
- Bersih dan lega: satu fokus per frame, spacing kelipatan 8, radius besar dan konsisten.
- Font Inter; judul tracking rapat, maksimal dua bobot per template.
- Warna netral dengan satu aksen. Bayangan lembut dan berlapis.
- Glass: blur background, highlight tipis di tepi, sedikit pembiasan. Harus tetap terbaca di background terang dan gelap. Di export transparan, glass tidak bisa mem-blur footage di editor: sediakan mode solid/semi-transparan dan beri keterangan di UI.
- Gerak: spring (preset lembut, tegas, memantul), stagger 40-80 ms, keluar lebih cepat daripada masuk, motion blur opsional.
- Tiap template punya minimal 3 preset gaya: Light, Dark, Glass.

## Parameter semua template
Teks, font size, warna, aksen, posisi, skala, delay, durasi, spring, animasi masuk/keluar, preset gaya, background, rasio, safe area.

## Chat
| Template | Parameter khusus | Gerak |
|---|---|---|
| iMessage-style | daftar pesan (pengirim, teks, foto, reaksi), nama, avatar, kecepatan | bubble pop dengan spring, typing dots, auto scroll |
| WhatsApp-style | pesan, jam, status centang, wallpaper | typing, centang berubah, scroll |
| DM sosmed | pesan, avatar, seen | slide dan fade |

## Notifikasi
| Template | Parameter khusus | Gerak |
|---|---|---|
| Banner | ikon upload, nama app, judul, isi, jam | turun dari atas, tahan, naik |
| Bertumpuk | 2-8 item | masuk berurutan lalu menumpuk |
| Incoming call | nama, avatar, tombol | pulse |
| Now playing | cover, judul, artis, progress | progress jalan, bar audio dekoratif |

## Teks dan sosmed
| Template | Parameter khusus | Gerak |
|---|---|---|
| Lower third | nama, subjudul, ikon | garis lalu teks wipe |
| Text reveal | teks, mode huruf/kata/baris | stagger naik, blur ke tajam |
| Follow/subscribe | avatar, nama, jumlah | cursor klik, state berubah |
| Counter | awal, akhir, prefix, suffix, pemisah ribuan | angka rolling |

## Foto: kolase
Layout per jumlah foto: Grid (1-9), Bento (2-6), Polaroid (2-8, caption), Film strip (3-12). Animasi masuk per foto, Ken Burns opsional.

## Foto: carousel
| Template | Maks. foto | Gerak | Export |
|---|---|---|---|
| Carousel 3D (coverflow) | 10 | putar dengan kedalaman dan refleksi | video |
| Swipe cards | 10 | geser per kartu dengan dots | video |
| Loop marquee | 20 | 1-3 baris berjalan, loop mulus | video |
| Carousel feed (multi-slide) | 10 slide | tanpa animasi, foto bisa menyambung antar slide | ZIP PNG/JPG, 4:5 atau 1:1 |

## Template tambahan
| Kategori | Template |
|---|---|
| Chart | bar, line, donut, candlestick, progress ring |
| Mockup | phone, laptop, browser window, kartu 3D (desain generik) |
| Judul | kinetic typography, quote card, countdown, year change, end credits |
| Tutorial | callout, panah gambar tangan, highlight, kaca pembesar |
| Background loop | gradient mesh, grid, dot wave, aurora, partikel |

## Effect (bisa dipasang di template mana pun)
- Masuk/keluar: fade, slide, scale, pop, blur, wipe, mask reveal, flip 3D.
- Teks: typewriter, stagger, glitch, gradient sweep.
- Look: glass, glow, shadow, grain, vignette, motion blur.
- Overlay: confetti, light sweep, sparkle.
- Transisi foto: crossfade, zoom, push, page curl.

## Sosmed (desain "bergaya", buatan sendiri; logo dari `BAHAN.md` atau upload pengguna)
| Gaya | Template |
|---|---|
| Instagram | profile card, follow, komentar, story, post popup, DM |
| iMessage / iOS | chat, notifikasi, incoming call |
| YouTube | subscribe + lonceng, channel card, komentar, progress chapter |
| X | post card, profile card, follow |
| TikTok | komentar, like counter, caption per kata |
| WhatsApp, Discord, Reddit | chat, notifikasi, post |

Semua siap pakai: edit teks, avatar, logo, dan warna langsung dari panel.
