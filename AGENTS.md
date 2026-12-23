# AGENTS.md

Baca `PRD.md`, `TEMPLATES.md`, dan `STUDIO.md` sampai habis sebelum menulis kode. Sebelum membuat fitur, siapkan semua isi `BAHAN.md`.

## Cara kerja
- Kerjakan seluruh scope sampai selesai, sepenuhnya di local, tanpa berhenti di tengah untuk minta persetujuan lanjut.
- Tiap bagian: coding, test, build, perbaiki sampai lolos, langsung lanjut ke berikutnya.
- Catat status di `PROGRESS.md`: selesai, belum, masalah, dan keputusan yang diambil.
- Jika ada detail yang tidak diatur PRD, pilih opsi paling sederhana dan catat. Tanya hanya jika keputusan itu mengubah scope atau berisiko menghapus file.

- Semua template di `TEMPLATES.md` dan semua fitur di `STUDIO.md` wajib ada. Lacak satu per satu di `PROGRESS.md`.
- Periksa screenshot tiap template di awal, tengah, dan akhir animasi: tidak ada teks terpotong atau tumpang tindih.

## Git
- Repo GitHub sudah dibuat oleh pemilik. Push dilakukan pemilik lewat GitHub Desktop.
- DILARANG: `git commit`, `git push`, `git reset`, `git rebase`, mengubah remote, atau membuat repo baru.
- Jangan hapus folder `.git` atau file yang sudah ada tanpa izin. Jika folder sudah berisi file, buat project di folder itu tanpa menimpa.
- Pastikan `.gitignore` mencakup `node_modules`, `.next`, `out`, `.env*`, hasil test, dan file export.

## Perintah
Sediakan script: `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`.

## Aturan kode
- TypeScript strict, tanpa `any` kecuali diberi alasan.
- Satu template satu folder di `src/templates/`, didaftarkan lewat satu registry.
- Engine tidak boleh bergantung pada React.
- Cek dokumentasi sesuai versi library yang terpasang, terutama Mediabunny. Jangan menebak API.
- Tidak ada backend, analytics, atau penyimpanan browser.

## Testing
- Unit: easing, spring, layout kolase, batas jumlah foto, determinisme render.
- E2E (Playwright, Chromium): buka tiap template, ubah parameter, export pendek, periksa file hasilnya.
- Alpha: decode satu frame WebM dan PNG, pastikan piksel kosong benar-benar transparan.
- Kalau codec tidak tersedia di browser test (misalnya H.264 di Chromium), pakai channel Chrome atau catat sebagai belum terverifikasi. Jangan klaim lolos tanpa dijalankan.

## Laporan akhir
Tulis apa yang jalan, apa yang belum dites, batasan browser, dan cara menjalankan di local.

## Sub-agent
Kamu adalah koordinator. Jika tool mendukung sub-agent, bagi kerja ke peran di bawah. Jika tidak, jalankan peran yang sama secara bergantian.

| Peran | Tugas | Boleh mengubah |
|---|---|---|
| Koordinator | pecah pekerjaan, bagi tugas, gabungkan, update `PROGRESS.md` | config, registry, dokumen |
| Engine | render, spring, state, export | `src/engine/` |
| Template | satu kategori template per agent | `src/templates/<kategori>/` |
| UI | galeri, editor, panel kontrol | `src/app/`, `src/components/` |
| QA | tulis dan jalankan test, cek screenshot dan file export, laporkan bug | `tests/` |
| Debugger | cari akar masalah dan perbaiki bug dari QA | file terkait bug |
| Reviewer | cek hasil terhadap `PRD.md` dan `TEMPLATES.md` | tidak mengubah kode |

Aturan:
- Interface engine dan schema template selesai dulu lebih dulu, baru kerja paralel.
- Dua agent tidak boleh mengedit file yang sama bersamaan.
- Setiap tugas menyebut tujuan, folder yang boleh diubah, dan kriteria selesai.

## Loop sampai lolos
1. Pembuat menyelesaikan tugas.
2. QA menjalankan `lint`, `typecheck`, `test`, `build`, `test:e2e`, lalu cek visual dan file export.
3. Gagal: QA menulis langkah reproduksi, Debugger memperbaiki akar masalahnya dan menambah test.
4. Ulangi dari langkah 2.
5. Lolos: Reviewer memeriksa. Temuan kembali ke langkah 1.

Dilarang menghapus, men-skip, atau melonggarkan test supaya hijau. Jika bug yang sama gagal diperbaiki 3 kali, catat di `PROGRESS.md` (penyebab yang diduga, yang sudah dicoba), lanjutkan tugas lain yang tidak bergantung padanya, dan laporkan di akhir sebagai belum selesai.

## Port (WAJIB, berlaku untuk semua sub-agent)
Mesin ini (Windows) menjalankan aplikasi lain. JANGAN dipakai, diganti, atau dimatikan prosesnya:
`3000, 5555, 8000, 8080, 8090, 8443, 9999`

- 3000 adalah default Next.js, jadi port HARUS ditulis eksplisit.
- Dev server: `next dev -p 4870`. Server E2E: `next start -p 4871`. Set `webServer` dan `baseURL` Playwright ke 4871 dengan `reuseExistingServer: false`.
- Sebelum start, cek port kosong (`netstat -ano | findstr :4870`). Jika terpakai, pilih port kosong lain di luar daftar di atas. Jangan matikan proses yang memakainya.
- Catat PID setiap server yang kamu jalankan.

## Setelah test dan debugging selesai
- Matikan semua server dan browser test yang KAMU jalankan, berdasarkan PID beserta child process-nya (`taskkill /PID <pid> /T /F`).
- DILARANG mematikan berdasarkan nama proses (`taskkill /IM node.exe`, `python.exe`, `chrome.exe`) karena aplikasi lain ikut mati.
- Verifikasi port yang kamu pakai sudah tidak LISTENING, lalu tulis di laporan akhir.
- Lakukan ini juga jika pekerjaan berhenti karena gagal.

## Workspace (WAJIB, berlaku untuk semua sub-agent)
Root project: `C:\Samuwell Data\AgentWork\WELLMotionGraphicsTemplate` (ada spasi, selalu pakai tanda kutip).

- Semua file dibuat di dalam folder ini. Dilarang menulis, memindah, atau menghapus apa pun di luarnya.
- File sementara di `.tmp/`, laporan dan screenshot test di `test-results/`, dokumen kerja di `docs/` (kecuali `PROGRESS.md` di root).
- Sebelum `npm install` atau Playwright, di PowerShell pada sesi yang sama:
  `$env:npm_config_cache="$PWD\.cache\npm"; $env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.cache\browsers"; $env:TEMP="$PWD\.tmp"; $env:TMP="$PWD\.tmp"` (buat foldernya dulu).
- Dilarang `npm install -g` dan instalasi skill global.
- `.gitignore` wajib memuat `.cache/`, `.tmp/`, `test-results/`.
- Jangan tinggalkan script coba-coba atau file duplikat. Rapikan sebelum laporan akhir.
