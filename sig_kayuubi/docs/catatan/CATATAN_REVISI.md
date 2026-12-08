# Catatan Revisi WebGIS SIG Lampung

Pembaruan berdasarkan delapan koreksi:

1. Header dan kontrol utama dipindahkan ke sidebar kiri; area peta menyesuaikan lebar layar.
2. Penggeser periode bulanan tetap tersedia dan menampilkan bulan/tahun aktif.
3. Penghapusan titik diperbaiki: permintaan DELETE harus berhasil di server sebelum dialog ditutup; histori harga juga dihapus saat memakai PostgreSQL.
4. Ringkasan, tambah titik, ubah titik, dan tambah periode dapat ditutup dengan klik area gelap di luar dialog atau tombol Escape.
5. Tabel perbandingan histori pada ringkasan difilter berdasarkan tahun dari periode aktif. Contoh: saat peta berada di 2024, tabel menampilkan periode bulanan 2024 saja.
6. Ringkasan diberi catatan tentang sumber penyimpanan, periode aktif, cara membaca data kosong, dan perhitungan rata-rata.
7. Header/sidebar dirapikan agar judul, filter entitas, radius angkut, dan tombol aksi tersusun vertikal.
8. Form tambah titik memakai validasi lebih ketat, mencegah submit ganda, menampilkan pesan error server, dan tidak lagi membuat titik semu di browser ketika penyimpanan server gagal.

## Cara memasang di Laragon

1. Backup folder proyek lama `C:\laragon\www\sig_lampung` terlebih dahulu.
2. Ekstrak folder `SIG_FIKS` dari ZIP revisi ini.
3. Salin isi folder `SIG_FIKS` ke `C:\laragon\www\sig_lampung` (pastikan `index.html` langsung berada di dalam `sig_lampung`, bukan di subfolder `SIG_FIKS`).
4. Jalankan Apache di Laragon, buka `http://localhost/sig_lampung/`, lalu tekan `Ctrl + Shift + R`.
5. Pastikan folder dapat ditulis oleh Apache/PHP karena mode penyimpanan GeoJSON perlu memperbarui `titik_sentra_ubi_kayu.geojson`.

## Catatan data

- Penghapusan titik bersifat permanen dan menghapus riwayat harga titik tersebut.
- Ringkasan histori hanya menampilkan bulan yang memang tersedia pada `periode_data.json` untuk tahun aktif; bulan yang tidak terdaftar tidak dibuat otomatis.
- Uji API lokal dilakukan untuk alur tambah dan hapus titik pada salinan sementara proyek, bukan pada data proyek utama.
