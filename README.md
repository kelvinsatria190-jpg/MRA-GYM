# MRA GYM v7.0

**ARISE. TRAIN. EVOLVE.**  
Developed by MRA Studio.

MRA GYM v7.0 adalah upgrade langsung dari source v6.8. Katalog workout dan fitur utama dipertahankan; tidak dibuat sebagai aplikasi baru dari nol.

## Menjalankan aplikasi

Persyaratan: Node.js 20.19+ atau 22.12+ dan npm.

```bash
npm install
npm run dev
```

Buka URL yang dicetak Vite (umumnya `http://localhost:5173`). Untuk membuat build produksi:

```bash
npm run build
npm run preview
```

## Isi paket

- `src/App.jsx` — source aplikasi React utama, hasil upgrade dari v6.8.
- `src/main.jsx` — React entry point.
- `src/index.css` — Tailwind base dan reset.
- `public/manifest.webmanifest` dan `public/icon.svg` — PWA metadata/icon awal.
- `public/assets/brand/` — lokasi foto referensi splash/dashboard.
- `public/assets/workouts/asset-manifest.json` — pemetaan aset untuk 160 latihan.
- `design-preview.html` — pratinjau visual UI/theme yang bisa dibuka langsung tanpa instalasi dependency.

## Foto referensi splash dan dashboard

Foto referensi tidak ditemukan pada file yang diterima (yang diterima hanya source `.txt`). Karena itu, slot gambar telah disiapkan tanpa memakai foto pengganti. Salin foto yang disetujui ke:

```text
public/assets/brand/splash-reference.webp
public/assets/brand/dashboard-reference.webp
```

Bila memakai foto yang sama, duplikasi file ke kedua nama tersebut. Splash dan dashboard menerapkan komposisi/crop responsif yang berbeda. Setelah file ada, jalankan ulang server development atau refresh browser.

## Workout visual asset status

Katalog tetap memiliki 160 latihan (8 kategori × 20). Manifest sudah memetakan ID dan tiga fase untuk masing-masing latihan. Namun, **0/160 aset foto/3D individual** tersedia saat ini. Sampai aset lokal yang ditinjau ditambahkan, komponen `ExerciseIllustration` SVG yang sudah ada tetap menjadi fallback. Jangan menganggap manifest sebagai bukti gambar telah dibuat.

Untuk setiap latihan, tambahkan:

```text
public/assets/workouts/<exerciseId>/start.webp
public/assets/workouts/<exerciseId>/movement.webp
public/assets/workouts/<exerciseId>/finish.webp
```

Ubah `status` pada `asset-manifest.json` menjadi `reviewed` hanya setelah ketiga aset diperiksa kesesuaian gerakan, alat, postur, dan otot targetnya.

## Penyimpanan, migrasi, dan batas keamanan

- Key baru: `mra_gym_v70`.
- Sumber lama dibaca tanpa menghapusnya: `mra_gym_v68`, `mra_gym_v67`, dan key legacy yang sudah didukung source v6.8.
- Saat migrasi, payload legacy disalin ke `mra_gym_v70_backup_<legacy-key>` sebelum data versi baru ditulis. Hasil tulis-baca diperiksa; key lama tidak dihapus.
- Akun dan data tersimpan di `localStorage` browser/perangkat. Tidak ada backend, autentikasi server, maupun sinkronisasi cloud pada paket ini.
- Hash kata sandi lokal di source bukan mekanisme keamanan produksi. Jangan gunakan untuk melindungi data sensitif atau sebagai pengganti autentikasi server.
- Jangan meletakkan API key/secret di source frontend atau repository publik. Integrasi MRA AI yang memerlukan secret harus melalui backend.

## Fitur yang tidak diklaim selesai

- Foto splash/dashboard: menunggu foto referensi pengguna.
- Realistic per-exercise photos/3D: 0/160 aset individual selesai; SVG saat ini adalah fallback visual.
- Pengujian browser end-to-end: perlu dijalankan setelah dependencies diinstal dan aplikasi dibuka pada perangkat target.

## Pratinjau cepat

Buka `design-preview.html` untuk melihat contoh layout dashboard v7.0 dan mencoba sembilan palet tema secara lokal. File tersebut adalah pratinjau desain statis-interaktif, bukan pengganti runtime aplikasi React lengkap.
