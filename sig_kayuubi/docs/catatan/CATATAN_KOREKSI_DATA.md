# Catatan Koreksi Data SIG Ubi Kayu Lampung

## 1. Direktori pabrik dan koordinat
Enam entri berikut tetap disimpan di direktori, tetapi belum ditampilkan pada peta karena koordinat tidak tersedia:
- PBR-LMT-09 — PT Satya Mandala Pratama (Unit Lamteng)
- PBR-LMT-10 — CV Gunung Mas Putra Kencana
- PBR-LMU-02 — PT Florindo Makmur (Unit Lampura)
- PBR-LMU-05 — Jaya Abadi Tapioka
- PBR-TBA-02 — PT Sinar Agro Semesta (Unit Tuba)
- PBR-LMS-01 — PT Satya Mandala Pratama (Unit Lamsel)

PBR-LMU-04 tetap memakai koordinat yang tercantum pada referensi Google Maps di direktori.
PBR-LMU-06 (PT Bali Bunga Sari) koordinatnya dikosongkan karena sama persis dengan PBR-LMU-04 dan belum ditemukan titik independen yang dapat diverifikasi. Dengan demikian ada 7 pabrik belum terpetakan, termasuk PBR-LMU-06.

Koordinat tidak direkayasa menggunakan titik tengah kecamatan/kabupaten. Untuk melengkapi peta, diperlukan alamat rinci, tautan Google Maps yang tepat, atau koordinat hasil verifikasi lapangan.

## 2. Titik Lapak Pengumpul
Lima titik LPG yang sebelumnya muncul pada layer peta dihapus dari `titik_sentra_ubi_kayu.geojson` karena tidak memiliki pasangan entri pada direktori pabrik yang disertakan dalam paket ini. Tidak ada entri LPG yang ditambahkan ke direktori karena data sumber Excel/daftar resmi untuk lima lapak tersebut tidak disertakan.

Kode titik yang dihapus:
- LPG-LMT-01
- LPG-LMU-01
- LPG-LMU-02
- LPG-LTM-01
- LPG-TBB-01

## 3. Data produksi, luas panen, dan produktivitas
Data kabupaten/kota tahun 2021–2025 pada `batas_kabupaten_lampung.geojson` diperbarui menggunakan tiga file Satu Data yang diberikan:
- Produksi ubi kayu (Ton)
- Luas panen ubi kayu (Hektare)
- Produktivitas ubi kayu (Kuintal/Hektare)

Produktivitas disimpan dalam Ton/Hektare agar konsisten dengan tooltip RANTARA, menggunakan konversi nilai sumber ÷ 10. Nilai produktivitas berasal dari dataset produktivitas, bukan dihitung ulang dari produksi dibagi luas panen.

Baris agregat Provinsi Lampung pada workbook dipakai untuk KPI provinsi. Baris ini tidak ditambahkan sebagai kabupaten pada GeoJSON agar tidak terjadi penghitungan ganda.

## 4. Batasan
Paket ini tidak mengarang koordinat untuk pabrik yang belum memiliki lokasi terverifikasi. Data yang belum lengkap ditandai agar dapat dilengkapi setelah memperoleh sumber lokasi yang valid.
