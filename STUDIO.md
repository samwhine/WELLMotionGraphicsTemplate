# STUDIO.md: editor timeline (seperti CapCut, versi ringkas)

## Dua mode
- **Template (cepat):** pilih, ganti teks/logo/foto/warna, export. Semua template punya default yang langsung bagus, tanpa perlu setting apa pun.
- **Studio (lanjutan):** tombol "Buka di Studio" membawa template beserta editannya ke timeline.

## Fitur wajib
- Canvas preview, timeline multi-track, playhead, zoom timeline, snapping.
- Layer: template, video, gambar/logo, teks, audio.
- Klip: geser, trim, split, duplikat, hapus, urutkan track, sembunyikan, kunci.
- Transform: posisi, scale, rotasi, opacity, langsung di canvas (handle) atau lewat input angka.
- Keyframe dan easing untuk transform.
- Effect dan transisi dari `TEMPLATES.md`.
- Undo/redo dan shortcut (Space, S untuk split, Delete, Ctrl+Z).
- Import video (MP4, WebM, MOV sesuai dukungan browser), gambar, audio lewat drag & drop. File yang tidak didukung ditolak dengan alasan.
- Volume dan mute per klip; suara video ikut di hasil export.
- Export seluruh timeline: MP4, WebM alpha, PNG sequence (tanpa suara).

## Batasan
- File tidak pernah di-upload. Refresh = hilang; tampilkan peringatan sebelum halaman ditutup jika ada project.
- Durasi timeline maksimal 3 menit.
- Decode video frame-accurate dengan Mediabunny. Lepas frame dan object URL yang tidak dipakai supaya memori tidak bocor.
- Studio memakai engine `render` yang sama dengan mode Template.

## Test wajib
Import video pendek, tambah template di atasnya, ubah posisi dan scale, export, lalu pastikan durasi, posisi, dan suara benar.
