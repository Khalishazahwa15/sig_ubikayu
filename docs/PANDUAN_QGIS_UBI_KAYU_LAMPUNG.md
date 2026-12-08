# Panduan Lengkap Pengolahan Data Spasial di QGIS
## Judul Proyek: Pemetaan Persebaran Harga Beli Bahan Baku dan Potensi Perpindahan Pemasok untuk Ubi Kayu di Wilayah Lampung

Dokumen ini berisi panduan langkah demi langkah (*step-by-step*) untuk mengolah data persebaran harga beli ubi kayu, rafaksi, batas produksi kabupaten, dan pemodelan potensi perpindahan pemasok (*supplier switching*) menggunakan software **QGIS Desktop**.

---

### Berkas Terkait dalam Proyek
1. `titik_sentra_ubi_kayu_lampung.csv` : Berkas CSV template 20 titik nyata ubi kayu Lampung.
2. `titik_sentra_ubi_kayu.geojson` : Format spasial GeoJSON 20 titik sentra ubi kayu.
3. `batas_kabupaten_lampung.geojson` : Batas administrasi 15 kabupaten/kota dengan atribut produksi BPS 2023.
4. `potensi_perpindahan_pemasok.geojson` : Jalur garis panah perpindahan pemasok otomatis.
5. `SIG_Komoditas_Pertanian_Lampung.qgs` : Berkas proyek QGIS siap buka.

---

### Langkah 1: Memuat Data CSV ke QGIS (Import Delimited Text)
1. Buka aplikasi **QGIS Desktop**.
2. Masuk ke menu **Layer** > **Add Layer** > **Add Delimited Text Layer...** (atau tekan shortcut `Ctrl + Shift + T`).
3. Pada jendela yang muncul:
   * **File Name**: Klik `Browse (...)` lalu arahkan ke file `titik_sentra_ubi_kayu_lampung.csv`.
   * **Layer Name**: Ketik `Titik Sentra Ubi Kayu Lampung`.
   * **File Format**: Pilih `CSV (comma separated values)`.
   * **Geometry Definition**:
     * Pilih opsi `Point coordinates`.
     * **X field**: Pilih `longitude`.
     * **Y field**: Pilih `latitude`.
     * **Geometry CRS**: Pilih `EPSG:4326 - WGS 84`.
4. Klik tombol **Add**, kemudian klik **Close**.
5. *Rekomendasi Proyeksi*: Reproject layer ke sistem koordinat proyeksi meter resmi wilayah Lampung agar analisis jarak akurat:
   * Klik kanan layer `Titik Sentra Ubi Kayu Lampung` > **Export** > **Save Features As...**.
   * Format: `GeoPackage` atau `ESRI Shapefile`.
   * File name: `titik_sentra_utm48s.gpkg`.
   * CRS: Ubah dari `EPSG:4326` menjadi **`EPSG:32748 (WGS 84 / UTM zone 48S)`**.
   * Klik **OK**.

---

### Langkah 2: Menghitung Harga Bersih via Field Calculator
Dalam rantai pasok industri tapioka, keputusan petani/lapak ditentukan oleh **Harga Bersih Riil** yang diterima setelah pemotongan kadar air, tanah, dan kotoran (rafaksi), bukan harga kotor (gross).

1. Buka Attribute Table layer titik ubi kayu: Klik kanan layer > **Open Attribute Table** (`F6`).
2. Aktifkan mode pengeditan dengan menekan ikon **Toggle Editing** (pensil kuning atau `Ctrl + E`).
3. Buka jendela **Field Calculator** (ikon sempoa di toolbar atas atau shortcut `Ctrl + I`).
4. Atur kolom konfigurasi:
   * Centang opsi: **Create a new field**.
   * **Output field name**: `harga_bersih`
   * **Output field type**: `Decimal number (real)` atau `Double`.
   * **Output field length**: `10`, **Precision**: `2`.
   * Pada panel **Expression**, masukkan rumus berikut:
     ```sql
     "harga_beli" * (1 - ("rafaksi_persen" / 100))
     ```
5. Klik tombol **OK**.
6. Periksa hasilnya pada tabel atribut. Contoh hasil kalkulasi:
   * PT Sorini Agro Asia: Harga Beli Rp 1.620, Rafaksi 19% $\rightarrow$ Harga Bersih = **Rp 1.312,20/kg**.
   * Lapak Singkong Terbanggi: Harga Beli Rp 1.280, Rafaksi 10% $\rightarrow$ Harga Bersih = **Rp 1.152,00/kg**.
7. Klik tombol **Save Edits** (disket pensil) dan matikan **Toggle Editing**.

---

### Langkah 3: Menampilkan & Menyesuaikan Jaringan Jalan BIG (Badan Informasi Geospasial)
Jaringan jalan digunakan sebagai lintasan riil angkutan ubi kayu menggunakan armada truk/colt diesel.

1. **Sumber Data**: Unduh data RBI (Rupa Bumi Indonesia) Skala 1:50.000 atau 1:25.000 dari geoportal resmi BIG di [tanahair.indonesia.go.id](https://tanahair.indonesia.go.id).
2. Cari layer vektor garis bernama `JALAN_LN_25K.shp` atau `JALAN_LN_50K.shp`.
3. Di QGIS: Masuk ke **Layer** > **Add Layer** > **Add Vector Layer...** > pilih file `.shp` jalan tersebut.
4. **Filter Jalan Utama**:
   * Klik kanan layer jalan > pilih **Filter...** (Query Builder).
   * Masukkan ekspresi untuk menyaring hanya jalan arteri dan kolektor penghubung pabrik:
     ```sql
     "REMARK" IN ('Jalan Arteri', 'Jalan Kolektor', 'Jalan Lain')
     ```
5. **Styling Kartografis Jalan**:
   * Buka *Layer Properties* > tab *Symbology*.
   * Atur warna menjadi abu-abu netral (`#94a3b8`), ketebalan garis `0.35 mm`. Warna netral ini penting agar jaringan jalan tidak menenggelamkan simbol titik harga.

---

### Langkah 4: Menghitung Jarak Antar-Titik (Distance Matrix)
Untuk memodelkan apakah margin selisih harga bersih mampu menutupi biaya solar/transportasi, hitung matriks jarak dari lapak pengumpul ke pabrik tujuan.

1. **Pisahkan Layer Lapak (Asal) dan Pabrik (Tujuan)**:
   * Buka Attribute Table titik ubi kayu > klik tombol *Select by Expression* (`ε`).
   * Ekspresi asal: `"jenis_pembeli" = 'Lapak Pengumpul'` $\rightarrow$ Klik kanan layer > **Export** > **Save Selected Features As...** dengan nama `lapak_asal.shp`.
   * Ekspresi tujuan: `"jenis_pembeli" = 'Pabrik Tapioka'` $\rightarrow$ Simpan dengan nama `pabrik_tujuan.shp`.
2. **Jalankan Tool Distance Matrix**:
   * Buka panel **Processing Toolbox** (`Ctrl + Alt + T`).
   * Cari: **Vector analysis** > **Distance matrix**.
   * **Input point layer**: `lapak_asal` (ID field: `nama_lokasi` atau `nama_titik`).
   * **Target point layer**: `pabrik_tujuan` (Target ID field: `nama_lokasi`).
   * **Matrix type**: Pilih `Linear (N*k x 3) distance matrix`.
   * **Use only the k nearest target points**: Isi `1` (untuk mencari pabrik terdekat) atau `3` (3 alternatif pabrik).
   * Klik **Run**.
3. Output berupa tabel yang berisi jarak tempuh garis lurus (dalam meter pada CRS UTM 48S).

---

### Langkah 5: Membuat Garis Panah Perpindahan Pemasok (Hub Lines & Arrow Symbology)
1. **Membuat Garis Hub Lines**:
   * Buka **Processing Toolbox** > cari **Join by lines (hub lines)**.
   * **Hub layer** (titik tujuan): `pabrik_tujuan` (Hub ID field: `nama_lokasi`).
   * **Spoke layer** (titik asal): `lapak_asal`.
   * Klik **Run**. QGIS akan menghasilkan layer garis baru penghubung lapak ke pabrik tujuan.
2. **Mengubah Simbol Garis Menjadi Panah Berarah (Arrow)**:
   * Klik kanan layer garis hasil hub lines > pilih **Properties** > tab **Symbology**.
   * Klik simbol `Simple Line`, lalu pada opsi **Symbol layer type**, ubah menjadi **Arrow**.
   * Atur parameter panah:
     * **Arrow type**: `Plain` (panah dengan kepala di ujung garis).
     * **Arrow width**: `0.8 mm`.
     * **Head width**: `2.2 mm`.
     * **Head length**: `3.0 mm`.
     * **Color**: Pilih warna oranye/amber (`#d97706` atau `#b45309`) dengan garis tepi gelap.
   * Panah akan secara otomatis menunjuk dari titik lapak harga rendah menuju pabrik dengan harga bersih yang lebih tinggi.

---

### Langkah 6: Mengatur Simbologi Warna Merah, Kuning, Hijau (Traffic Light RAG)
1. Klik kanan layer titik sentra ubi kayu > pilih **Properties** > tab **Symbology**.
2. Ubah tipe renderer di bagian paling atas dari *Single Symbol* menjadi **Graduated**.
3. Konfigurasi parameter:
   * **Value**: Pilih field `harga_bersih`.
   * **Color ramp**: Pilih **RdYlGn** (*Red - Yellow - Green*). Jika warna hijau berada di bawah, klik kanan Color Ramp > centang **Invert Color Ramp**.
   * **Mode**: Pilih **Natural Breaks (Jenks)** atau **Pretty Breaks**.
   * **Classes**: Isi `3` kelas.
4. **Klasifikasi Rentang Nilai & Makna Rantai Pasok**:
   * 🔴 **Merah (< Rp 1.150)**:
     * *Label*: `Daya Tarik Rendah (< Rp 1.150)`
     * *Interpretasi*: Lapak lokal dengan harga bersih rendah. Rentan kehilangan pasokan bahan baku karena petani lebih memilih menjual ke luar wilayah.
   * 🟡 **Kuning (Rp 1.150 - Rp 1.249)**:
     * *Label*: `Daya Tarik Sedang (Rp 1.150 - 1.249)`
     * *Interpretasi*: Harga sedang/moderat. Stabil untuk pasokan lokal jarak dekat.
   * 🟢 **Hijau (≥ Rp 1.250)**:
     * *Label*: `Daya Tarik Tinggi (≥ Rp 1.250)`
     * *Interpretasi*: Pabrik tapioka besar penawar harga bersih tertinggi yang menjadi magnet penarik pasokan dari berbagai kabupaten.
5. **Membedakan Bentuk Ikon (Pabrik vs Lapak)**:
   * Gunakan simbologi gabungan atau pisahkan menjadi dua layer:
     * **Pabrik Tapioka**: Bentuk **Square** (Kotak) ukuran `4.0 mm`.
     * **Lapak Pengumpul**: Bentuk **Circle** (Lingkaran) ukuran `2.8 mm`.
6. Klik **Apply** lalu **OK**. Peta tematik analisis spasial rantai pasok ubi kayu Anda siap disajikan atau diekspor melalui Print Layout!
