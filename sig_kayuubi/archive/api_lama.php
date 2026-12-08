<?php
/**
 * ==============================================================================
 * REST API PHP WEBGIS UBI KAYU LAMPUNG (MULTI-PERIODE DINAMIS)
 * Backend Dinamis untuk Apache (Laragon) & PostgreSQL (PostGIS) / GeoJSON
 * ==============================================================================
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/koneksi.php';

// -----------------------------------------------------------------------------
// HELPER RUMUS EKONOMI, SPASIAL & MULTI-PERIODE
// -----------------------------------------------------------------------------
function computeHargaBersih($hargaBeli, $rafaksiPersen) {
    $hb = (float)$hargaBeli;
    $rf = (float)$rafaksiPersen;
    return round($hb * (1.0 - ($rf / 100.0)), 2);
}

function calcDistanceKm($lat1, $lon1, $lat2, $lon2) {
    $R = 6371;
    $dLat = deg2rad($lat2 - $lat1);
    $dLon = deg2rad($lon2 - $lon1);
    $a = sin($dLat / 2) * sin($dLat / 2) +
         cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
         sin($dLon / 2) * sin($dLon / 2);
    $c = 2 * atan2(sqrt($a), sqrt(1 - $a));
    return round($R * $c, 2);
}

function isPointInRing($pt, $ring) {
    $x = $pt[0];
    $y = $pt[1];
    $inside = false;
    $len = count($ring);
    for ($i = 0, $j = $len - 1; $i < $len; $j = $i++) {
        $xi = $ring[$i][0]; $yi = $ring[$i][1];
        $xj = $ring[$j][0]; $yj = $ring[$j][1];
        $intersect = (($yi > $y) !== ($yj > $y)) && ($x < ($xj - $xi) * ($y - $yi) / ($yj - $yi) + $xi);
        if ($intersect) $inside = !$inside;
    }
    return $inside;
}

function isPointInPolygon($pt, $polygonCoords) {
    if (empty($polygonCoords)) return false;
    if (!isPointInRing($pt, $polygonCoords[0])) return false;
    for ($i = 1; $i < count($polygonCoords); $i++) {
        if (isPointInRing($pt, $polygonCoords[$i])) return false;
    }
    return true;
}

function isPointInMultiPolygon($pt, $multiPolyCoords) {
    if (empty($multiPolyCoords)) return false;
    foreach ($multiPolyCoords as $poly) {
        if (isPointInPolygon($pt, $poly)) return true;
    }
    return false;
}

function checkPointInsideLampung($lat, $lng) {
    $file = __DIR__ . '/batas_kabupaten_lampung.geojson';
    if (!file_exists($file)) return null;
    $boundary = json_decode(file_get_contents($file), true);
    if (!$boundary || empty($boundary['features'])) return null;

    $pt = [(float)$lng, (float)$lat];
    foreach ($boundary['features'] as $feature) {
        $geom = $feature['geometry'] ?? null;
        if (!$geom) continue;
        if ($geom['type'] === 'Polygon' && isPointInPolygon($pt, $geom['coordinates'])) {
            return $feature;
        }
        if ($geom['type'] === 'MultiPolygon' && isPointInMultiPolygon($pt, $geom['coordinates'])) {
            return $feature;
        }
    }
    return null;
}

function loadLocalTitikData() {
    $file = __DIR__ . '/titik_sentra_ubi_kayu.geojson';
    if (!file_exists($file)) {
        return ['type' => 'FeatureCollection', 'features' => []];
    }
    return json_decode(file_get_contents($file), true);
}

function saveLocalTitikData($data) {
    $file = __DIR__ . '/titik_sentra_ubi_kayu.geojson';
    file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
}

function loadLocalPeriodeData() {
    $file = __DIR__ . '/periode_data.json';
    if (!file_exists($file)) return [];
    return json_decode(file_get_contents($file), true) ?: [];
}

function saveLocalPeriodeData($data) {
    $file = __DIR__ . '/periode_data.json';
    file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
}

function loadLocalDirektoriData() {
    $file = __DIR__ . '/direktori_pabrik.json';
    if (!file_exists($file)) return [];
    return json_decode(file_get_contents($file), true) ?: [];
}

function getAllPeriods($usePostgres, $pdo) {
    if ($usePostgres && $pdo) {
        try {
            $stmt = $pdo->query("SELECT * FROM periode_harga ORDER BY kode_periode ASC");
            $rows = $stmt->fetchAll();
            if (!empty($rows)) {
                foreach ($rows as &$r) {
                    $r['threshold_tinggi'] = (float)$r['threshold_tinggi'];
                    $r['threshold_sedang'] = (float)$r['threshold_sedang'];
                }
                return $rows;
            }
        } catch (Exception $e) {}
    }
    return loadLocalPeriodeData();
}

function resolvePeriodConfig($periods, $requestedPeriod) {
    if (empty($periods)) {
        return [
            'kode_periode' => $requestedPeriod ?: '2026-08',
            'nama_periode' => $requestedPeriod ?: '2026-08',
            'tahun_bps' => '2025',
            'threshold_tinggi' => 1900,
            'threshold_sedang' => 1750,
            'sumber_umum' => 'Laporan Pemantauan KPPU / Media Regional (31/08/2026)'
        ];
    }
    $req = trim((string)$requestedPeriod);
    if ($req === '') return end($periods);
    foreach ($periods as $p) {
        if ($p['kode_periode'] === $req) return $p;
    }
    foreach ($periods as $p) {
        if (strpos($p['kode_periode'], $req) === 0) return $p;
    }
    return end($periods);
}

function applyPeriodParameters($props, $periodConfig) {
    $code = $periodConfig['kode_periode'];
    $history = $props['riwayat_harga'] ?? [];
    if (isset($history[$code]) && isset($history[$code]['harga_beli']) && (float)$history[$code]['harga_beli'] > 0) {
        $entry = $history[$code];
        $hb = (float)$entry['harga_beli'];
        $rf = (float)($entry['rafaksi_persen'] ?? 0);
        $isDummy = !empty($entry['is_dummy']) || stripos($entry['jenis_data'] ?? '', 'estimasi') !== false;
        return [
            'harga_beli' => $hb,
            'rafaksi_persen' => $rf,
            'harga_bersih' => computeHargaBersih($hb, $rf),
            'periode_data' => $code,
            'jenis_data' => $entry['jenis_data'] ?? ($isDummy ? 'Data Estimasi / Simulasi' : 'Harga tercatat'),
            'is_dummy' => $isDummy,
            'sumber_data' => $entry['sumber_data'] ?? ($periodConfig['sumber_umum'] ?? '-')
        ];
    }
    return [
        'harga_beli' => null,
        'rafaksi_persen' => null,
        'harga_bersih' => null,
        'periode_data' => $code,
        'jenis_data' => 'Belum ada data',
        'is_dummy' => false,
        'sumber_data' => 'Belum ada data harga tercatat pada periode ini'
    ];
}

function getKelasHarga($hargaBersih, $periodConfig) {
    if ($hargaBersih === null || (float)$hargaBersih <= 0) {
        return 'Belum Ada Data (Abu-abu)';
    }
    $tinggi = (float)($periodConfig['threshold_tinggi'] ?? 1000);
    $sedang = (float)($periodConfig['threshold_sedang'] ?? 945);
    if ($hargaBersih >= $tinggi) return 'Tinggi (Hijau)';
    if ($hargaBersih >= $sedang) return 'Sedang (Kuning)';
    return 'Rendah (Merah)';
}

// Parsing Endpoint
$endpoint = $_GET['endpoint'] ?? '';
if (empty($endpoint)) {
    $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    if (preg_match('#(?:api\.php/|/api/)([^/?]+)#', $uri, $matches)) {
        $endpoint = $matches[1];
    }
}
$endpoint = strtolower(trim($endpoint, '/'));
$method = $_SERVER['REQUEST_METHOD'];

$rawInput = file_get_contents('php://input');
$inputData = json_decode($rawInput, true) ?: $_POST;

// -----------------------------------------------------------------------------
// ROUTING API
// -----------------------------------------------------------------------------

// ENDPOINT: CRUD statistik produksi tahunan (penyimpanan JSON lokal)
if ($endpoint === 'statistik-produksi') {
    $file = __DIR__ . '/statistik_produksi.json';
    $records = file_exists($file) ? (json_decode(file_get_contents($file), true) ?: []) : [];
    $saveRecords = function($rows) use ($file) {
        $ok = file_put_contents($file, json_encode(array_values($rows), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
        return $ok !== false;
    };
    if ($method === 'GET') {
        echo json_encode(['storage_mode'=>'json-local','data'=>$records], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($method === 'POST' || $method === 'PUT') {
        $id = $method === 'PUT' ? (int)($_GET['id'] ?? $inputData['id'] ?? 0) : 0;
        $kab = trim((string)($inputData['kabupaten'] ?? ''));
        $year = (int)($inputData['tahun'] ?? 0);
        $area = (float)($inputData['luas_panen_ha'] ?? 0);
        $production = (float)($inputData['produksi_ton'] ?? -1);
        if ($kab === '' || $year < 1900 || $year > 2200 || $area <= 0 || $production < 0) {
            http_response_code(422); echo json_encode(['error'=>'Kabupaten, tahun, luas panen (>0), dan produksi (>=0) wajib diisi.']); exit;
        }
        $row = ['id'=>$id ?: (int)(microtime(true)*1000), 'kabupaten'=>$kab, 'tahun'=>(string)$year,
            'luas_panen_ha'=>$area, 'produksi_ton'=>$production, 'produktivitas_ton_ha'=>$production/$area];
        if ($method === 'POST') {
            foreach ($records as $existing) {
                if (($existing['kabupaten'] ?? '') === $kab && (string)($existing['tahun'] ?? '') === (string)$year) {
                    http_response_code(409); echo json_encode(['error'=>'Data untuk kabupaten dan tahun tersebut sudah ada. Gunakan Edit untuk memperbarui.']); exit;
                }
            }
            $records[] = $row;
        } else {
            $found = false;
            foreach ($records as $i=>$existing) if ((int)($existing['id'] ?? 0) === $id) { $records[$i]=$row; $found=true; break; }
            if (!$found) { http_response_code(404); echo json_encode(['error'=>'Data yang akan diperbarui tidak ditemukan.']); exit; }
        }
        if (!$saveRecords($records)) { http_response_code(500); echo json_encode(['error'=>'Gagal menulis statistik_produksi.json. Periksa izin folder proyek.']); exit; }
        http_response_code($method==='POST'?201:200); echo json_encode(['message'=>'Data statistik berhasil disimpan.','data'=>$row], JSON_UNESCAPED_UNICODE); exit;
    }
    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? 0);
        $before = count($records);
        $records = array_values(array_filter($records, fn($r)=>(int)($r['id'] ?? 0) !== $id));
        if (count($records) === $before) { http_response_code(404); echo json_encode(['error'=>'Data tidak ditemukan.']); exit; }
        if (!$saveRecords($records)) { http_response_code(500); echo json_encode(['error'=>'Gagal menyimpan perubahan.']); exit; }
        echo json_encode(['message'=>'Data berhasil dihapus.']); exit;
    }
}

// 0. ENDPOINT: status
if ($endpoint === 'status') {
    global $usePostgres;
    echo json_encode([
        'storage_mode' => $usePostgres ? 'postgres' : 'geojson',
        'database_name' => $usePostgres ? 'db_ubikayu_lampung' : 'titik_sentra_ubi_kayu.geojson + periode_data.json',
        'postgis_active' => (bool)$usePostgres,
        'message' => $usePostgres
            ? 'PostgreSQL + PostGIS (db_ubikayu_lampung)'
            : 'Mode File GeoJSON/JSON Lokal (PostgreSQL tidak aktif)'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// 1. ENDPOINT: periode (GET & POST)
if ($endpoint === 'periode') {
    global $usePostgres, $pdo;
    if ($method === 'GET') {
        $periods = getAllPeriods($usePostgres, $pdo);
        echo json_encode([
            'storage_mode' => $usePostgres ? 'postgres' : 'geojson',
            'periods' => $periods
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'POST') {
        $code = trim($inputData['kode_periode'] ?? '');
        $nama = trim($inputData['nama_periode'] ?? '');
        if (!$code || !$nama) {
            http_response_code(400);
            echo json_encode(['error' => 'kode_periode dan nama_periode wajib diisi!']);
            exit;
        }
        if ($code > '2026-12') {
            http_response_code(400);
            echo json_encode(['error' => 'Periode masa depan (di atas Desember 2026) tidak diperbolehkan!']);
            exit;
        }

        $hbInit = (float)($inputData['harga_beli_awal'] ?? 2250);
        $rfInit = (float)($inputData['rafaksi_awal'] ?? 15);
        $netInit = computeHargaBersih($hbInit, $rfInit);
        $tTinggi = isset($inputData['threshold_tinggi']) && $inputData['threshold_tinggi'] !== ''
            ? (float)$inputData['threshold_tinggi']
            : round($netInit * 1.02);
        $tSedang = isset($inputData['threshold_sedang']) && $inputData['threshold_sedang'] !== ''
            ? (float)$inputData['threshold_sedang']
            : round($netInit * 0.98);

        $newPeriod = [
            'kode_periode' => $code,
            'tanggal_lengkap' => trim($inputData['tanggal_lengkap'] ?? $code),
            'nama_periode' => $nama,
            'label_singkat' => trim($inputData['label_singkat'] ?? $code),
            'tahun_bps' => (string)($inputData['tahun_bps'] ?? '2025'),
            'regulasi' => trim($inputData['regulasi'] ?? $nama),
            'sumber_umum' => trim($inputData['sumber_umum'] ?? 'Input Pengguna WebGIS'),
            'threshold_tinggi' => $tTinggi,
            'threshold_sedang' => $tSedang,
            'catatan_tinggi' => "Harga Tinggi (≥ Rp " . number_format($tTinggi, 0, ',', '.') . "/Kg)",
            'catatan_sedang' => "Harga Sedang (Rp " . number_format($tSedang, 0, ',', '.') . " – " . number_format($tTinggi - 1, 0, ',', '.') . "/Kg)",
            'catatan_rendah' => "Harga Rendah (< Rp " . number_format($tSedang, 0, ',', '.') . "/Kg)"
        ];

        if ($usePostgres && $pdo) {
            try {
                $stmt = $pdo->prepare("
                    INSERT INTO periode_harga
                    (kode_periode, tanggal_lengkap, nama_periode, label_singkat, tahun_bps, regulasi, sumber_umum, threshold_tinggi, threshold_sedang, catatan_tinggi, catatan_sedang, catatan_rendah)
                    VALUES (:code, :tgl, :nama, :label, :tbps, :reg, :sumber, :tt, :ts, :ct, :cs, :cr)
                    ON CONFLICT (kode_periode) DO UPDATE SET
                        tanggal_lengkap = EXCLUDED.tanggal_lengkap,
                        nama_periode = EXCLUDED.nama_periode,
                        label_singkat = EXCLUDED.label_singkat,
                        tahun_bps = EXCLUDED.tahun_bps,
                        regulasi = EXCLUDED.regulasi,
                        sumber_umum = EXCLUDED.sumber_umum,
                        threshold_tinggi = EXCLUDED.threshold_tinggi,
                        threshold_sedang = EXCLUDED.threshold_sedang
                ");
                $stmt->execute([
                    ':code' => $newPeriod['kode_periode'],
                    ':tgl' => $newPeriod['tanggal_lengkap'],
                    ':nama' => $newPeriod['nama_periode'],
                    ':label' => $newPeriod['label_singkat'],
                    ':tbps' => $newPeriod['tahun_bps'],
                    ':reg' => $newPeriod['regulasi'],
                    ':sumber' => $newPeriod['sumber_umum'],
                    ':tt' => $newPeriod['threshold_tinggi'],
                    ':ts' => $newPeriod['threshold_sedang'],
                    ':ct' => $newPeriod['catatan_tinggi'],
                    ':cs' => $newPeriod['catatan_sedang'],
                    ':cr' => $newPeriod['catatan_rendah']
                ]);

                $seedStmt = $pdo->prepare("
                    INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
                    SELECT id, :code, 'Harga tercatat', :hb, :rf, :sumber FROM titik_sentra_ubikayu
                    ON CONFLICT (titik_id, kode_periode) DO NOTHING
                ");
                $seedStmt->execute([
                    ':code' => $code,
                    ':hb' => $hbInit,
                    ':rf' => $rfInit,
                    ':sumber' => $newPeriod['sumber_umum']
                ]);
            } catch (Exception $e) {}
        }

        $periods = loadLocalPeriodeData();
        $updated = false;
        foreach ($periods as &$p) {
            if ($p['kode_periode'] === $code) {
                $p = $newPeriod;
                $updated = true;
                break;
            }
        }
        if (!$updated) {
            $periods[] = $newPeriod;
            usort($periods, function($a, $b) {
                return strcmp($a['kode_periode'], $b['kode_periode']);
            });
        }
        saveLocalPeriodeData($periods);

        $geojson = loadLocalTitikData();
        foreach ($geojson['features'] as &$f) {
            if (!isset($f['properties']['riwayat_harga'])) {
                $f['properties']['riwayat_harga'] = [];
            }
            if (!isset($f['properties']['riwayat_harga'][$code])) {
                $f['properties']['riwayat_harga'][$code] = [
                    'harga_beli' => $hbInit,
                    'rafaksi_persen' => $rfInit,
                    'harga_bersih' => $netInit,
                    'jenis_data' => 'Harga tercatat',
                    'sumber_data' => $newPeriod['sumber_umum']
                ];
            }
        }
        saveLocalTitikData($geojson);

        http_response_code(201);
        echo json_encode([
            'message' => "Periode $code berhasil ditambahkan!",
            'storage_mode' => $usePostgres ? 'postgres' : 'geojson',
            'period' => $newPeriod
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

// 2. ENDPOINT: direktori
if ($endpoint === 'direktori') {
    global $usePostgres, $pdo;
    if ($usePostgres && $pdo) {
        try {
            $stmt = $pdo->query("SELECT * FROM direktori_pabrik ORDER BY kode_pabrik ASC");
            echo json_encode(['storage_mode' => 'postgres', 'data' => $stmt->fetchAll()], JSON_UNESCAPED_UNICODE);
            exit;
        } catch (Exception $e) {}
    }
    echo json_encode(['storage_mode' => 'geojson', 'data' => loadLocalDirektoriData()], JSON_UNESCAPED_UNICODE);
    exit;
}

// 3. ENDPOINT: titik-sentra
if ($endpoint === 'titik-sentra') {
    global $usePostgres, $pdo;
    $periods = getAllPeriods($usePostgres, $pdo);
    $reqPeriod = $_GET['period'] ?? ($inputData['periode'] ?? '');
    $periodConfig = resolvePeriodConfig($periods, $reqPeriod);
    $activeCode = $periodConfig['kode_periode'];

    if ($method === 'GET') {
        if ($usePostgres && $pdo) {
            try {
                $query = "
                    SELECT json_build_object(
                        'type', 'FeatureCollection',
                        'storage_mode', 'postgres',
                        'periode', :periode::text,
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
                                    'periode_data', :periode::text,
                                    'harga_beli', h.harga_beli,
                                    'rafaksi_persen', h.rafaksi_persen,
                                    'harga_bersih', h.harga_bersih,
                                    'jenis_data', COALESCE(h.jenis_data, 'Belum ada data'),
                                    'sumber_data', COALESCE(h.sumber_data, 'Belum ada data harga tercatat pada periode ini'),
                                    'kelas_harga', CASE 
                                        WHEN h.harga_bersih IS NULL THEN 'Belum Ada Data (Abu-abu)'
                                        WHEN h.harga_bersih >= :tt THEN 'Tinggi (Hijau)'
                                        WHEN h.harga_bersih >= :ts THEN 'Sedang (Kuning)'
                                        ELSE 'Rendah (Merah)'
                                    END
                                )
                            ) ORDER BY t.id ASC
                        ), '[]'::json)
                    ) as geojson
                    FROM titik_sentra_ubikayu t
                    LEFT JOIN harga_histori_ubikayu h
                        ON h.titik_id = t.id AND h.kode_periode = :periode;
                ";
                $stmt = $pdo->prepare($query);
                $stmt->execute([
                    ':periode' => $activeCode,
                    ':tt' => $periodConfig['threshold_tinggi'],
                    ':ts' => $periodConfig['threshold_sedang']
                ]);
                $row = $stmt->fetch();
                echo $row['geojson'];
                exit;
            } catch (Exception $e) {}
        }

        $geojson = loadLocalTitikData();
        $geojson['storage_mode'] = 'geojson';
        $geojson['periode'] = $activeCode;
        foreach ($geojson['features'] as &$f) {
            $p = applyPeriodParameters($f['properties'], $periodConfig);
            $f['properties']['harga_beli'] = $p['harga_beli'];
            $f['properties']['rafaksi_persen'] = $p['rafaksi_persen'];
            $f['properties']['harga_bersih'] = $p['harga_bersih'];
            $f['properties']['periode_data'] = $p['periode_data'];
            $f['properties']['jenis_data'] = $p['jenis_data'];
            $f['properties']['is_dummy'] = $p['is_dummy'];
            $f['properties']['sumber_data'] = $p['sumber_data'];
            $f['properties']['kelas_harga'] = getKelasHarga($p['harga_bersih'], $periodConfig);
        }
        echo json_encode($geojson, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'POST') {
        $kode_pabrik = trim($inputData['kode_pabrik'] ?? '');
        $nama_lokasi = trim($inputData['nama_lokasi'] ?? '');
        $jenis_pembeli = trim($inputData['jenis_pembeli'] ?? '');
        $kabupaten = trim($inputData['kabupaten'] ?? '');
        $kecamatan = trim($inputData['kecamatan'] ?? '-');
        $harga_beli = (float)($inputData['harga_beli'] ?? 0);
        $rafaksi_persen = (float)($inputData['rafaksi_persen'] ?? 0);
        $latitude = isset($inputData['latitude']) ? (float)$inputData['latitude'] : null;
        $longitude = isset($inputData['longitude']) ? (float)$inputData['longitude'] : null;
        $sumber_data = trim($inputData['sumber_data'] ?? 'Input Langsung Pengguna WebGIS');

        if ($activeCode > '2026-12') {
            http_response_code(400);
            echo json_encode(['error' => 'Tidak dapat menambahkan data untuk periode masa depan (di atas Desember 2026)!']);
            exit;
        }
        if (!$nama_lokasi || !$jenis_pembeli || !$kabupaten || $harga_beli <= 0 || $latitude === null || $longitude === null) {
            http_response_code(400);
            echo json_encode(['error' => 'Semua atribut wajib harus diisi dengan benar!']);
            exit;
        }

        $kabDetected = checkPointInsideLampung($latitude, $longitude);
        if (!$kabDetected) {
            http_response_code(400);
            echo json_encode(['error' => 'Koordinat lokasi berada di luar batas wilayah Provinsi Lampung!']);
            exit;
        }

        $hb_net = computeHargaBersih($harga_beli, $rafaksi_persen);

        if ($usePostgres && $pdo) {
            try {
                $stmt = $pdo->prepare("
                    INSERT INTO titik_sentra_ubikayu 
                    (kode_pabrik, nama_lokasi, jenis_pembeli, kabupaten, kecamatan, harga_beli, rafaksi_persen, sumber_data, latitude, longitude, geom)
                    VALUES (:kode, :nama, :jenis, :kab, :kec, :hb, :rf, :sumber, :lat, :lng, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326))
                    RETURNING id, nama_lokasi, harga_bersih;
                ");
                $stmt->execute([
                    ':kode' => $kode_pabrik ?: null,
                    ':nama' => $nama_lokasi,
                    ':jenis' => $jenis_pembeli,
                    ':kab' => $kabupaten,
                    ':kec' => $kecamatan,
                    ':hb' => $harga_beli,
                    ':rf' => $rafaksi_persen,
                    ':sumber' => $sumber_data,
                    ':lat' => $latitude,
                    ':lng' => $longitude
                ]);
                $created = $stmt->fetch();

                $hStmt = $pdo->prepare("
                    INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
                    VALUES (:id, :periode, 'Harga tercatat (input WebGIS)', :hb, :rf, :sumber)
                    ON CONFLICT (titik_id, kode_periode) DO UPDATE SET
                        harga_beli = EXCLUDED.harga_beli,
                        rafaksi_persen = EXCLUDED.rafaksi_persen,
                        sumber_data = EXCLUDED.sumber_data
                ");
                $hStmt->execute([
                    ':id' => $created['id'],
                    ':periode' => $activeCode,
                    ':hb' => $harga_beli,
                    ':rf' => $rafaksi_persen,
                    ':sumber' => $sumber_data
                ]);

                http_response_code(201);
                echo json_encode([
                    'message' => "Titik sentra berhasil ditambahkan ke PostGIS pada periode $activeCode!",
                    'storage_mode' => 'postgres',
                    'data' => $created
                ]);
                exit;
            } catch (Exception $e) {}
        }

        $geojson = loadLocalTitikData();
        $maxId = 0;
        foreach ($geojson['features'] as $feat) {
            $fId = (int)($feat['properties']['id'] ?? $feat['id'] ?? 0);
            if ($fId > $maxId) $maxId = $fId;
        }
        $newId = $maxId + 1;

        $riwayat = [];
        $riwayat[$activeCode] = [
            'harga_beli' => $harga_beli,
            'rafaksi_persen' => $rafaksi_persen,
            'harga_bersih' => $hb_net,
            'jenis_data' => 'Harga tercatat (input WebGIS)',
            'is_dummy' => false,
            'sumber_data' => $sumber_data
        ];

        $newFeature = [
            'type' => 'Feature',
            'id' => $newId,
            'geometry' => [
                'type' => 'Point',
                'coordinates' => [$longitude, $latitude]
            ],
            'properties' => [
                'id' => $newId,
                'kode_pabrik' => $kode_pabrik ?: ('PBR-USR-' . str_pad((string)$newId, 2, '0', STR_PAD_LEFT)),
                'nama_lokasi' => $nama_lokasi,
                'jenis_pembeli' => $jenis_pembeli,
                'kabupaten' => $kabupaten,
                'kecamatan' => $kecamatan,
                'produksi_kab_ton' => 0,
                'lat' => $latitude,
                'lng' => $longitude,
                'periode_data' => $activeCode,
                'harga_beli' => $harga_beli,
                'rafaksi_persen' => $rafaksi_persen,
                'harga_bersih' => $hb_net,
                'sumber_data' => $sumber_data,
                'riwayat_harga' => $riwayat
            ]
        ];

        $geojson['features'][] = $newFeature;
        saveLocalTitikData($geojson);

        http_response_code(201);
        echo json_encode([
            'message' => "Titik sentra berhasil ditambahkan ke berkas GeoJSON pada periode $activeCode!",
            'storage_mode' => 'geojson',
            'data' => $newFeature['properties']
        ]);
        exit;
    }

    if ($method === 'PUT') {
        $id = isset($_GET['id']) ? (int)$_GET['id'] : (int)($inputData['id'] ?? 0);
        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(['error' => 'ID titik tidak valid']);
            exit;
        }

        if ($usePostgres && $pdo) {
            try {
                $stmt = $pdo->prepare("
                    UPDATE titik_sentra_ubikayu 
                    SET nama_lokasi = COALESCE(:nama, nama_lokasi)
                    WHERE id = :id
                    RETURNING id, nama_lokasi, harga_beli, rafaksi_persen;
                ");
                $stmt->execute([
                    ':nama' => isset($inputData['nama_lokasi']) ? trim($inputData['nama_lokasi']) : null,
                    ':id' => $id
                ]);
                $master = $stmt->fetch();
                if ($master) {
                    $hbVal = isset($inputData['harga_beli']) ? (float)$inputData['harga_beli'] : (float)$master['harga_beli'];
                    $rfVal = isset($inputData['rafaksi_persen']) ? (float)$inputData['rafaksi_persen'] : (float)$master['rafaksi_persen'];
                    $srcVal = trim($inputData['sumber_data'] ?? 'Update Pengguna WebGIS');

                    $hStmt = $pdo->prepare("
                        INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
                        VALUES (:id, :periode, 'Harga tercatat (input WebGIS)', :hb, :rf, :sumber)
                        ON CONFLICT (titik_id, kode_periode) DO UPDATE SET
                            harga_beli = EXCLUDED.harga_beli,
                            rafaksi_persen = EXCLUDED.rafaksi_persen,
                            sumber_data = EXCLUDED.sumber_data,
                            updated_at = CURRENT_TIMESTAMP
                        RETURNING titik_id as id, kode_periode, harga_beli, rafaksi_persen, harga_bersih;
                    ");
                    $hStmt->execute([
                        ':id' => $id,
                        ':periode' => $activeCode,
                        ':hb' => $hbVal,
                        ':rf' => $rfVal,
                        ':sumber' => $srcVal
                    ]);
                    echo json_encode([
                        'message' => "Data harga periode $activeCode berhasil diperbarui di PostGIS!",
                        'storage_mode' => 'postgres',
                        'data' => $hStmt->fetch()
                    ]);
                    exit;
                }
            } catch (Exception $e) {}
        }

        $geojson = loadLocalTitikData();
        $found = false;
        $updatedData = null;
        foreach ($geojson['features'] as &$feat) {
            $fId = (int)($feat['properties']['id'] ?? $feat['id'] ?? 0);
            if ($fId === $id) {
                if (isset($inputData['nama_lokasi'])) $feat['properties']['nama_lokasi'] = trim($inputData['nama_lokasi']);
                if (!isset($feat['properties']['riwayat_harga'])) $feat['properties']['riwayat_harga'] = [];

                $prev = $feat['properties']['riwayat_harga'][$activeCode] ?? [
                    'harga_beli' => $feat['properties']['harga_beli'] ?? 0,
                    'rafaksi_persen' => $feat['properties']['rafaksi_persen'] ?? 0,
                    'jenis_data' => 'Harga tercatat (input WebGIS)',
                    'sumber_data' => $feat['properties']['sumber_data'] ?? ''
                ];

                $newHb = isset($inputData['harga_beli']) ? (float)$inputData['harga_beli'] : (float)$prev['harga_beli'];
                $newRf = isset($inputData['rafaksi_persen']) ? (float)$inputData['rafaksi_persen'] : (float)$prev['rafaksi_persen'];
                $newNet = computeHargaBersih($newHb, $newRf);

                $feat['properties']['riwayat_harga'][$activeCode] = [
                    'harga_beli' => $newHb,
                    'rafaksi_persen' => $newRf,
                    'harga_bersih' => $newNet,
                    'jenis_data' => 'Harga tercatat (input WebGIS)',
                    'is_dummy' => false,
                    'sumber_data' => $inputData['sumber_data'] ?? ($prev['sumber_data'] ?: 'Update Pengguna WebGIS')
                ];

                if (($feat['properties']['periode_data'] ?? '') === $activeCode) {
                    $feat['properties']['harga_beli'] = $newHb;
                    $feat['properties']['rafaksi_persen'] = $newRf;
                    $feat['properties']['harga_bersih'] = $newNet;
                }

                $updatedData = $feat['properties'];
                $found = true;
                break;
            }
        }

        if (!$found) {
            http_response_code(404);
            echo json_encode(['error' => 'Titik tidak ditemukan']);
            exit;
        }

        saveLocalTitikData($geojson);
        echo json_encode([
            'message' => "Harga periode $activeCode berhasil diperbarui di GeoJSON!",
            'storage_mode' => 'geojson',
            'data' => $updatedData
        ]);
        exit;
    }

    if ($method === 'DELETE') {
        $id = isset($_GET['id']) ? (int)$_GET['id'] : (int)($inputData['id'] ?? 0);
        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(['error' => 'ID titik tidak valid']);
            exit;
        }

        if ($usePostgres && $pdo) {
            try {
                $pdo->beginTransaction();
                // Hapus histori harga terlebih dahulu agar tidak gagal karena foreign key.
                $historyStmt = $pdo->prepare("DELETE FROM harga_histori_ubikayu WHERE titik_id = :id");
                $historyStmt->execute([':id' => $id]);
                $pointStmt = $pdo->prepare("DELETE FROM titik_sentra_ubikayu WHERE id = :id");
                $pointStmt->execute([':id' => $id]);
                if ($pointStmt->rowCount() < 1) {
                    $pdo->rollBack();
                    http_response_code(404);
                    echo json_encode(['error' => 'Titik tidak ditemukan di PostgreSQL']);
                    exit;
                }
                $pdo->commit();
                echo json_encode([
                    'message' => 'Titik dan seluruh riwayat harga berhasil dihapus dari PostgreSQL',
                    'storage_mode' => 'postgres'
                ]);
                exit;
            } catch (Exception $e) {
                if ($pdo->inTransaction()) $pdo->rollBack();
                http_response_code(500);
                echo json_encode(['error' => 'Penghapusan PostgreSQL gagal: ' . $e->getMessage()]);
                exit;
            }
        }

        $geojson = loadLocalTitikData();
        $idx = -1;
        foreach ($geojson['features'] as $i => $feat) {
            $fId = (int)($feat['properties']['id'] ?? $feat['id'] ?? 0);
            if ($fId === $id) {
                $idx = $i;
                break;
            }
        }

        if ($idx === -1) {
            http_response_code(404);
            echo json_encode(['error' => 'Titik tidak ditemukan']);
            exit;
        }

        array_splice($geojson['features'], $idx, 1);
        saveLocalTitikData($geojson);
        echo json_encode(['message' => 'Titik berhasil dihapus dari berkas GeoJSON', 'storage_mode' => 'geojson']);
        exit;
    }
}

// 4. ENDPOINT: kabupaten
if ($endpoint === 'kabupaten') {
    $file = __DIR__ . '/batas_kabupaten_lampung.geojson';
    if (!file_exists($file)) {
        http_response_code(500);
        echo json_encode(['error' => 'Berkas batas kabupaten tidak ditemukan']);
        exit;
    }
    echo file_get_contents($file);
    exit;
}

// 5. ENDPOINT: perpindahan-pemasok
if ($endpoint === 'perpindahan-pemasok') {
    global $usePostgres, $pdo;
    $maxRadiusKm = isset($_GET['max_radius_km']) ? (float)$_GET['max_radius_km'] : 100.0;
    $periods = getAllPeriods($usePostgres, $pdo);
    $periodConfig = resolvePeriodConfig($periods, $_GET['period'] ?? '');
    $activeCode = $periodConfig['kode_periode'];

    if ($usePostgres && $pdo) {
        try {
            $query = "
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
                ) as geojson FROM fn_potensi_perpindahan_pemasok(:rad, :periode);
            ";
            $stmt = $pdo->prepare($query);
            $stmt->execute([':rad' => $maxRadiusKm, ':periode' => $activeCode]);
            $row = $stmt->fetch();
            echo $row['geojson'];
            exit;
        } catch (Exception $e) {}
    }

    $titikGeo = loadLocalTitikData();
    $nodes = [];
    foreach ($titikGeo['features'] as $f) {
        $p = applyPeriodParameters($f['properties'], $periodConfig);
        if ($p['harga_bersih'] === null || (float)$p['harga_bersih'] <= 0) continue;
        $nodes[] = [
            'id' => $f['properties']['id'] ?? $f['id'],
            'nama_lokasi' => $f['properties']['nama_lokasi'] ?? '',
            'jenis_pembeli' => $f['properties']['jenis_pembeli'] ?? '',
            'harga_bersih' => $p['harga_bersih'],
            'lat' => (float)$f['geometry']['coordinates'][1],
            'lng' => (float)$f['geometry']['coordinates'][0]
        ];
    }

    $lines = [];
    foreach ($nodes as $asal) {
        $bestTujuan = null;
        $bestGradient = 0;
        $bestDiff = 0;
        $bestDist = 0;

        foreach ($nodes as $tujuan) {
            if ($asal['id'] === $tujuan['id']) continue;
            if ($tujuan['harga_bersih'] > $asal['harga_bersih']) {
                $distKm = calcDistanceKm($asal['lat'], $asal['lng'], $tujuan['lat'], $tujuan['lng']);
                if ($distKm <= $maxRadiusKm) {
                    $diff = round($tujuan['harga_bersih'] - $asal['harga_bersih'], 2);
                    $gradient = $diff / max($distKm, 1.0);
                    if ($gradient > $bestGradient) {
                        $bestGradient = $gradient;
                        $bestTujuan = $tujuan;
                        $bestDiff = $diff;
                        $bestDist = $distKm;
                    }
                }
            }
        }

        if ($bestTujuan) {
            $lines[] = [
                'type' => 'Feature',
                'geometry' => [
                    'type' => 'LineString',
                    'coordinates' => [
                        [$asal['lng'], $asal['lat']],
                        [$bestTujuan['lng'], $bestTujuan['lat']]
                    ]
                ],
                'properties' => [
                    'id_asal' => $asal['id'],
                    'nama_asal' => $asal['nama_lokasi'],
                    'jenis_asal' => $asal['jenis_pembeli'],
                    'harga_bersih_asal' => $asal['harga_bersih'],
                    'id_tujuan' => $bestTujuan['id'],
                    'nama_tujuan' => $bestTujuan['nama_lokasi'],
                    'jenis_tujuan' => $bestTujuan['jenis_pembeli'],
                    'harga_bersih_tujuan' => $bestTujuan['harga_bersih'],
                    'selisih_harga_bersih' => $bestDiff,
                    'jarak_km' => $bestDist,
                    'gradien_keuntungan' => round($bestGradient, 3)
                ]
            ];
        }
    }

    echo json_encode([
        'type' => 'FeatureCollection',
        'features' => $lines
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(404);
echo json_encode(['error' => 'Endpoint tidak ditemukan: ' . $endpoint]);
