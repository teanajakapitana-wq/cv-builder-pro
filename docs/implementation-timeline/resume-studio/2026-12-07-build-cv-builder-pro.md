# Build CV Builder Pro v1.0.0

> Date: 2026-12-07
> Status: verified
> Change type: feature
> Scope: `server.js`, `src/atsEngine.js`, `src/presets.js`, `public/`, `test/cv.test.js`

## Curated intent
Membangun aplikasi web **CV Builder Pro** yang siap pakai tanpa dependensi eksternal berat, menggabungkan meja kerja Studio 3D Tactile dengan pratinjau kertas A4 vektor 210×297 mm secara langsung, skor kesiapan ATS real-time, pencocok kata kunci lowongan kerja (*Job Description Matcher*), manajemen multi-versi CV, serta kredit resmi `Developed by Muhammad Ma'mun, S.Sos`.

## Acceptance criteria
- Menyediakan minimal 4 template A4 vektor siap cetak (`Harvard ATS`, `Executive`, `Tech Compact`, `Sidebar Pro`) yang menghasilkan teks PDF asli (bukan tangkapan gambar).
- Menghitung skor kesiapan ATS (0–100) beserta pencocokan kata kunci lowongan kerja dan pemoles kalimat poin pengalaman kerja secara deterministik/offline (ID & EN).
- Menyimpan multi-versi CV secara otomatis ke `localStorage` dan server (`data/cvs.json` melalui penulisan atomik), mendukung ekspor/impor JSON dan salin Markdown.
- Responsif di layar desktop lebar (split editor + kertas A4 proporsional) dan layar sempit `< 1024px` (mode switcher tiga panel tanpa overflow horizontal).
- Seluruh pengujian unit dan integrasi HTTP (`npm test`) lulus tanpa kegagalan.

## Outcome
- **Mesin ATS & Polisher (`src/atsEngine.js`):** Modul UMD bersama (dipakai backend & browser) yang menilai 4 pilar ATS, mengekstrak kata kunci dari lowongan kerja, dan mempertajam poin pengalaman kerja pasif menjadi kalimat aksi aktif.
- **Preset & Sanitasi Skema (`src/presets.js`):** 3 preset realistis (`software_id`, `educator_id`, `creator_en`) + kanvas kosong, serta `sanitizeCV()` untuk membatasi panjang input, validasi enum, dan mencegah URL gambar eksternal berbahaya.
- **Server & Persistensi (`server.js`):** Server HTTP Node.js murni dengan batas payload 2 MB, proteksi path traversal statis, penulisan JSON atomik (`.tmp` + `renameSync`), serta endpoint `/api/health`, `/api/cvs`, `/api/ats-audit`, dan `/api/polish-bullet`.
- **Studio UI & Print Engine (`public/`):** UI 3D Tactile gelap/terang, pengubah skala kertas proporsional berbasis `ResizeObserver`, kompresi foto profil otomatis di sisi klien (`<= 320px` JPEG), dan aturan `@media print` terpisah untuk cetak CV A4 bersih maupun Laporan Audit ATS.

## Verification
- `node --check` pada seluruh berkas JavaScript: lulus tanpa error sintaks.
- `node --test test/cv.test.js`: **5/5 pengujian lulus** (`477 ms`), mencakup akurasi skor ATS, ekstraksi kata kunci JD, pemoles kalimat ID/EN, sanitasi input kotor, serta siklus penuh CRUD HTTP `/api/cvs` dan `/api/ats-audit`.
