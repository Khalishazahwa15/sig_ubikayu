# WebGIS Harga Ubi Kayu & Potensi Perpindahan Pemasok — Lampung

Aplikasi WebGIS (Leaflet) untuk memetakan harga beli ubi kayu di pabrik tapioka / lapak pengumpul
di Provinsi Lampung dan potensi perpindahan pemasok antar titik.

**Stack:** PHP (API) · PostgreSQL + PostGIS di **Neon** · Leaflet (frontend) · hosting **Vercel**

---

## Struktur folder

```
sig-lampung/
├── public/                  ← FRONTEND (disajikan statis oleh Vercel)
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js
│   └── assets/logo.png
│
├── api/
│   └── index.php            ← pintu masuk API (Vercel Function PHP)
├── src/                     ← kode PHP backend
│   ├── bootstrap.php  Env.php  Http.php  Database.php  Pricing.php  Geo.php
│   └── Handlers/            ← satu berkas per endpoint (Titik, Periode, dst.)
│
├── database/
│   ├── schema.sql           ← struktur tabel + fungsi PostGIS
│   └── seed.sql             ← data awal (48 periode, 25 pabrik, 23 titik, 1.104 harga)
├── data/                    ← data sumber (JSON/GeoJSON) untuk seed + batas kabupaten
├── scripts/generate_seed.py ← bangun ulang seed.sql dari folder data/
│
├── gis/                     ← proyek QGIS & layer (tidak ikut di-deploy)
├── docs/                    ← panduan & catatan revisi
├── archive/                 ← file lama (Node.js, SQL lama) — hanya arsip
│
├── vercel.json              ← konfigurasi runtime PHP + routing
├── router.php               ← router untuk server PHP lokal
├── .env.example             ← contoh variabel lingkungan
└── .vercelignore / .gitignore
```

## Endpoint API

| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/status` | Cek koneksi database |
| GET / POST | `/api/periode` | Daftar / tambah periode bulanan |
| GET | `/api/direktori` | Direktori pabrik |
| GET | `/api/kabupaten` | Poligon kabupaten + produksi (GeoJSON) |
| GET / POST | `/api/titik-sentra?period=YYYY-MM` | Daftar / tambah titik |
| PUT / DELETE | `/api/titik-sentra/{id}` | Ubah harga / hapus titik |
| GET | `/api/perpindahan-pemasok?period=YYYY-MM&max_radius_km=100` | Garis potensi perpindahan |
| GET / POST / PUT / DELETE | `/api/statistik-produksi[/{id}]` | Data statistik produksi tambahan |

---

## Deploy: Neon + Vercel

### 1. Buat database di Neon
1. Daftar di https://neon.tech → **Create project**. Pilih region **AWS Asia Pacific (Singapore)**, Postgres 16/17.
2. Buka **SQL Editor**, jalankan **berurutan** (file ini aman diulang):
   1. isi `database/schema.sql` → *Run* (ini juga mengaktifkan PostGIS)
   2. isi `database/seed.sql` → *Run* (file besar ±135 KB; bila editor lambat/gagal, pakai `psql`, lihat bawah)
3. Klik **Connect** → nyalakan toggle **Connection pooling** → salin connection string. Bentuknya:
   ```
   postgresql://neondb_owner:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
   Hapus `&channel_binding=require` bila ada. Karakter khusus di password harus di-URL-encode.

Alternatif lewat terminal (butuh `psql`), pakai connection string **tanpa** pooler:
```bash
psql "postgresql://...ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require" -f database/schema.sql
psql "postgresql://...ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require" -f database/seed.sql
```

### 2. Deploy ke Vercel
1. Push folder ini ke GitHub.
2. https://vercel.com/new → import repo. **Framework Preset: Other**; Build/Output command kosongkan.
3. Tambahkan **Environment Variables**: `DATABASE_URL` = connection string *pooled* dari langkah 1.3.
4. *Deploy*, lalu buka `https://NAMA-PROJECT.vercel.app/api/status` → harus muncul `"postgis_active": true`.

### 3. Jalankan lokal
```bash
cp .env.example .env          # isi DATABASE_URL (Neon, atau PostgreSQL lokal ber-PostGIS)
php -S localhost:8000 -t public router.php
```
Buka http://localhost:8000. Perlu PHP 8.1+ dengan ekstensi `pdo_pgsql`
(di Laragon: aktifkan `extension=pdo_pgsql` dan `extension=pgsql` di php.ini).

---

## Variabel lingkungan

| Nama | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | Connection string Neon (pooled) |
| `READ_ONLY` | tidak | `1` = blokir tambah/ubah/hapus (cocok untuk demo publik) |
| `APP_DEBUG` | tidak | `1` = tampilkan detail error di respons API (matikan lagi setelah selesai) |

## Pemecahan masalah

| Gejala | Penyebab & solusi |
|---|---|
| `Tidak dapat terhubung ke database` | Cek `DATABASE_URL` di Vercel (host `-pooler`, `?sslmode=require`, password benar). Set `APP_DEBUG=1`, redeploy, buka `/api/status` untuk pesan aslinya. |
| `Endpoint ID is not specified` | Sudah ditangani otomatis oleh `Database.php`. Bila tetap muncul, pastikan host berakhiran `.neon.tech`. |
| Respons pertama lambat (1-3 detik) | Compute Neon gratis tidur setelah ±5 menit idle; wajar, request berikutnya cepat. |
| `type "geometry" does not exist` | `schema.sql` belum dijalankan penuh. Jalankan ulang dari awal. |
| Peta kosong, banner merah | Database belum diisi. Jalankan `schema.sql` lalu `seed.sql`. |
| Perubahan env tidak berpengaruh | Variabel baru hanya terbaca setelah **Redeploy**. |

## Catatan penting

- **API belum memakai login.** Siapa pun yang tahu URL-nya bisa menambah/mengubah/menghapus data.
  Untuk situs publik, set `READ_ONLY=1`, atau tambahkan autentikasi sebelum dibagikan.
- Vercel tidak bisa menulis ke file, jadi **semua data kini disimpan di Neon** (tidak lagi di
  `*.geojson` / `*.json`). Folder `data/` hanya sumber seed dan batas kabupaten.
- Neon tidak membuka tabel lewat REST API publik secara bawaan; data hanya diakses lewat API PHP aplikasi ini.
- Mengubah data sumber? Edit `data/`, lalu jalankan `python3 scripts/generate_seed.py`.
- Server Node.js lama (`server.js`) dan SQL lama ada di `archive/` bila diperlukan.
