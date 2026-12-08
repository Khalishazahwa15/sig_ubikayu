# RANTARA – Pembaruan Statistik Produksi

## Fitur yang ditambahkan
- Navigasi sidebar **Peta Sebaran** dan **Statistik Produksi**.
- Halaman Statistik Produksi dalam satu menu, tidak memecah Luas Panen, Produksi, dan Produktivitas menjadi tiga halaman.
- Filter tahun 2021–2025.
- Kartu ringkasan total luas panen, total produksi, dan produktivitas agregat provinsi.
- Grafik perbandingan kabupaten/kota dengan pilihan indikator.
- Tabel seluruh kabupaten/kota dan total provinsi.
- Data dibaca dari `batas_kabupaten_lampung.geojson` pada properti `data_tahunan`.
- Produktivitas provinsi dihitung dari total produksi dibagi total luas panen, bukan rata-rata sederhana produktivitas kabupaten.

## Cara menjalankan
1. Ekstrak ZIP ke folder web server, misalnya `C:\laragon\www\RANTARA`.
2. Jalankan Apache dari Laragon.
3. Buka `http://localhost/RANTARA/`.
4. Pilih menu **Statistik Produksi** pada sidebar.
5. Pilih tahun dan indikator yang ingin dianalisis.

## Catatan teknis
- Tidak ada data baru yang dibuat untuk fitur ini; halaman menggunakan data tahunan Satu Data yang sudah ada di GeoJSON.
- Peta, pengelolaan titik, periode harga, dan ringkasan harga yang lama tetap dipertahankan.
- Perlu koneksi internet untuk memuat pustaka Leaflet, Google Fonts, dan peta dasar eksternal sebagaimana versi sebelumnya.
- Uji sintaks dilakukan untuk JavaScript dan PHP serta validasi struktur JSON/GeoJSON. Pengujian visual langsung pada browser belum dilakukan di lingkungan ini.
