# CV Builder Pro

Studio pembuat CV profesional & ramah ATS (*Applicant Tracking System*) berbasis web dengan pratinjau kertas **A4 vektor real-time (210×297 mm)**, **penilai skor kesiapan ATS otomatis**, **pencocok kata kunci lowongan kerja (*Job Description Matcher*)**, dan manajemen multi-versi tanpa dependensi eksternal berat.

> **Developed by Muhammad Ma'mun, S.Sos**

## Fitur Utama
- **4 Template A4 Vektor Siap Cetak:** `Harvard ATS`, `Executive Modern`, `Tech Compact`, dan `Sidebar Pro` (ekspor PDF teks asli bisa diseleksi & 100% terbaca mesin ATS, bukan gambar buram).
- **Skor Kesiapan ATS Real-Time (0–100):** Menilai 4 pilar (Identitas & Kontak, Kelengkapan Struktur, Dampak & Metrik Terukur, serta Kesesuaian Kata Kunci) + laporan audit ATS siap cetak.
- **Job Description Matcher:** Tempel deskripsi lowongan kerja untuk mendeteksi kata kunci yang sudah cocok dan yang belum ada (klik kata kunci kuning untuk langsung menambahkannya ke daftar Skill).
- **⚡ Pertajam Kalimat Offline (ID/EN):** Mengubah draf kalimat pasif menjadi kalimat kata kerja aktif berorientasi hasil dalam 1 klik.
- **Multi-Versi & Backup Ganda:** Simpan banyak versi CV sekaligus (otomatis tersimpan di `localStorage` dan server `data/cvs.json`), lengkap dengan **Backup/Impor JSON** dan **Salin Markdown**.
- **Bilingual Label (ID / EN), Foto Profil Opsional (Auto-Resize), Kustomisasi Tipografi, Kerapatan, & Warna Aksen.**

## Cara Menjalankan

```powershell
cd C:\Users\mm761\.gemini\antigravity\scratch\cv-builder-pro
node server.js
```

Buka di browser: `http://127.0.0.1:3456`

## Pengujian Otomatis

```powershell
npm test
```
