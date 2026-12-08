
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const readJSON = (filename) => {
    const filePath = path.join(__dirname, filename);

    if (!fs.existsSync(filePath)) {
        throw new Error(`File tidak ditemukan: ${filename}`);
    }

    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
};

async function main() {
    // Membaca data sumber
    const pabrik = readJSON('direktori_pabrik.json');
    const periode = readJSON('periode_data.json');
    const sentraGeo = readJSON('titik_sentra_ubi_kayu.geojson');

    const titik = sentraGeo.features.map(f => f.properties);

    const totalRiwayat = titik.reduce(
        (total, item) =>
            total + Object.keys(item.riwayat_harga || {}).length,
        0
    );

    console.log('Memeriksa data sumber...');
    console.log('Direktori pabrik:', pabrik.length);
    console.log('Periode harga:', periode.length);
    console.log('Titik sentra:', titik.length);
    console.log('Riwayat harga:', totalRiwayat);

    const client = new Client({
        host: '127.0.0.1',
        port: 5432,
        database: 'db_ubikayu_lampung',
        user: 'postgres',
        password: ''
    });

    await client.connect();

    try {
        await client.query('BEGIN');

        // 1. IMPORT PERIODE HARGA
        console.log('\nMengimpor periode harga...');

        for (const x of periode) {
            await client.query(`
                INSERT INTO periode_harga (
                    kode_periode,
                    tanggal_lengkap,
                    nama_periode,
                    label_singkat,
                    tahun_bps,
                    regulasi,
                    sumber_umum,
                    threshold_tinggi,
                    threshold_sedang,
                    catatan_tinggi,
                    catatan_sedang,
                    catatan_rendah,
                    tahun_data
                )
                VALUES (
                    $1,$2,$3,$4,$5,$6,$7,
                    $8,$9,$10,$11,$12,$13
                )
                ON CONFLICT (kode_periode)
                DO UPDATE SET
                    nama_periode = EXCLUDED.nama_periode,
                    label_singkat = EXCLUDED.label_singkat,
                    tahun_bps = EXCLUDED.tahun_bps,
                    threshold_tinggi = EXCLUDED.threshold_tinggi,
                    threshold_sedang = EXCLUDED.threshold_sedang
            `, [
                x.kode_periode,
                x.tanggal_lengkap,
                x.nama_periode,
                x.label_singkat,
                x.tahun_bps,
                x.regulasi,
                x.sumber_umum,
                x.threshold_tinggi,
                x.threshold_sedang,
                x.catatan_tinggi,
                x.catatan_sedang,
                x.catatan_rendah,
                x.tahun_data
            ]);
        }

        // 2. IMPORT DIREKTORI PABRIK
        console.log('Mengimpor direktori pabrik...');

        for (const x of pabrik) {
            await client.query(`
                INSERT INTO direktori_pabrik (
                    kode_pabrik,
                    kabupaten,
                    kecamatan,
                    nama_perusahaan,
                    lokasi_unit,
                    status_operasional,
                    sumber_verifikasi,
                    latitude,
                    longitude,
                    keyakinan_lokasi,
                    sumber_koordinat,
                    siap_impor
                )
                VALUES (
                    $1,$2,$3,$4,$5,$6,
                    $7,$8,$9,$10,$11,$12
                )
                ON CONFLICT (kode_pabrik)
                DO UPDATE SET
                    nama_perusahaan = EXCLUDED.nama_perusahaan,
                    kabupaten = EXCLUDED.kabupaten,
                    latitude = EXCLUDED.latitude,
                    longitude = EXCLUDED.longitude
            `, [
                x.kode_pabrik,
                x.kabupaten,
                x.kecamatan,
                x.nama_perusahaan,
                x.lokasi,
                x.status,
                x.sumber,
                x.latitude,
                x.longitude,
                x.keyakinan_lokasi,
                x.sumber_koordinat,
                x.siap_impor
            ]);
        }

        // 3. IMPORT TITIK SENTRA
        console.log('Mengimpor titik sentra...');

        for (const x of titik) {
            await client.query(`
                INSERT INTO titik_sentra_ubikayu (
                    id,
                    kode_pabrik,
                    nama_lokasi,
                    jenis_pembeli,
                    kabupaten,
                    kecamatan,
                    produksi_kab_ton,
                    keyakinan_lokasi,
                    sumber_koordinat,
                    harga_beli,
                    rafaksi_persen,
                    harga_bersih,
                    sumber_data,
                    latitude,
                    longitude,
                    periode_data,
                    jenis_data,
                    periode_mulai
                )
                VALUES (
                    $1,$2,$3,$4,$5,$6,$7,$8,$9,
                    $10,$11,$12,$13,$14,$15,$16,$17,$18
                )
                ON CONFLICT (id)
                DO UPDATE SET
                    kode_pabrik = EXCLUDED.kode_pabrik,
                    nama_lokasi = EXCLUDED.nama_lokasi,
                    kabupaten = EXCLUDED.kabupaten,
                    harga_beli = EXCLUDED.harga_beli,
                    latitude = EXCLUDED.latitude,
                    longitude = EXCLUDED.longitude,
                    periode_data = EXCLUDED.periode_data,
                    jenis_data = EXCLUDED.jenis_data,
                    periode_mulai = EXCLUDED.periode_mulai
            `, [
                x.id,
                x.kode_pabrik,
                x.nama_lokasi,
                x.jenis_pembeli,
                x.kabupaten,
                x.kecamatan,
                x.produksi_kab_ton,
                x.keyakinan_lokasi,
                x.sumber_koordinat,
                x.harga_beli,
                x.rafaksi_persen,
                x.harga_bersih,
                x.sumber_data,
                x.lat,
                x.lng,
                x.periode_data,
                x.jenis_data,
                x.periode_mulai
            ]);

            // 4. IMPORT RIWAYAT HARGA
            for (const [kodePeriode, h] of Object.entries(
                x.riwayat_harga || {}
            )) {
                await client.query(`
                    INSERT INTO harga_histori_ubikayu (
                        titik_id,
                        kode_periode,
                        jenis_data,
                        is_dummy,
                        harga_beli,
                        rafaksi_persen,
                        sumber_data
                    )
                    VALUES ($1,$2,$3,$4,$5,$6,$7)
                    ON CONFLICT (titik_id, kode_periode)
                    DO UPDATE SET
                        jenis_data = EXCLUDED.jenis_data,
                        is_dummy = EXCLUDED.is_dummy,
                        harga_beli = EXCLUDED.harga_beli,
                        rafaksi_persen = EXCLUDED.rafaksi_persen,
                        sumber_data = EXCLUDED.sumber_data
                `, [
                    x.id,
                    kodePeriode,
                    h.jenis_data || 'Harga tercatat',
                    Boolean(h.is_dummy),
                    h.harga_beli,
                    h.rafaksi_persen ?? 0,
                    h.sumber_data || x.sumber_data
                ]);
            }
        }

        // Menyesuaikan nomor ID otomatis
        await client.query(`
            SELECT setval(
                pg_get_serial_sequence(
                    'titik_sentra_ubikayu', 'id'
                ),
                COALESCE(
                    (SELECT MAX(id) FROM titik_sentra_ubikayu),
                    1
                ),
                EXISTS (
                    SELECT 1 FROM titik_sentra_ubikayu
                )
            )
        `);

        // 5. VALIDASI DATA
        const hasil = await client.query(`
            SELECT
                (SELECT COUNT(*) FROM direktori_pabrik) AS pabrik,
                (SELECT COUNT(*) FROM periode_harga) AS periode,
                (SELECT COUNT(*) FROM titik_sentra_ubikayu) AS titik,
                (SELECT COUNT(*) FROM harga_histori_ubikayu) AS riwayat
        `);

        const data = hasil.rows[0];

        if (
            Number(data.pabrik) < 25 ||
            Number(data.periode) < 48 ||
            Number(data.titik) < 18 ||
            Number(data.riwayat) < 864
        ) {
            throw new Error('Validasi jumlah data tidak terpenuhi.');
        }

        await client.query('COMMIT');

        console.log('\n================================');
        console.log('IMPORT DATA BERHASIL!');
        console.log('================================');
        console.table([
            { tabel: 'direktori_pabrik', jumlah: data.pabrik },
            { tabel: 'periode_harga', jumlah: data.periode },
            { tabel: 'titik_sentra_ubikayu', jumlah: data.titik },
            { tabel: 'harga_histori_ubikayu', jumlah: data.riwayat }
        ]);

        console.log('Database: db_ubikayu_lampung');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('\nIMPORT GAGAL:', error.message);
        console.error('Transaksi dibatalkan.');
    } finally {
        await client.end();
    }
}

main().catch(error => {
    console.error('Koneksi gagal:', error.message);
    process.exitCode = 1;
});
