# Panduan Pembaruan RANTARA

## Ringkasan Harga & Titik Pengumpul
- Memilih tahun untuk melihat perkembangan harga Januari–Desember.
- Grafik menampilkan rata-rata harga beli dan harga bersih setelah rafaksi.
- Menampilkan rata-rata harga tahunan, jumlah seluruh titik pembeli, jumlah lapak pengumpul, perbandingan harga bersih per kabupaten, serta jumlah entitas per wilayah.
- Tombol Excel/CSV dan Cetak/PDF berada langsung di halaman Ringkasan.
- Data harga yang berstatus estimasi/simulasi diberi catatan agar tidak dianggap sebagai harga aktual.

## Statistik Produksi
- Statistik produksi tetap menjadi halaman tersendiri.
- Tombol Excel/CSV dan Cetak/PDF berada di samping pilihan tahun.
- Data dapat ditambahkan, diedit, dan dihapus per kabupaten/kota dan tahun.
- Luas panen dan produksi diinput; produktivitas dihitung otomatis dengan rumus produksi (ton) dibagi luas panen (ha).
- Tahun pada pilihan data dibuat dinamis untuk rentang 2021–2036. Data tahun baru dapat ditambahkan melalui formulir tanpa mengubah kode program.
- Data tambahan disimpan oleh API ke `statistik_produksi.json`. Pastikan folder proyek dapat ditulis oleh Apache/PHP.
- Penghapusan hanya menghapus catatan tambahan pada `statistik_produksi.json`, bukan data sumber awal di GeoJSON.

## Instalasi
1. Backup folder proyek lama.
2. Ekstrak ZIP dan letakkan folder `SIG_Lampung` ke `C:\laragon\www\`.
3. Jalankan Apache dari Laragon.
4. Buka `http://localhost/SIG_Lampung/`.
5. PostgreSQL tidak dimigrasikan atau diubah dalam pembaruan ini. Proyek tetap memakai mekanisme API dan sumber data yang telah tersedia.

## Catatan
- Data titik pengumpul belum tersedia pada data awal yang diperiksa; angka lapak pengumpul akan tetap 0 sampai titik pengumpul dimasukkan melalui fitur tambah titik.
- Data harga 2026 pada GeoJSON sumber berlabel `Data Estimasi / Simulasi`; catatan ini ditampilkan di halaman Ringkasan.
- PDF dibuat melalui dialog cetak browser (pilih Save as PDF). CSV dapat dibuka di Excel.
- Pemeriksaan teknis dilakukan pada sintaks JavaScript/PHP dan struktur ZIP; pengujian visual penuh di browser belum dilakukan.
