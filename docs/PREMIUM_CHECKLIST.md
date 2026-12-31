# Premium checklist (berlaku untuk SEMUA 117 template)

Setiap template harus memenuhi semua poin ini sebelum dianggap selesai.

## Visual
- [ ] Tipografi berlapis: minimal 2 level (judul besar + detail kecil) dengan bobot kontras.
- [ ] Ada depth: shadow halus, gradien/gloss seperlunya, bukan flat polos.
- [ ] Warna mengikuti palet tema (accent, surface, text) dan tetap terbaca di light + dark.
- [ ] Elemen utama tidak pernah menyentuh tepi kanvas.

## Gerak (motion)
- [ ] Minimal 2 fase: masuk (stagger per elemen) -> tahan -> keluar; tidak hanya fade global.
- [ ] Easing beragam (spring/expo), ada secondary motion (denyut, parallax, progress).
- [ ] Deterministik: render pada waktu sama menghasilkan frame identik.

## Kontrol (custom)
- [ ] Semua teks, warna aksen, ukuran, dan timing penting bisa diubah dari schema.
- [ ] Minimal 5 field spesifik template + field umum; tidak ada field mati (no-op).
- [ ] Default menghasilkan komposisi jadi tanpa perlu edit (teks + foto contoh).

## Struktur & QA
- [ ] Satu folder per template di `src/templates/<kategori>/<id>/index.ts`.
- [ ] Terdaftar di registry; lolos audit schema + no-op select.
- [ ] Screenshot 3 fase (awal/tengah/akhir) bersih: tanpa teks terpotong/tumpang tindih.
- [ ] Export PNG resolusi penuh lolos.

## Urutan pengerjaan (per kategori)
1. chat + notification
2. text-social
3. title
4. chart
5. mockup + tutorial
6. background
7. collage
8. social

Progress dan status per template dicatat di `PROGRESS.md`.
