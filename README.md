# SmartPos — Pembukuan Keuangan

**App ID:** `com.fiano.smartpos`  
**Version:** 1.0.0  
**Author:** Fiano <oktafiano.digitals@gmail.com>

Aplikasi pembukuan keuangan pribadi/usaha berbasis Apache Cordova (HTML5 + CSS3 + Vanilla JS).  
Mendukung multi-platform: Android/iOS (portrait) dan Desktop/Browser (landscape).

---

## Fitur Utama

- 📊 **Dashboard** — Ringkasan keuangan bulanan, grafik 6 bulan, transaksi terbaru
- ➕ **Transaksi** — Input pemasukan & pengeluaran dengan auto-format nominal
- 📋 **Riwayat** — Filter, pagination 20/halaman, hapus transaksi, rekap periode
- 📈 **Laporan** — Bar/Donut/Line chart, rekap per bulan, **Export Excel (.xlsx)**
- ⚙️ **Setting** — Profil usaha, tema (terang/gelap/sistem), aksen warna, manajemen kategori

---

## Teknologi

| Komponen | Detail |
|----------|--------|
| Framework | Apache Cordova |
| Database | SQLite (`cordova-plugin-sqlite-storage`) + localStorage fallback |
| File I/O | `cordova-plugin-file` (wajib semua operasi file device) |
| Chart | Chart.js 4.x |
| Export | SheetJS (xlsx.js) → `cordova-plugin-file` |
| Routing | Hash-based SPA (`#dashboard`, `#transaksi`, dst.) |
| Font | Plus Jakarta Sans, JetBrains Mono |

---

## Struktur Proyek

```
smartpos/
├── config.xml                    ← Konfigurasi Cordova
├── package.json
└── www/
    ├── index.html                ← App shell
    ├── css/
    │   ├── app.css               ← Design system & core styles
    │   ├── components.css        ← Component styles
    │   └── responsive.css        ← Responsive layout
    └── js/
        ├── utils.js              ← Helper functions (format, toast, dll)
        ├── db.js                 ← SQLite CRUD, Promise-wrapped
        ├── router.js             ← Hash router + App bootstrap
        ├── pages/
        │   ├── dashboard.js      ← Halaman Dashboard
        │   ├── transaksi.js      ← Form input transaksi
        │   ├── riwayat.js        ← Riwayat & filter
        │   ├── laporan.js        ← Laporan + export Excel
        │   └── setting.js        ← Pengaturan aplikasi
        └── export/
            ├── fileManager.js    ← cordova-plugin-file abstraction layer
            └── excel.js          ← SheetJS workbook builder
```

---

## Setup & Build

### Prasyarat

```bash
npm install -g cordova
```

### Instalasi

```bash
cd smartpos
npm install

# Tambah platform
cordova platform add android
cordova platform add ios
cordova platform add browser

# Tambah plugin
cordova plugin add cordova-plugin-file
cordova plugin add cordova-plugin-sqlite-storage
cordova plugin add cordova-plugin-statusbar
cordova plugin add cordova-plugin-splashscreen
```

### Jalankan di Browser

```bash
cordova run browser
```

### Build Android

```bash
cordova build android
# APK: platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

### Build iOS

```bash
cordova build ios
```

---

## Lokasi File Export (Android)

```
/Android/Media/com.fiano.smartpos/files/SmartPos_Export_YYYYMMDD_HHmmss.xlsx
```

File dapat diakses dari File Manager Android di folder:  
`Internal Storage → Android → Media → com.fiano.smartpos → files`

---

## Database Schema

```sql
-- Transaksi
CREATE TABLE transaksi (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  tipe       TEXT NOT NULL,    -- 'pemasukan' | 'pengeluaran'
  nominal    REAL NOT NULL,
  kategori   TEXT NOT NULL,    -- untuk pengeluaran
  jenis      TEXT NOT NULL,    -- untuk pemasukan
  keterangan TEXT,
  tanggal    TEXT NOT NULL,    -- YYYY-MM-DD
  waktu      TEXT NOT NULL,    -- HH:MM:SS
  created_at TEXT DEFAULT (datetime('now','localtime'))
);

-- Setting
CREATE TABLE setting (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Kategori Pengeluaran
CREATE TABLE kategori_pengeluaran (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL UNIQUE
);

-- Jenis Pemasukan
CREATE TABLE jenis_pemasukan (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL UNIQUE
);
```

---

## Izin Android (config.xml)

```xml
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.MANAGE_EXTERNAL_STORAGE"/>
```

Untuk Android 10+ (API 29+):
```xml
<application android:requestLegacyExternalStorage="true" />
```

---

## Format Export Excel

### Sheet 1 — Riwayat Transaksi
- Header biru tua, data berwarna per tipe (hijau=pemasukan, merah=pengeluaran)
- Pivot pengeluaran per kategori + persentase
- Baris total di bagian bawah

### Sheet 2 — Laporan Keuangan
- Ringkasan: Total Pemasukan, Pengeluaran, Saldo, Jumlah Transaksi
- Rekap 6 bulan dengan alternating rows
- Distribusi kategori pengeluaran

---

*SmartPos v1.0.0 — Dibuat dengan ❤️ oleh Fiano*
