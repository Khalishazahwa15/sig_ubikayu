const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// -----------------------------------------------------------------------------
// KONEKSI DATABASE POSTGRESQL + POSTGIS (DENGAN FALLBACK CERDAS KE GEOJSON FILE)
// -----------------------------------------------------------------------------
let pgPool = null;
let usePostgres = false;
let pgStatusMessage = 'Mode File GeoJSON/JSON Lokal (PostgreSQL tidak aktif)';

try {
    const { Pool } = require('pg');
    pgPool = new Pool({
        connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/db_ubikayu_lampung',
        connectionTimeoutMillis: 2000
    });

    pgPool.query('SELECT postgis_version()', (err, res) => {
        if (!err && res) {
            usePostgres = true;
            pgStatusMessage = `PostgreSQL + PostGIS (db_ubikayu_lampung | ${res.rows[0].postgis_version})`;
            console.log('✅ Terhubung ke PostgreSQL + PostGIS (db_ubikayu_lampung)');
            console.log('   PostGIS Version:', res.rows[0].postgis_version);
        } else {
            console.log('ℹ️ PostgreSQL belum terhubung/belum aktif. Mode: Dynamic GeoJSON/JSON File Storage Aktif.');
        }
    });
} catch (e) {
    console.log('ℹ️ Driver pg tidak aktif. Mode: Dynamic GeoJSON/JSON File Storage Aktif.');
}

// -----------------------------------------------------------------------------
// HELPER FILE STORAGE & SPASIAL
// -----------------------------------------------------------------------------
const TITIK_FILE = path.join(__dirname, 'titik_sentra_ubi_kayu.geojson');
const BOUNDARY_FILE = path.join(__dirname, 'batas_kabupaten_lampung.geojson');
const PERIODE_FILE = path.join(__dirname, 'periode_data.json');
const DIREKTORI_FILE = path.join(__dirname, 'direktori_pabrik.json');

let lampungBoundaryData = null;
function loadLampungBoundary() {
    if (!lampungBoundaryData) {
        lampungBoundaryData = JSON.parse(fs.readFileSync(BOUNDARY_FILE, 'utf8'));
    }
    return lampungBoundaryData;
}

function loadLocalTitikData() {
    return JSON.parse(fs.readFileSync(TITIK_FILE, 'utf8'));
}

function saveLocalTitikData(data) {
    fs.writeFileSync(TITIK_FILE, JSON.stringify(data, null, 2));
}

function loadLocalPeriodeData() {
    if (!fs.existsSync(PERIODE_FILE)) return [];
    return JSON.parse(fs.readFileSync(PERIODE_FILE, 'utf8'));
}

function saveLocalPeriodeData(data) {
    fs.writeFileSync(PERIODE_FILE, JSON.stringify(data, null, 2));
}

function loadLocalDirektori() {
    if (!fs.existsSync(DIREKTORI_FILE)) return [];
    return JSON.parse(fs.readFileSync(DIREKTORI_FILE, 'utf8'));
}

function isPointInRing(pt, ring) {
    const x = pt[0], y = pt[1];
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const xi = ring[i][0], yi = ring[i][1];
        const xj = ring[j][0], yj = ring[j][1];
        const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

function isPointInPolygon(pt, polygonCoords) {
    if (!polygonCoords || polygonCoords.length === 0) return false;
    if (!isPointInRing(pt, polygonCoords[0])) return false;
    for (let i = 1; i < polygonCoords.length; i++) {
        if (isPointInRing(pt, polygonCoords[i])) return false;
    }
    return true;
}

function isPointInMultiPolygon(pt, multiPolyCoords) {
    if (!multiPolyCoords) return false;
    for (const poly of multiPolyCoords) {
        if (isPointInPolygon(pt, poly)) return true;
    }
    return false;
}

function checkPointInsideLampung(lat, lng) {
    const boundary = loadLampungBoundary();
    const pt = [Number(lng), Number(lat)];
    for (const feature of boundary.features) {
        const geom = feature.geometry;
        if (geom.type === 'Polygon' && isPointInPolygon(pt, geom.coordinates)) return feature;
        if (geom.type === 'MultiPolygon' && isPointInMultiPolygon(pt, geom.coordinates)) return feature;
    }
    return null;
}

function calcDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
}

function computeHargaBersih(hargaBeli, rafaksiPersen) {
    const hb = parseFloat(hargaBeli) || 0;
    const rf = parseFloat(rafaksiPersen) || 0;
    return Number((hb * (1.0 - (rf / 100.0))).toFixed(2));
}

async function getAllPeriods() {
    if (usePostgres) {
        try {
            const res = await pgPool.query('SELECT * FROM periode_harga ORDER BY kode_periode ASC');
            if (res.rows.length > 0) {
                return res.rows.map(r => ({
                    ...r,
                    threshold_tinggi: Number(r.threshold_tinggi),
                    threshold_sedang: Number(r.threshold_sedang)
                }));
            }
        } catch (err) {
            console.error('Postgres periode_harga fallback to JSON:', err.message);
        }
    }
    return loadLocalPeriodeData();
}

function resolvePeriodConfig(periods, requestedPeriod) {
    if (!periods || periods.length === 0) {
        return {
            kode_periode: requestedPeriod || '2026-08',
            nama_periode: requestedPeriod || '2026-08',
            tahun_bps: '2025',
            threshold_tinggi: 1900,
            threshold_sedang: 1750
        };
    }
    const req = String(requestedPeriod || '').trim();
    if (!req) return periods[periods.length - 1];
    let found = periods.find(p => p.kode_periode === req);
    if (!found) {
        found = periods.find(p => p.kode_periode.startsWith(req));
    }
    return found || periods[periods.length - 1];
}

function applyPeriodParameters(props, periodConfig) {
    const code = periodConfig.kode_periode;
    const historyMap = props.riwayat_harga || {};
    const entry = historyMap[code];

    if (entry && entry.harga_beli !== null && entry.harga_beli !== undefined && Number(entry.harga_beli) > 0) {
        const hb = parseFloat(entry.harga_beli);
        const rf = parseFloat(entry.rafaksi_persen) || 0;
        return {
            harga_beli: hb,
            rafaksi_persen: rf,
            harga_bersih: computeHargaBersih(hb, rf),
            periode_data: code,
            jenis_data: entry.jenis_data || 'Harga tercatat',
            sumber_data: entry.sumber_data || periodConfig.sumber_umum || props.sumber_data
        };
    }

    return {
        harga_beli: null,
        rafaksi_persen: null,
        harga_bersih: null,
        periode_data: code,
        jenis_data: 'Belum ada data',
        sumber_data: 'Belum ada data harga tercatat pada periode ini'
    };
}

function getKelasHarga(hargaBersih, periodConfig) {
    if (hargaBersih === null || hargaBersih === undefined || isNaN(hargaBersih) || Number(hargaBersih) <= 0) {
        return { kelas: 'Belum Ada Data', kode_warna: 'Abu-abu', hex: '#94a3b8' };
    }
    const tinggi = Number(periodConfig.threshold_tinggi) || 1000;
    const sedang = Number(periodConfig.threshold_sedang) || 945;

    if (hargaBersih >= tinggi) return { kelas: 'Tinggi', kode_warna: 'Hijau', hex: '#16a34a' };
    if (hargaBersih >= sedang) return { kelas: 'Sedang', kode_warna: 'Kuning', hex: '#eab308' };
    return { kelas: 'Rendah', kode_warna: 'Merah', hex: '#dc2626' };
}

// -----------------------------------------------------------------------------
// ENDPOINTS REST API
// -----------------------------------------------------------------------------

// 0. GET /api/status: Informasi Database Aktif
app.get('/api/status', (req, res) => {
    res.json({
        storage_mode: usePostgres ? 'postgres' : 'geojson',
        database_name: usePostgres ? 'db_ubikayu_lampung' : 'titik_sentra_ubi_kayu.geojson + periode_data.json',
        postgis_active: usePostgres,
        message: pgStatusMessage
    });
});

// 1. GET /api/periode: Daftar semua periode historis
app.get('/api/periode', async (req, res) => {
    try {
        const periods = await getAllPeriods();
        res.json({
            storage_mode: usePostgres ? 'postgres' : 'geojson',
            periods
        });
    } catch (err) {
        res.status(500).json({ error: 'Gagal memuat periode: ' + err.message });
    }
});

// 1b. POST /api/periode: Tambah periode historis baru secara dinamis
app.post('/api/periode', async (req, res) => {
    const {
        kode_periode,
        tanggal_lengkap,
        nama_periode,
        label_singkat,
        tahun_bps,
        regulasi,
        sumber_umum,
        harga_beli_awal,
        rafaksi_awal,
        threshold_tinggi,
        threshold_sedang
    } = req.body;

    const code = String(kode_periode || '').trim();
    if (!code || !nama_periode) {
        return res.status(400).json({ error: 'kode_periode (mis. 2026-12) dan nama_periode wajib diisi!' });
    }

    const hbInit = parseFloat(harga_beli_awal) || 2250;
    const rfInit = parseFloat(rafaksi_awal) || 15;
    const netInit = computeHargaBersih(hbInit, rfInit);

    const tTinggi = threshold_tinggi !== undefined && threshold_tinggi !== ''
        ? parseFloat(threshold_tinggi)
        : Math.round(netInit * 1.02);
    const tSedang = threshold_sedang !== undefined && threshold_sedang !== ''
        ? parseFloat(threshold_sedang)
        : Math.round(netInit * 0.98);

    const newPeriod = {
        kode_periode: code,
        tanggal_lengkap: (tanggal_lengkap || code).trim(),
        nama_periode: nama_periode.trim(),
        label_singkat: (label_singkat || code).trim(),
        tahun_bps: String(tahun_bps || '2025'),
        regulasi: (regulasi || nama_periode).trim(),
        sumber_umum: (sumber_umum || 'Input Pengguna WebGIS').trim(),
        threshold_tinggi: tTinggi,
        threshold_sedang: tSedang,
        catatan_tinggi: `Harga Tinggi (≥ Rp ${tTinggi.toLocaleString('id-ID')}/Kg)`,
        catatan_sedang: `Harga Sedang (Rp ${tSedang.toLocaleString('id-ID')} – ${(tTinggi - 1).toLocaleString('id-ID')}/Kg)`,
        catatan_rendah: `Harga Rendah (< Rp ${tSedang.toLocaleString('id-ID')}/Kg)`
    };

    if (usePostgres) {
        try {
            await pgPool.query(
                `INSERT INTO periode_harga
                (kode_periode, tanggal_lengkap, nama_periode, label_singkat, tahun_bps, regulasi, sumber_umum, threshold_tinggi, threshold_sedang, catatan_tinggi, catatan_sedang, catatan_rendah)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
                ON CONFLICT (kode_periode) DO UPDATE SET
                    tanggal_lengkap = EXCLUDED.tanggal_lengkap,
                    nama_periode = EXCLUDED.nama_periode,
                    label_singkat = EXCLUDED.label_singkat,
                    tahun_bps = EXCLUDED.tahun_bps,
                    regulasi = EXCLUDED.regulasi,
                    sumber_umum = EXCLUDED.sumber_umum,
                    threshold_tinggi = EXCLUDED.threshold_tinggi,
                    threshold_sedang = EXCLUDED.threshold_sedang`,
                [
                    newPeriod.kode_periode, newPeriod.tanggal_lengkap, newPeriod.nama_periode, newPeriod.label_singkat,
                    newPeriod.tahun_bps, newPeriod.regulasi, newPeriod.sumber_umum,
                    newPeriod.threshold_tinggi, newPeriod.threshold_sedang,
                    newPeriod.catatan_tinggi, newPeriod.catatan_sedang, newPeriod.catatan_rendah
                ]
            );

            await pgPool.query(
                `INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
                 SELECT id, $1, 'Harga tercatat', $2, $3, $4 FROM titik_sentra_ubikayu
                 ON CONFLICT (titik_id, kode_periode) DO NOTHING`,
                [code, hbInit, rfInit, newPeriod.sumber_umum]
            );
        } catch (err) {
            console.error('Postgres insert periode error:', err.message);
        }
    }

    // Sinkronkan juga ke file JSON/GeoJSON lokal agar konsisten
    try {
        const periods = loadLocalPeriodeData();
        const existingIdx = periods.findIndex(p => p.kode_periode === code);
        if (existingIdx >= 0) {
            periods[existingIdx] = newPeriod;
        } else {
            periods.push(newPeriod);
            periods.sort((a, b) => a.kode_periode.localeCompare(b.kode_periode));
        }
        saveLocalPeriodeData(periods);

        const geojson = loadLocalTitikData();
        geojson.features.forEach(f => {
            if (!f.properties.riwayat_harga) f.properties.riwayat_harga = {};
            if (!f.properties.riwayat_harga[code]) {
                f.properties.riwayat_harga[code] = {
                    harga_beli: hbInit,
                    rafaksi_persen: rfInit,
                    harga_bersih: netInit,
                    jenis_data: 'Harga tercatat',
                    sumber_data: newPeriod.sumber_umum
                };
            }
        });
        saveLocalTitikData(geojson);

        res.status(201).json({
            message: `Periode ${code} berhasil ditambahkan!`,
            storage_mode: usePostgres ? 'postgres' : 'geojson',
            period: newPeriod
        });
    } catch (err) {
        res.status(500).json({ error: 'Gagal menyimpan periode baru: ' + err.message });
    }
});

// 2. GET /api/direktori: Master direktori 25 pabrik pengolahan tapioka
app.get('/api/direktori', async (req, res) => {
    if (usePostgres) {
        try {
            const result = await pgPool.query('SELECT * FROM direktori_pabrik ORDER BY kode_pabrik ASC');
            return res.json({ storage_mode: 'postgres', data: result.rows });
        } catch (err) {
            console.error('Postgres direktori fallback:', err.message);
        }
    }
    res.json({ storage_mode: 'geojson', data: loadLocalDirektori() });
});

// 3. GET /api/titik-sentra: Mengambil seluruh titik ubi kayu sesuai periode
app.get('/api/titik-sentra', async (req, res) => {
    const periods = await getAllPeriods();
    const periodConfig = resolvePeriodConfig(periods, req.query.period);
    const activeCode = periodConfig.kode_periode;

    if (usePostgres) {
        try {
            const query = `
                SELECT json_build_object(
                    'type', 'FeatureCollection',
                    'storage_mode', 'postgres',
                    'periode', $1::text,
                    'features', COALESCE(json_agg(
                        json_build_object(
                            'type', 'Feature',
                            'id', t.id,
                            'geometry', ST_AsGeoJSON(t.geom)::json,
                            'properties', json_build_object(
                                'id', t.id,
                                'kode_pabrik', t.kode_pabrik,
                                'nama_lokasi', t.nama_lokasi,
                                'jenis_pembeli', t.jenis_pembeli,
                                'kabupaten', t.kabupaten,
                                'kecamatan', t.kecamatan,
                                'produksi_kab_ton', t.produksi_kab_ton,
                                'keyakinan_lokasi', t.keyakinan_lokasi,
                                'sumber_koordinat', t.sumber_koordinat,
                                'periode_data', $1::text,
                                'harga_beli', h.harga_beli,
                                'rafaksi_persen', h.rafaksi_persen,
                                'harga_bersih', h.harga_bersih,
                                'jenis_data', COALESCE(h.jenis_data, 'Belum ada data'),
                                'sumber_data', COALESCE(h.sumber_data, 'Belum ada data harga tercatat pada periode ini'),
                                'kelas_harga', CASE 
                                    WHEN h.harga_bersih IS NULL THEN 'Belum Ada Data (Abu-abu)'
                                    WHEN h.harga_bersih >= $2 THEN 'Tinggi (Hijau)'
                                    WHEN h.harga_bersih >= $3 THEN 'Sedang (Kuning)'
                                    ELSE 'Rendah (Merah)'
                                END
                            )
                        ) ORDER BY t.id ASC
                    ), '[]'::json)
                ) as geojson
                FROM titik_sentra_ubikayu t
                LEFT JOIN harga_histori_ubikayu h
                    ON h.titik_id = t.id AND h.kode_periode = $1;
            `;
            const result = await pgPool.query(query, [
                activeCode,
                periodConfig.threshold_tinggi,
                periodConfig.threshold_sedang
            ]);
            return res.json(result.rows[0].geojson);
        } catch (err) {
            console.error('Postgres error, falling back to local file:', err.message);
        }
    }

    try {
        const geojson = loadLocalTitikData();
        geojson.storage_mode = 'geojson';
        geojson.periode = activeCode;
        geojson.features.forEach(f => {
            const p = applyPeriodParameters(f.properties, periodConfig);
            f.properties.harga_beli = p.harga_beli;
            f.properties.rafaksi_persen = p.rafaksi_persen;
            f.properties.harga_bersih = p.harga_bersih;
            f.properties.periode_data = p.periode_data;
            f.properties.jenis_data = p.jenis_data;
            f.properties.sumber_data = p.sumber_data;

            const k = getKelasHarga(p.harga_bersih, periodConfig);
            f.properties.kelas_harga = `${k.kelas} (${k.kode_warna})`;
        });
        res.json(geojson);
    } catch (err) {
        res.status(500).json({ error: 'Gagal memuat titik sentra: ' + err.message });
    }
});

// 4. GET /api/kabupaten: Batas administrasi & produksi ton ubi kayu BPS (Choropleth)
app.get('/api/kabupaten', async (req, res) => {
    try {
        const raw = fs.readFileSync(BOUNDARY_FILE, 'utf8');
        res.json(JSON.parse(raw));
    } catch (err) {
        res.status(500).json({ error: 'Gagal memuat data kabupaten: ' + err.message });
    }
});

// 5. GET /api/perpindahan-pemasok: Menghasilkan garis panah perpindahan dinamis
app.get('/api/perpindahan-pemasok', async (req, res) => {
    const maxRadiusKm = parseFloat(req.query.max_radius_km) || 100.0;
    const periods = await getAllPeriods();
    const periodConfig = resolvePeriodConfig(periods, req.query.period);
    const activeCode = periodConfig.kode_periode;

    if (usePostgres) {
        try {
            const query = `
                SELECT json_build_object(
                    'type', 'FeatureCollection',
                    'features', COALESCE(json_agg(
                        json_build_object(
                            'type', 'Feature',
                            'geometry', ST_AsGeoJSON(geom)::json,
                            'properties', json_build_object(
                                'id_asal', id_asal,
                                'nama_asal', nama_asal,
                                'jenis_asal', jenis_asal,
                                'harga_bersih_asal', harga_bersih_asal,
                                'id_tujuan', id_tujuan,
                                'nama_tujuan', nama_tujuan,
                                'jenis_tujuan', jenis_tujuan,
                                'harga_bersih_tujuan', harga_bersih_tujuan,
                                'selisih_harga_bersih', selisih_harga_bersih,
                                'jarak_km', jarak_km,
                                'gradien_keuntungan', gradien_keuntungan
                            )
                        )
                    ), '[]'::json)
                ) as geojson FROM fn_potensi_perpindahan_pemasok($1, $2);
            `;
            const result = await pgPool.query(query, [maxRadiusKm, activeCode]);
            return res.json(result.rows[0].geojson);
        } catch (err) {
            console.error('Postgres function error, falling back to algorithmic vector:', err.message);
        }
    }

    try {
        const titikGeo = loadLocalTitikData();
        const nodes = titikGeo.features
            .map(f => {
                const p = applyPeriodParameters(f.properties, periodConfig);
                return {
                    id: f.properties.id || f.properties.kode_pabrik,
                    nama_lokasi: f.properties.nama_lokasi,
                    jenis_pembeli: f.properties.jenis_pembeli,
                    harga_bersih: p.harga_bersih,
                    lat: f.geometry.coordinates[1],
                    lng: f.geometry.coordinates[0]
                };
            })
            .filter(n => n.harga_bersih !== null && n.harga_bersih > 0);

        const lines = [];
        nodes.forEach(asal => {
            let bestTujuan = null;
            let bestGradient = 0;
            let bestDiff = 0;
            let bestDist = 0;

            nodes.forEach(tujuan => {
                if (asal.id === tujuan.id) return;
                if (tujuan.harga_bersih > asal.harga_bersih) {
                    const distKm = calcDistanceKm(asal.lat, asal.lng, tujuan.lat, tujuan.lng);
                    if (distKm <= maxRadiusKm) {
                        const diff = Number((tujuan.harga_bersih - asal.harga_bersih).toFixed(2));
                        const gradient = diff / Math.max(distKm, 1.0);
                        if (gradient > bestGradient) {
                            bestGradient = gradient;
                            bestTujuan = tujuan;
                            bestDiff = diff;
                            bestDist = distKm;
                        }
                    }
                }
            });

            if (bestTujuan) {
                lines.push({
                    type: 'Feature',
                    geometry: {
                        type: 'LineString',
                        coordinates: [
                            [asal.lng, asal.lat],
                            [bestTujuan.lng, bestTujuan.lat]
                        ]
                    },
                    properties: {
                        id_asal: asal.id,
                        nama_asal: asal.nama_lokasi,
                        jenis_asal: asal.jenis_pembeli,
                        harga_bersih_asal: asal.harga_bersih,
                        id_tujuan: bestTujuan.id,
                        nama_tujuan: bestTujuan.nama_lokasi,
                        jenis_tujuan: bestTujuan.jenis_pembeli,
                        harga_bersih_tujuan: bestTujuan.harga_bersih,
                        selisih_harga_bersih: bestDiff,
                        jarak_km: bestDist,
                        gradien_keuntungan: Number(bestGradient.toFixed(3))
                    }
                });
            }
        });

        res.json({
            type: 'FeatureCollection',
            features: lines
        });
    } catch (err) {
        res.status(500).json({ error: 'Gagal menghasilkan vektor perpindahan: ' + err.message });
    }
});

// 6. POST /api/titik-sentra: CREATE Titik Sentra Ubi Kayu Baru (mendukung periode)
app.post('/api/titik-sentra', async (req, res) => {
    const {
        kode_pabrik,
        nama_lokasi,
        jenis_pembeli,
        kabupaten,
        kecamatan,
        harga_beli,
        rafaksi_persen,
        latitude,
        longitude,
        sumber_data,
        periode
    } = req.body;

    if (!nama_lokasi || !jenis_pembeli || !kabupaten || !harga_beli || latitude === undefined || longitude === undefined) {
        return res.status(400).json({ error: 'Semua atribut wajib (nama_lokasi, jenis_pembeli, kabupaten, harga_beli, latitude, longitude) harus diisi!' });
    }

    const periods = await getAllPeriods();
    const periodConfig = resolvePeriodConfig(periods, periode);
    const activeCode = periodConfig.kode_periode;

    const hb = parseFloat(harga_beli);
    const rf = parseFloat(rafaksi_persen) || 0.0;
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const hb_net = computeHargaBersih(hb, rf);
    const sumber = sumber_data || 'Input Pengguna WebGIS';

    const kabFeature = checkPointInsideLampung(lat, lng);
    if (!kabFeature) {
        return res.status(400).json({
            error: 'Koordinat lokasi (Lat: ' + lat + ', Lng: ' + lng + ') berada di luar batas wilayah Provinsi Lampung! Penambahan titik baru dibatalkan.'
        });
    }

    if (usePostgres) {
        try {
            const insertTitik = `
                INSERT INTO titik_sentra_ubikayu 
                (kode_pabrik, nama_lokasi, jenis_pembeli, kabupaten, kecamatan, harga_beli, rafaksi_persen, sumber_data, latitude, longitude, geom)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, ST_SetSRID(ST_MakePoint($10, $9), 4326))
                RETURNING id, nama_lokasi, harga_bersih;
            `;
            const result = await pgPool.query(insertTitik, [
                kode_pabrik || null, nama_lokasi, jenis_pembeli, kabupaten, kecamatan || '-',
                hb, rf, sumber, lat, lng
            ]);
            const created = result.rows[0];

            await pgPool.query(
                `INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
                 VALUES ($1, $2, 'Harga tercatat (input WebGIS)', $3, $4, $5)
                 ON CONFLICT (titik_id, kode_periode) DO UPDATE SET
                    harga_beli = EXCLUDED.harga_beli,
                    rafaksi_persen = EXCLUDED.rafaksi_persen,
                    sumber_data = EXCLUDED.sumber_data`,
                [created.id, activeCode, hb, rf, sumber]
            );

            return res.status(201).json({
                message: `Titik sentra berhasil ditambahkan ke PostGIS (db_ubikayu_lampung) pada periode ${activeCode}!`,
                storage_mode: 'postgres',
                data: created
            });
        } catch (err) {
            console.error('Postgres insert error:', err.message);
        }
    }

    try {
        const geojson = loadLocalTitikData();
        const newId = (geojson.features.length ? Math.max(...geojson.features.map(f => Number(f.properties.id) || 0)) : 0) + 1;

        const riwayat = {};
        riwayat[activeCode] = {
            harga_beli: hb,
            rafaksi_persen: rf,
            harga_bersih: hb_net,
            jenis_data: 'Harga tercatat (input WebGIS)',
            sumber_data: sumber
        };

        const newFeature = {
            type: 'Feature',
            id: newId,
            geometry: {
                type: 'Point',
                coordinates: [lng, lat]
            },
            properties: {
                id: newId,
                kode_pabrik: kode_pabrik || `PBR-USR-${String(newId).padStart(2, '0')}`,
                nama_lokasi: nama_lokasi,
                jenis_pembeli: jenis_pembeli,
                kabupaten: kabupaten,
                kecamatan: kecamatan || '-',
                produksi_kab_ton: 0,
                lat: lat,
                lng: lng,
                periode_data: activeCode,
                harga_beli: hb,
                rafaksi_persen: rf,
                harga_bersih: hb_net,
                sumber_data: sumber,
                riwayat_harga: riwayat
            }
        };

        geojson.features.push(newFeature);
        saveLocalTitikData(geojson);

        res.status(201).json({
            message: `Titik sentra berhasil ditambahkan ke berkas GeoJSON pada periode ${activeCode}!`,
            storage_mode: 'geojson',
            data: newFeature.properties
        });
    } catch (err) {
        res.status(500).json({ error: 'Gagal menambahkan titik: ' + err.message });
    }
});

// 7. PUT /api/titik-sentra/:id: UPDATE Harga Beli / Rafaksi Titik Sentra per Periode
app.put('/api/titik-sentra/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { harga_beli, rafaksi_persen, nama_lokasi, periode, sumber_data } = req.body;

    if (isNaN(id)) return res.status(400).json({ error: 'ID tidak valid' });

    const periods = await getAllPeriods();
    const periodConfig = resolvePeriodConfig(periods, periode);
    const activeCode = periodConfig.kode_periode;

    if (usePostgres) {
        try {
            const updateMaster = await pgPool.query(
                `UPDATE titik_sentra_ubikayu
                 SET nama_lokasi = COALESCE($1, nama_lokasi)
                 WHERE id = $2
                 RETURNING id, nama_lokasi, harga_beli, rafaksi_persen, harga_bersih`,
                [nama_lokasi, id]
            );
            if (updateMaster.rows.length === 0) return res.status(404).json({ error: 'Titik tidak ditemukan' });

            const hbVal = harga_beli !== undefined ? parseFloat(harga_beli) : parseFloat(updateMaster.rows[0].harga_beli);
            const rfVal = rafaksi_persen !== undefined ? parseFloat(rafaksi_persen) : parseFloat(updateMaster.rows[0].rafaksi_persen);
            const srcVal = sumber_data || 'Update Pengguna WebGIS';

            const upsertHist = await pgPool.query(
                `INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
                 VALUES ($1, $2, 'Harga tercatat (input WebGIS)', $3, $4, $5)
                 ON CONFLICT (titik_id, kode_periode) DO UPDATE SET
                    harga_beli = EXCLUDED.harga_beli,
                    rafaksi_persen = EXCLUDED.rafaksi_persen,
                    sumber_data = COALESCE($5, harga_histori_ubikayu.sumber_data),
                    updated_at = CURRENT_TIMESTAMP
                 RETURNING titik_id as id, kode_periode, harga_beli, rafaksi_persen, harga_bersih`,
                [id, activeCode, hbVal, rfVal, srcVal]
            );

            return res.json({
                message: `Data harga periode ${activeCode} berhasil diperbarui di PostGIS!`,
                storage_mode: 'postgres',
                data: upsertHist.rows[0]
            });
        } catch (err) {
            console.error('Postgres update error:', err.message);
        }
    }

    try {
        const geojson = loadLocalTitikData();
        const feat = geojson.features.find(f => (Number(f.properties.id) === id || Number(f.id) === id));
        if (!feat) return res.status(404).json({ error: 'Titik tidak ditemukan' });

        if (nama_lokasi !== undefined) feat.properties.nama_lokasi = nama_lokasi;
        if (!feat.properties.riwayat_harga) feat.properties.riwayat_harga = {};

        const prevEntry = feat.properties.riwayat_harga[activeCode] || {
            harga_beli: feat.properties.harga_beli,
            rafaksi_persen: feat.properties.rafaksi_persen,
            jenis_data: 'Harga tercatat (input WebGIS)',
            sumber_data: feat.properties.sumber_data
        };

        const newHb = harga_beli !== undefined ? parseFloat(harga_beli) : parseFloat(prevEntry.harga_beli);
        const newRf = rafaksi_persen !== undefined ? parseFloat(rafaksi_persen) : parseFloat(prevEntry.rafaksi_persen);
        const newNet = computeHargaBersih(newHb, newRf);

        feat.properties.riwayat_harga[activeCode] = {
            ...prevEntry,
            harga_beli: newHb,
            rafaksi_persen: newRf,
            harga_bersih: newNet,
            sumber_data: sumber_data || prevEntry.sumber_data || 'Update Pengguna WebGIS'
        };

        // Update top-level properties jika periode yang diedit adalah periode terbaru/aktif di root
        if (!feat.properties.periode_data || feat.properties.periode_data === activeCode) {
            feat.properties.periode_data = activeCode;
            feat.properties.harga_beli = newHb;
            feat.properties.rafaksi_persen = newRf;
            feat.properties.harga_bersih = newNet;
        }

        saveLocalTitikData(geojson);

        res.json({
            message: `Harga periode ${activeCode} berhasil diperbarui di GeoJSON!`,
            storage_mode: 'geojson',
            data: feat.properties
        });
    } catch (err) {
        res.status(500).json({ error: 'Gagal memperbarui titik: ' + err.message });
    }
});

// 8. DELETE /api/titik-sentra/:id
app.delete('/api/titik-sentra/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'ID tidak valid' });

    if (usePostgres) {
        try {
            await pgPool.query('DELETE FROM titik_sentra_ubikayu WHERE id = $1', [id]);
            return res.json({ message: 'Titik berhasil dihapus dari database PostgreSQL', storage_mode: 'postgres' });
        } catch (err) {
            console.error('Postgres delete error:', err.message);
        }
    }

    try {
        const geojson = loadLocalTitikData();
        const idx = geojson.features.findIndex(f => (Number(f.properties.id) === id || Number(f.id) === id));
        if (idx === -1) return res.status(404).json({ error: 'Titik tidak ditemukan' });

        geojson.features.splice(idx, 1);
        saveLocalTitikData(geojson);

        res.json({ message: 'Titik berhasil dihapus dari berkas GeoJSON', storage_mode: 'geojson' });
    } catch (err) {
        res.status(500).json({ error: 'Gagal menghapus titik: ' + err.message });
    }
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`🚀 Server WebGIS Ubi Kayu Lampung berjalan di: http://localhost:${PORT}`);
        console.log(`   - Endpoint Status DB: GET http://localhost:${PORT}/api/status`);
        console.log(`   - Endpoint Periode:   GET/POST http://localhost:${PORT}/api/periode`);
        console.log(`   - Endpoint Titik:     GET/POST http://localhost:${PORT}/api/titik-sentra?period=2026-08`);
        console.log(`   - Endpoint Poligon:   GET http://localhost:${PORT}/api/kabupaten`);
        console.log(`   - Endpoint Panah:     GET http://localhost:${PORT}/api/perpindahan-pemasok?period=2026-08`);
    });
}

module.exports = app;
