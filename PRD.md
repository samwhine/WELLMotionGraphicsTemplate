# PRD: WELLMotionGraphicsTemplate

## 1. Ringkasan
Web app untuk membuat motion graphics dari template yang bisa dikustom, dengan rasa desain ala Apple: bersih, halus, spring, glass. Hasilnya di-export untuk Premiere Pro, CapCut, dan DaVinci Resolve.

## 2. Batasan utama
- 100% client-side. Tidak ada database, login, API route, atau upload file user ke server.
- Refresh = semua state hilang. Jangan pakai localStorage atau IndexedDB.
- Hosting: Vercel (static).
- Desktop-first (Chrome/Edge), tetap bisa dipakai di mobile.

## 3. Stack
- Next.js (App Router), TypeScript strict, Tailwind CSS
- Zustand (state di memori)
- Canvas 2D untuk render; WebGL hanya jika efek glass membutuhkannya
- Mediabunny + WebCodecs untuk encode video
- fflate untuk ZIP PNG sequence
- Vitest dan Playwright untuk test

## 4. Engine
- Setiap template = `{ id, name, category, schema, defaults, getDuration(params), render(ctx, t, params, assets) }`.
- `render` harus deterministik: hasil hanya bergantung pada input. Dilarang `Date.now`, `Math.random` tanpa seed, CSS animation.
- Preview dan export memakai fungsi `render` yang sama.
- Panel kontrol digenerate otomatis dari `schema`.
- Spring dan easing dihitung dari `t`.

## 5. Kustomisasi umum
Teks, font, warna, posisi, skala, durasi, delay, easing, animasi masuk dan keluar terpisah, background (transparan, warna, gradient, gambar), rasio 16:9 / 9:16 / 1:1 / 4:5, resolusi 1080p, FPS 30 / 60.

## 6. Template
Detail per template, carousel, dan arah visual ada di `TEMPLATES.md`.
Desain dibuat sendiri. Jangan memakai aset atau font milik Apple, Meta, atau situs lain; logo platform hanya sesuai `BAHAN.md`. Font: Inter.

| Kategori | Template |
|---|---|
| Chat | iMessage-style, WhatsApp-style, DM: percakapan bisa diedit, typing indicator, bubble berurutan |
| Notifikasi | Banner, notifikasi bertumpuk, incoming call, now playing |
| Teks & sosmed | Lower third, text reveal, follow/subscribe button, counter |
| Kolase | Lihat bagian 7 |

## 7. Kolase
Drag & drop atau pilih file, tukar posisi antar slot, crop/zoom/pan per foto, atur gap, radius, background.

| Gaya | Maks. foto |
|---|---|
| Grid rapi | 9 |
| Bento | 6 |
| Tumpukan Polaroid | 8 |
| Film strip berjalan | 12 |
| Carousel 3D | 10 |

Foto melebihi batas ditolak dengan pesan yang jelas.

## 8. Export
- MP4 (H.264), background solid.
- WebM VP9 dengan alpha (transparan).
- ZIP PNG sequence transparan (fallback dan untuk Premiere).
- PNG / JPG satu frame (kolase).
- Cek dukungan codec saat runtime. Opsi yang tidak didukung dinonaktifkan dan diberi alasan.
- Ada progress bar, tombol batal, dan durasi maksimal 60 detik (Studio: 3 menit).

## 9. UI
Ada mode Template dan Studio (timeline). Spesifikasi Studio ada di `STUDIO.md`.

Tanpa login. Undo/redo, reset ke default, shortcut Space untuk play/pause, galeri dengan preview dan pencarian. Simpan dan buka preset sebagai file JSON (tanpa foto), divalidasi saat dibuka.

Layout: galeri template, canvas preview (play, pause, scrub), panel kontrol. Dark mode sebagai default. Bahasa UI: Indonesia.

## 10. Urutan kerja
Kerjakan semuanya dalam satu kali jalan, tanpa berhenti menunggu persetujuan. Urutan internal: engine dan satu template, lalu export terbukti jalan, baru semua template dan effect. Scope selesai hanya jika semua isi `TEMPLATES.md` ada.

## 11. Definition of done
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build` lolos.
- Hasil export punya resolusi, FPS, dan durasi sesuai pengaturan.
- WebM transparan diverifikasi punya alpha (bukan background hitam).
- Tidak ada request yang membawa data user keluar browser.
