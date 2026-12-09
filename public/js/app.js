/**
 * ==============================================================================
 * WebGIS Pemetaan Persebaran Harga Beli Bahan Baku & Potensi Perpindahan Pemasok
 * Komoditas: Ubi Kayu (Singkong) Provinsi Lampung — Multi-Periode Dinamis
 * Menggunakan Leaflet.js & Leaflet-PolylineDecorator
 * ==============================================================================
 */

let map;
let layersControl;
let boundaryLayerGroup;
let nodeLayerGroup;
let vectorLayerGroup;
let decoratorLayerGroup;

let rawFeaturesFallback = []; // (tidak dipakai lagi; data selalu dari API/Neon)
let rawNodesData = [];        // Node aktif hasil API / GeoJSON
let nodesData = [];           // Node yang sudah disesuaikan dengan periode terpilih
let boundaryData = null;
let periodsList = [];
let direktoriList = [];
let dbStatusInfo = {
    storage_mode: 'offline',
    database_name: '-',
    postgis_active: false,
    message: 'Database tidak terhubung'
};

let maxRadiusKm = 100;
let filterJenis = 'ALL';
let tempMarker = null;
let selectedPeriod = '2026-05';

const TARGET_KABUPATEN = [
    'Lampung Tengah',
    'Lampung Timur',
    'Lampung Utara',
    'Tulang Bawang',
    'Lampung Selatan'
];

const PROVINSI_TAHUNAN = {
    '2021': { produksi_ton: 5846981, luas_panen_ha: 221710, produktivitas_ton_ha: 26.372 },
    '2022': { produksi_ton: 6194601, luas_panen_ha: 225465, produktivitas_ton_ha: 27.475 },
    '2023': { produksi_ton: 7372786, luas_panen_ha: 257261, produktivitas_ton_ha: 28.659 },
    '2024': { produksi_ton: 7906179, luas_panen_ha: 268236, produktivitas_ton_ha: 29.475 },
    '2025': { produksi_ton: 7523295, luas_panen_ha: 223221, produktivitas_ton_ha: 33.703 }
};

document.addEventListener('DOMContentLoaded', () => {
    initMap();
    initEventListeners();
    loadAllData();
});

// -----------------------------------------------------------------------------
// 1. Inisialisasi Peta Leaflet & Layer Dasar
// -----------------------------------------------------------------------------
function initMap() {
    map = L.map('map', {
        center: [-4.95, 105.25],
        zoom: 9,
        zoomControl: false
    });

    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    const esriGrayCanvas = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{x}/{y}', {
        attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap | Batas & Jalan: BIG',
        maxZoom: 16
    }).addTo(map);

    const openStreetMap = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18
    });

    const esriImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{x}/{y}', {
        attribution: '&copy; Esri World Imagery',
        maxZoom: 18
    });

    boundaryLayerGroup = L.layerGroup().addTo(map);
    vectorLayerGroup = L.layerGroup().addTo(map);
    decoratorLayerGroup = L.layerGroup().addTo(map);
    nodeLayerGroup = L.layerGroup().addTo(map);

    layersControl = L.control.layers({
        'Esri Light Gray (Kartografis)': esriGrayCanvas,
        'OpenStreetMap Standar': openStreetMap,
        'Citra Satelit Esri': esriImagery
    }, {
        'Batas & Produksi Kabupaten (Choropleth Satu Data)': boundaryLayerGroup,
        'Panah Perpindahan Pemasok (PolylineDecorator)': vectorLayerGroup,
        'Titik Pembeli Ubi Kayu': nodeLayerGroup
    }, { position: 'bottomleft', collapsed: true }).addTo(map);

    map.on('click', onMapClick);
}

// -----------------------------------------------------------------------------
// 2. Referensi Kecamatan & Validasi Spasial Batas Wilayah
// -----------------------------------------------------------------------------
const KECAMATAN_DATA = {
    'Lampung Tengah': [
        'Anak Ratu Aji', 'Anak Tuha', 'Bandar Mataram', 'Bandar Surabaya',
        'Bangun Rejo', 'Bekri', 'Bumi Nabung', 'Bumi Ratu Nuban',
        'Gunung Sugih', 'Kalirejo', 'Kota Gajah', 'Padang Ratu',
        'Pubian', 'Punggur', 'Putra Rumbia', 'Rumbia',
        'Selagai Lingga', 'Sendang Agung', 'Seputih Agung', 'Seputih Banyak',
        'Seputih Mataram', 'Seputih Raman', 'Seputih Surabaya', 'Terbanggi Besar',
        'Terusan Nunyai', 'Trimurjo', 'Way Pengubuan', 'Way Seputih'
    ],
    'Kota Metro': [
        'Metro Barat', 'Metro Pusat', 'Metro Selatan', 'Metro Timur', 'Metro Utara'
    ],
    'Metro': [
        'Metro Barat', 'Metro Pusat', 'Metro Selatan', 'Metro Timur', 'Metro Utara'
    ],
    'Kota Bandar Lampung': [
        'Bumi Waras', 'Enggal', 'Kedamaian', 'Kedaton',
        'Kemiling', 'Labuhan Ratu', 'Langkapura', 'Panjang',
        'Rajabasa', 'Sukabumi', 'Sukarame', 'Tanjung Karang Barat',
        'Tanjung Karang Pusat', 'Tanjung Karang Timur', 'Tanjung Senang', 'Teluk Betung Barat',
        'Teluk Betung Selatan', 'Teluk Betung Timur', 'Teluk Betung Utara', 'Way Halim'
    ],
    'Bandar Lampung': [
        'Bumi Waras', 'Enggal', 'Kedamaian', 'Kedaton',
        'Kemiling', 'Labuhan Ratu', 'Langkapura', 'Panjang',
        'Rajabasa', 'Sukabumi', 'Sukarame', 'Tanjung Karang Barat',
        'Tanjung Karang Pusat', 'Tanjung Karang Timur', 'Tanjung Senang', 'Teluk Betung Barat',
        'Teluk Betung Selatan', 'Teluk Betung Timur', 'Teluk Betung Utara', 'Way Halim'
    ],
    'Lampung Timur': [
        'Bandar Sribhawono', 'Batanghari', 'Batanghari Nuban', 'Braja Selebah',
        'Bumi Agung', 'Gunung Pelindung', 'Jabung', 'Labuhan Maringgai',
        'Labuhan Ratu', 'Marga Sekampung', 'Marga Tiga', 'Mataram Baru',
        'Melinting', 'Metro Kibang', 'Pasir Sakti', 'Pekalongan',
        'Purbolinggo', 'Raman Utara', 'Sekampung', 'Sekampung Udik',
        'Sukadana', 'Waway Karya', 'Way Bungur', 'Way Jepara'
    ],
    'Lampung Selatan': [
        'Bakauheni', 'Candipuro', 'Jati Agung', 'Kalianda',
        'Katibung', 'Ketapang', 'Merbau Mataram', 'Natar',
        'Palas', 'Penengahan', 'Rajabasa', 'Sidomulyo',
        'Sragi', 'Tanjung Bintang', 'Tanjungsari', 'Way Panji',
        'Way Sulan'
    ],
    'Lampung Utara': [
        'Abung Barat', 'Abung Kunang', 'Abung Pekurun', 'Abung Selatan',
        'Abung Semuli', 'Abung Surakarta', 'Abung Tengah', 'Abung Timur',
        'Abung Tinggi', 'Blambangan Pagar', 'Bukit Kemuning', 'Bunga Mayang',
        'Hulu Sungkai', 'Kotabumi', 'Kotabumi Selatan', 'Kotabumi Utara',
        'Muara Sungkai', 'Sungkai Barat', 'Sungkai Jaya', 'Sungkai Selatan',
        'Sungkai Tengah', 'Sungkai Utara', 'Tanjung Raja'
    ],
    'Tulang Bawang': [
        'Banjar Agung', 'Banjar Baru', 'Banjar Margo', 'Dente Teladas',
        'Gedung Aji', 'Gedung Aji Baru', 'Gedung Meneng', 'Menggala',
        'Menggala Timur', 'Meraksa Aji', 'Penawar Aji', 'Penawartama',
        'Rawajitu Selatan', 'Rawajitu Timur', 'Rawa Pitu'
    ],
    'Tulang Bawang Barat': [
        'Batu Putih', 'Gunung Agung', 'Gunung Terang', 'Lambu Kibang',
        'Pagar Dewa', 'Tulang Bawang Tengah', 'Tulang Bawang Udik', 'Tumijajar',
        'Way Kenanga'
    ],
    'Pringsewu': [
        'Adiluwih', 'Ambarawa', 'Banyumas', 'Gading Rejo',
        'Pagelaran', 'Pagelaran Utara', 'Pardasuka', 'Pringsewu',
        'Sukoharjo'
    ],
    'Pesawaran': [
        'Gedong Tataan', 'Kedondong', 'Marga Punduh', 'Negeri Katon',
        'Padang Cermin', 'Punduh Pidada', 'Tegineneng', 'Teluk Pandan',
        'Way Khilau', 'Way Lima', 'Way Ratai'
    ],
    'Tanggamus': [
        'Air Naningan', 'Bandar Negeri Semuong', 'Bulok', 'Cukuh Balak',
        'Gisting', 'Gunung Alip', 'Kelumbayan', 'Kelumbayan Barat',
        'Kota Agung', 'Kota Agung Barat', 'Kota Agung Timur', 'Limau',
        'Pematang Sawa', 'Pulau Panggung', 'Pugung', 'Semaka',
        'Sumberejo', 'Talang Padang', 'Ulu Belu', 'Wonosobo'
    ],
    'Lampung Barat': [
        'Air Hitam', 'Balik Bukit', 'Bandar Negeri Suoh', 'Batu Brak',
        'Batu Ketulis', 'Belalau', 'Gedung Surian', 'Kebun Tebu',
        'Lumbok Seminung', 'Pagar Dewa', 'Sekincau', 'Sukau',
        'Sumber Jaya', 'Suoh', 'Way Tenong'
    ],
    'Pesisir Barat': [
        'Bengkunat', 'Karya Penggawa', 'Krui Selatan', 'Lemong',
        'Ngambur', 'Ngaras', 'Pesisir Selatan', 'Pesisir Tengah',
        'Pesisir Utara', 'Pulau Pisang', 'Way Krui'
    ],
    'Mesuji': [
        'Mesuji', 'Mesuji Timur', 'Panca Jaya', 'Rawa Jitu Utara',
        'Simpang Pematang', 'Tanjung Raya', 'Way Serdang'
    ],
    'Way Kanan': [
        'Bahuga', 'Banjit', 'Baradatu', 'Blambangan Umpu',
        'Buay Bahuga', 'Bumi Agung', 'Gunung Labuhan', 'Kasui',
        'Negara Batin', 'Negeri Agung', 'Negeri Besar', 'Pakuan Ratu',
        'Rebang Tangkas', 'Umpu Semenguk', 'Way Tuba'
    ]
};

Object.keys(KECAMATAN_DATA).forEach(k => {
    if (!k.startsWith('Kota ') && !k.startsWith('Kabupaten ')) {
        KECAMATAN_DATA['Kabupaten ' + k] = KECAMATAN_DATA[k];
    }
});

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

function findKabupatenByLatLng(lat, lng) {
    if (!boundaryData || !boundaryData.features) return null;
    const pt = [Number(lng), Number(lat)];

    for (const feature of boundaryData.features) {
        const geom = feature.geometry;
        if (!geom) continue;

        if (geom.type === 'Polygon') {
            if (isPointInPolygon(pt, geom.coordinates)) return feature;
        } else if (geom.type === 'MultiPolygon') {
            if (isPointInMultiPolygon(pt, geom.coordinates)) return feature;
        }
    }
    return null;
}

function formatKabupatenName(rawName) {
    if (!rawName) return '';
    const name = rawName.trim();
    if (name.startsWith('Kabupaten ')) {
        return name.replace(/^Kabupaten\s+/, '');
    }
    return name;
}

function populateKecamatanDropdown(kabupatenName, selectedKec = '') {
    const sel = document.getElementById('add_kec');
    if (!sel) return;

    if (!kabupatenName) {
        sel.innerHTML = '<option value="" disabled selected>-- Pilih Kabupaten / Kota terlebih dahulu --</option>';
        return;
    }

    const list = KECAMATAN_DATA[kabupatenName] || KECAMATAN_DATA[formatKabupatenName(kabupatenName)] || [];
    if (list.length === 0) {
        sel.innerHTML = `<option value="" disabled selected>-- Tidak ada data kecamatan untuk ${kabupatenName} --</option>`;
        return;
    }

    const sortedList = [...list].sort((a, b) => a.localeCompare(b, 'id'));
    let html = `<option value="" disabled ${!selectedKec ? 'selected' : ''}>-- Pilih Kecamatan (${kabupatenName}) --</option>`;
    sortedList.forEach(kec => {
        const isSel = (selectedKec && selectedKec.toLowerCase() === kec.toLowerCase()) ? 'selected' : '';
        html += `<option value="${kec}" ${isSel}>${kec}</option>`;
    });
    sel.innerHTML = html;
}

// Isi dropdown kabupaten. locked=true -> terkunci (otomatis dari titik di peta).
function setKabupatenSelect(name, locked) {
    const sel = document.getElementById('add_kab');
    if (!sel) return;
    const ada = [...sel.options].some(o => o.value === name);
    sel.value = ada ? name : 'Di luar wilayah Lampung';
    sel.disabled = !!locked;
    sel.classList.toggle('input-readonly', !!locked);
    sel.style.color = ada ? '' : '#dc2626';
    populateKecamatanDropdown(ada ? name : '');
}

function setTempMarker(lat, lng) {
    removeTempMarker();
    if (map) {
        tempMarker = L.circleMarker([lat, lng], {
            radius: 8,
            fillColor: '#2563eb',
            color: '#ffffff',
            weight: 3,
            opacity: 1,
            fillOpacity: 0.9
        }).addTo(map);
    }
}

function removeTempMarker() {
    if (tempMarker && map) {
        map.removeLayer(tempMarker);
        tempMarker = null;
    }
}

function resetAddForm() {
    const form = document.getElementById('addLocationForm');
    if (form) form.reset();

    const inNama = document.getElementById('add_nama');
    const selJenis = document.getElementById('add_jenis');
    const inKab = document.getElementById('add_kab');
    const selKec = document.getElementById('add_kec');
    const inHarga = document.getElementById('add_harga');
    const inRafaksi = document.getElementById('add_rafaksi');
    const prevNet = document.getElementById('add_preview_net');
    const inLat = document.getElementById('add_lat');
    const inLng = document.getElementById('add_lng');
    const inSumber = document.getElementById('add_sumber');
    const addPeriodLbl = document.getElementById('add_period_label');

    if (inNama) inNama.value = '';
    if (selJenis) selJenis.selectedIndex = 0;
    if (inKab) {
        inKab.selectedIndex = 0;
        inKab.disabled = false;
        inKab.classList.remove('input-readonly');
        inKab.style.color = '';
    }
    if (selKec) {
        selKec.innerHTML = '<option value="" disabled selected>-- Pilih Kabupaten / Kota terlebih dahulu --</option>';
    }
    if (inHarga) inHarga.value = '';
    if (inRafaksi) inRafaksi.value = '';
    if (prevNet) prevNet.innerText = 'Rp 0 / Kg';
    if (inLat) inLat.value = '';
    if (inLng) inLng.value = '';
    if (inSumber) inSumber.value = 'Input Pengguna WebGIS';
    if (addPeriodLbl) {
        const cfg = getActivePeriodConfig();
        addPeriodLbl.innerText = `${cfg.kode_periode} — ${cfg.nama_periode}`;
    }

    removeTempMarker();
}

function getApiUrl(endpoint, id = null, params = null) {
    let url = id ? `/api/${endpoint}/${id}` : `/api/${endpoint}`;
    if (params && typeof params === 'object') {
        const qs = new URLSearchParams(params).toString();
        if (qs) {
            url += (url.includes('?') ? '&' : '?') + qs;
        }
    }
    return url;
}

function parseCoord(val) {
    if (val === undefined || val === null) return NaN;
    if (typeof val === 'number') return val;
    return parseFloat(val.toString().trim().replace(',', '.'));
}

function calcDistance(lat1, lon1, lat2, lon2) {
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

// -----------------------------------------------------------------------------
// 3. Manajemen Periode Dinamis & Klasifikasi Warna
// -----------------------------------------------------------------------------
function getActivePeriodConfig(periodCode = selectedPeriod) {
    const found = periodsList.find(p => p.kode_periode === periodCode)
        || periodsList.find(p => p.kode_periode.startsWith(String(periodCode)));
    if (found) return found;

    return {
        kode_periode: periodCode || '2026-08',
        nama_periode: periodCode || 'Agustus 2026 (Pemantauan KPPU)',
        label_singkat: periodCode || 'Agu 2026',
        tahun_bps: '2025',
        regulasi: 'Pemantauan Pasar KPPU',
        sumber_umum: 'Laporan Pemantauan KPPU / Media Regional (31/08/2026)',
        threshold_tinggi: 1900,
        threshold_sedang: 1750,
        catatan_tinggi: 'Harga Tinggi (≥ Rp 1.900/Kg)',
        catatan_sedang: 'Harga Sedang (Rp 1.750 – 1.899/Kg)',
        catatan_rendah: 'Harga Rendah (< Rp 1.750/Kg)'
    };
}

function getDataYearForSelectedPeriod() {
    const cfg = getActivePeriodConfig();
    return String(cfg.tahun_data || cfg.tahun_bps || '2025');
}

let sortedPeriodsCache = [];
let periodRequestSeq = 0;

function formatMonthYear(kodePeriode) {
    const parts = String(kodePeriode || '').trim().split('-');
    if (parts.length === 2 && parts[0].length === 4 && parts[1].length === 2) {
        return `${parts[1]}/${parts[0]}`;
    }
    return String(kodePeriode || '');
}

const MAX_ALLOWED_PERIOD = '2036-12';

function getSortedPeriods() {
    return [...periodsList]
        .filter(p => String(p.kode_periode) <= MAX_ALLOWED_PERIOD)
        .sort((a, b) => a.kode_periode.localeCompare(b.kode_periode));
}

function updateSliderFill(sliderEl, idx, total) {
    if (!sliderEl) return;
    const pct = total > 1 ? (idx / (total - 1)) * 100 : 100;
    sliderEl.style.setProperty('--fill-pct', `${pct}%`);
}

function renderPeriodRuler() {
    const yearSelect = document.getElementById('filterTahun');
    const monthSelect = document.getElementById('filterBulan');
    if (!yearSelect || !monthSelect || !periodsList.length) return;

    sortedPeriodsCache = getSortedPeriods();
    const years = [...new Set(sortedPeriodsCache.map(p => String(p.kode_periode).slice(0, 4)))].sort();
    const activeYear = String(selectedPeriod).slice(0, 4);
    yearSelect.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
    yearSelect.value = years.includes(activeYear) ? activeYear : years[years.length - 1];

    const monthsForYear = sortedPeriodsCache.filter(p => String(p.kode_periode).startsWith(yearSelect.value + '-'));
    monthSelect.innerHTML = monthsForYear.map(p => {
        const monthNames = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
        const monthName = monthNames[Number(String(p.kode_periode).slice(5, 7)) - 1] || p.kode_periode;
        return `<option value="${p.kode_periode}">${monthName}</option>`;
    }).join('');

    if (!monthsForYear.some(p => p.kode_periode === selectedPeriod)) {
        selectedPeriod = monthsForYear.length ? monthsForYear[monthsForYear.length - 1].kode_periode : selectedPeriod;
    }
    monthSelect.value = selectedPeriod;
    const cfg = getActivePeriodConfig();
    const addPeriodLbl = document.getElementById('add_period_label');
    const editPeriodLbl = document.getElementById('edit_period_label');
    if (addPeriodLbl) addPeriodLbl.innerText = `${cfg.kode_periode} — ${cfg.nama_periode}`;
    if (editPeriodLbl) editPeriodLbl.innerText = `${cfg.kode_periode} — ${cfg.nama_periode}`;
}

async function selectPeriodByCode(periodCode) {
    if (!periodCode) return;
    selectedPeriod = periodCode;
    renderPeriodRuler();

    const seq = ++periodRequestSeq;
    await loadNodesForPeriod(selectedPeriod);
    if (seq !== periodRequestSeq) return;

    renderLegendForPeriod();
    renderBoundary();
    renderMapLayers();
}

function getEffectivePabrikData(baseNode, periodCode = selectedPeriod) {
    const cfg = getActivePeriodConfig(periodCode);
    const riwayat = baseNode.riwayat_harga;

    // Jika node datang langsung dari API per-periode (tanpa riwayat_harga map), gunakan nilai dari API
    if (!riwayat) {
        const hasPrice = baseNode.harga_beli !== null && baseNode.harga_beli !== undefined && Number(baseNode.harga_beli) > 0;
        const isDummy = Boolean(baseNode.is_dummy) || String(baseNode.jenis_data || '').toLowerCase().includes('estimasi');
        return {
            ...baseNode,
            periode_label: cfg.nama_periode,
            periode_data: cfg.kode_periode,
            harga_beli: hasPrice ? Number(baseNode.harga_beli) : null,
            rafaksi_persen: hasPrice ? Number(baseNode.rafaksi_persen || 0) : null,
            harga_bersih: hasPrice ? computeHargaBersih(baseNode.harga_beli, baseNode.rafaksi_persen || 0) : null,
            jenis_data: baseNode.jenis_data || (hasPrice ? (isDummy ? 'Data Estimasi / Simulasi' : 'Harga tercatat') : 'Belum ada data'),
            is_dummy: hasPrice ? isDummy : false,
            sumber_data: baseNode.sumber_data || (hasPrice ? cfg.sumber_umum : 'Belum ada data harga tercatat pada periode ini')
        };
    }

    const entry = riwayat[cfg.kode_periode];
    if (entry && entry.harga_beli !== null && entry.harga_beli !== undefined && Number(entry.harga_beli) > 0) {
        const hb = Number(entry.harga_beli);
        const rf = Number(entry.rafaksi_persen || 0);
        const isDummy = Boolean(entry.is_dummy) || String(entry.jenis_data || '').toLowerCase().includes('estimasi');
        return {
            ...baseNode,
            periode_label: cfg.nama_periode,
            periode_data: cfg.kode_periode,
            harga_beli: hb,
            rafaksi_persen: rf,
            harga_bersih: computeHargaBersih(hb, rf),
            jenis_data: entry.jenis_data || (isDummy ? 'Data Estimasi / Simulasi' : 'Harga tercatat'),
            is_dummy: isDummy,
            sumber_data: entry.sumber_data || cfg.sumber_umum
        };
    }

    return {
        ...baseNode,
        periode_label: cfg.nama_periode,
        periode_data: cfg.kode_periode,
        harga_beli: null,
        rafaksi_persen: null,
        harga_bersih: null,
        jenis_data: 'Belum ada data',
        sumber_data: 'Belum ada data harga tercatat pada periode ini'
    };
}

function syncNodesForSelectedYear() {
    nodesData = rawNodesData.map(node => getEffectivePabrikData(node, selectedPeriod));
}

function getHargaColor(hargaBersih) {
    const cfg = getActivePeriodConfig();
    if (hargaBersih === null || hargaBersih === undefined || isNaN(hargaBersih) || Number(hargaBersih) <= 0) {
        return { bg: '#94a3b8', border: '#475569', label: 'Belum Ada Data' };
    }
    const tinggi = Number(cfg.threshold_tinggi) || 1000;
    const sedang = Number(cfg.threshold_sedang) || 945;

    if (hargaBersih >= tinggi) {
        return { bg: '#16a34a', border: '#14532d', label: `Tinggi (${cfg.label_singkat || cfg.kode_periode})` };
    }
    if (hargaBersih >= sedang) {
        return { bg: '#eab308', border: '#a16207', label: `Sedang (${cfg.label_singkat || cfg.kode_periode})` };
    }
    return { bg: '#dc2626', border: '#991b1b', label: `Rendah (${cfg.label_singkat || cfg.kode_periode})` };
}

function renderLegendForPeriod() {
    const cfg = getActivePeriodConfig();
    const tinggi = Number(cfg.threshold_tinggi) || 970;
    const sedang = Number(cfg.threshold_sedang) || 955;
    const dataYear = getDataYearForSelectedPeriod();
    const periodYear = String(cfg.kode_periode).slice(0, 4);

    const elBadge = document.getElementById('legendTahunBadge');
    const elTitle = document.getElementById('legendKlasifikasiTitle');
    const elGreen = document.getElementById('legendRowGreen');
    const elYellow = document.getElementById('legendRowYellow');
    const elRed = document.getElementById('legendRowRed');
    const elBGreen = document.getElementById('badgeLegendGreen');
    const elBYellow = document.getElementById('badgeLegendYellow');
    const elBRed = document.getElementById('badgeLegendRed');
    const elChoro = document.getElementById('labelTahunChoropleth');

    if (elBadge) elBadge.innerText = cfg.kode_periode;
    if (elTitle) elTitle.innerText = `Klasifikasi Harga Bersih (${cfg.label_singkat || cfg.kode_periode}):`;
    if (elGreen) elGreen.innerHTML = `<b>Tinggi (≥ Rp ${tinggi.toLocaleString('id-ID')}/Kg)</b> — ${cfg.catatan_tinggi || 'Destinasi Utama'}`;
    if (elYellow) elYellow.innerHTML = `<b>Sedang (Rp ${sedang.toLocaleString('id-ID')} – ${(tinggi - 1).toLocaleString('id-ID')}/Kg)</b> — ${cfg.catatan_sedang || 'Stabil'}`;
    if (elRed) elRed.innerHTML = `<b>Rendah (&lt; Rp ${sedang.toLocaleString('id-ID')}/Kg)</b> — ${cfg.catatan_rendah || 'Rentan Pasokan'}`;

    if (elBGreen) elBGreen.innerText = `🟢 ≥${tinggi.toLocaleString('id-ID')}`;
    if (elBYellow) elBYellow.innerText = `🟡 ${sedang.toLocaleString('id-ID')}-${(tinggi - 1).toLocaleString('id-ID')}`;
    if (elBRed) elBRed.innerText = `🔴 <${sedang.toLocaleString('id-ID')}`;

    if (elChoro) {
        elChoro.innerText = (dataYear !== periodYear)
            ? `(Ref. Satu Data ${dataYear})`
            : `(${dataYear})`;
    }
}

function renderDbStatusBadge() {
    const el = document.getElementById('dbStatusBadge');
    if (!el) return;
    if (dbStatusInfo.storage_mode === 'postgres') {
        el.classList.add('is-postgres');
        el.innerHTML = `🐘 <b>Database:</b> PostgreSQL + PostGIS (<code>${dbStatusInfo.database_name}</code>)`;
    } else {
        el.classList.remove('is-postgres');
        el.innerHTML = `⚠️ <b>Database:</b> belum terhubung <span style="color:#64748b">(cek DATABASE_URL)</span>`;
    }
}

// -----------------------------------------------------------------------------
// 4. Algoritma Otomatis: Vektor Aliran Perpindahan Pemasok (Low -> High)
// -----------------------------------------------------------------------------
function normalizeBuyerType(value) {
    const v = String(value || '').toLowerCase();
    if (v.includes('lapak') || v.includes('pengepul') || v.includes('pengumpul')) return 'Lapak Pengumpul';
    if (v.includes('pabrik') || v.includes('tapioka')) return 'Pabrik Tapioka';
    return value || 'Pabrik Tapioka';
}

function getFilteredNodes() {
    if (filterJenis === 'ALL') return nodesData;
    return nodesData.filter(n => normalizeBuyerType(n.jenis_pembeli) === normalizeBuyerType(filterJenis));
}

function generateVectors() {
    const vectors = [];
    const activeNodes = getFilteredNodes().filter(n => n.harga_bersih !== null && n.harga_bersih > 0);

    activeNodes.forEach(origin => {
        let bestDest = null;
        let bestGradient = 0;
        let bestDiff = 0;
        let bestDist = 0;

        activeNodes.forEach(dest => {
            if (origin.id === dest.id) return;

            if (dest.harga_bersih > origin.harga_bersih) {
                const distKm = calcDistance(origin.lat, origin.lng, dest.lat, dest.lng);

                if (distKm <= maxRadiusKm) {
                    const diff = Number((dest.harga_bersih - origin.harga_bersih).toFixed(2));
                    const gradient = diff / Math.max(distKm, 1.0);

                    if (gradient > bestGradient) {
                        bestGradient = gradient;
                        bestDest = dest;
                        bestDiff = diff;
                        bestDist = distKm;
                    }
                }
            }
        });

        if (bestDest) {
            vectors.push({
                origin: origin,
                dest: bestDest,
                diff: bestDiff,
                dist_km: bestDist,
                gradient: Number(bestGradient.toFixed(3))
            });
        }
    });

    return vectors;
}

// -----------------------------------------------------------------------------
// 5. Pengambilan Data (API-first dengan Fallback GeoJSON Lokal)
// -----------------------------------------------------------------------------
function mapFeaturesToNodes(features) {
    return (features || []).map((f, idx) => {
        const rawHb = f.properties.harga_beli ?? f.properties.harga_singkong ?? null;
        const hasPrice = rawHb !== null && rawHb !== undefined && rawHb !== '' && Number(rawHb) > 0;
        const hb = hasPrice ? parseFloat(rawHb) : null;
        const rf = hasPrice ? parseFloat(f.properties.rafaksi_persen || 0) : null;
        const h_net = hasPrice ? computeHargaBersih(hb, rf) : null;

        return {
            id: f.properties.id || f.id || (idx + 1),
            kode_pabrik: f.properties.kode_pabrik || '',
            nama_lokasi: f.properties.nama_lokasi || f.properties.nama_entitas,
            jenis_pembeli: normalizeBuyerType(f.properties.jenis_pembeli || f.properties.jenis_entitas || 'Pabrik Tapioka'),
            kabupaten: f.properties.kabupaten || f.properties.kab_kota,
            kecamatan: f.properties.kecamatan || '-',
            produksi_kab_ton: f.properties.produksi_kab_ton || 0,
            keyakinan_lokasi: f.properties.keyakinan_lokasi || '',
            sumber_koordinat: f.properties.sumber_koordinat || '',
            jenis_data: f.properties.jenis_data || (hasPrice ? 'Harga tercatat' : 'Belum ada data'),
            harga_beli: hb,
            rafaksi_persen: rf,
            harga_bersih: h_net,
            sumber_data: f.properties.sumber_data,
            riwayat_harga: f.properties.riwayat_harga || null,
            lat: f.geometry.coordinates[1],
            lng: f.geometry.coordinates[0]
        };
    });
}

async function fetchJsonWithFallback(primaryUrl) {
    const res = await fetch(primaryUrl);
    if (!res.ok) throw new Error(`Gagal memuat data dari ${primaryUrl} (HTTP ${res.status})`);
    return await res.json();
}

async function loadNodesForPeriod(periodCode) {
    let tGeo = null;
    try {
        const res = await fetch(getApiUrl('titik-sentra', null, { period: periodCode }));
        if (res.ok) {
            tGeo = await res.json();
            if (tGeo.storage_mode) {
                dbStatusInfo.storage_mode = tGeo.storage_mode;
                dbStatusInfo.postgis_active = tGeo.storage_mode === 'postgres';
            }
        }
    } catch (_) {}

    if (!tGeo) {
        throw new Error('Gagal memuat titik sentra dari API. Periksa koneksi database (DATABASE_URL).');
    }

    rawNodesData = mapFeaturesToNodes(tGeo.features);
    syncNodesForSelectedYear();
    updateFilterJenisLabels();
    renderDbStatusBadge();
}

async function loadAllData() {
    try {
        // 0. Status Database & Daftar Periode + Direktori Pabrik
        try {
            const statusRes = await fetch(getApiUrl('status'));
            if (statusRes.ok) {
                dbStatusInfo = await statusRes.json();
            }
        } catch (_) {}

        const periodPayload = await fetchJsonWithFallback(getApiUrl('periode'));
        periodsList = Array.isArray(periodPayload) ? periodPayload : (periodPayload.periods || []);
        renderPeriodRuler();

        try {
            const dirPayload = await fetchJsonWithFallback(getApiUrl('direktori'));
            direktoriList = Array.isArray(dirPayload) ? dirPayload : (dirPayload.data || []);
        } catch (_) {
            direktoriList = [];
        }

        // 1. Batas Kabupaten & Data Produksi Satu Data
        boundaryData = await fetchJsonWithFallback(getApiUrl('kabupaten'));
        await loadProductionOverrides();
        populateProductionSelectors();
        renderBoundary();

        // 2. Titik Pabrik Tapioka untuk periode aktif
        await loadNodesForPeriod(selectedPeriod);
        renderLegendForPeriod();
        renderMapLayers();
    } catch (err) {
        console.error('Error memuat data:', err);
        showLoadError(err);
    }
}

function showLoadError(err) {
    if (document.getElementById('loadErrorBanner')) return;
    const bar = document.createElement('div');
    bar.id = 'loadErrorBanner';
    bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#b91c1c;color:#fff;padding:10px 16px;font:600 14px Inter,sans-serif;text-align:center';
    bar.textContent = 'Data gagal dimuat: ' + (err && err.message ? err.message : 'periksa koneksi database / DATABASE_URL.');
    document.body.appendChild(bar);
}

function updateFilterJenisLabels() {
    const sel = document.getElementById('filterJenis');
    if (!sel) return;
    const countFactory = nodesData.filter(n => normalizeBuyerType(n.jenis_pembeli) === 'Pabrik Tapioka').length;
    const countCollector = nodesData.filter(n => normalizeBuyerType(n.jenis_pembeli) === 'Lapak Pengumpul').length;
    const countAll = nodesData.length;
    Array.from(sel.options).forEach(opt => {
        if (opt.value === 'Pabrik Tapioka') opt.textContent = `Pabrik (${countFactory} titik)`;
        else if (opt.value === 'Lapak Pengumpul') opt.textContent = `Lapak Pengepul (${countCollector} titik)`;
        else if (opt.value === 'ALL') opt.textContent = `Semua Entitas (${countAll} titik)`;
    });
}

// -----------------------------------------------------------------------------
// 6. Render Layer Choropleth Produksi Kabupaten (Satu Data)
// -----------------------------------------------------------------------------
function getChoroplethColor(ton) {
    return ton > 2000000 ? '#15803d' :
           ton > 1000000 ? '#22c55e' :
           ton > 300000  ? '#86efac' :
           ton > 50000   ? '#bbf7d0' :
                           '#f1f5f9';
}

function renderBoundary() {
    boundaryLayerGroup.clearLayers();
    if (!boundaryData) return;

    const dataYear = getDataYearForSelectedPeriod();
    const periodYear = String(selectedPeriod).slice(0, 4);

    L.geoJSON(boundaryData, {
        style: (feature) => {
            let prod = 0;
            if (feature.properties.data_tahunan && feature.properties.data_tahunan[dataYear]) {
                prod = feature.properties.data_tahunan[dataYear].produksi_ton || 0;
            } else {
                prod = feature.properties.produksi_kab_ton || 0;
            }
            return {
                color: '#334155',
                weight: 1.2,
                fillColor: getChoroplethColor(prod),
                fillOpacity: 0.45,
                dashArray: '2, 3'
            };
        },
        onEachFeature: (feature, layer) => {
            const name = feature.properties.name || feature.properties.KAB_KOTA || 'Kabupaten';
            let prodVal = 0;
            let luasVal = 0;
            let prodvtVal = 0;

            if (feature.properties.data_tahunan && feature.properties.data_tahunan[dataYear]) {
                const yrData = feature.properties.data_tahunan[dataYear];
                prodVal = yrData.produksi_ton;
                luasVal = yrData.luas_panen_ha;
                prodvtVal = yrData.produktivitas_ton_ha;
            } else {
                prodVal = feature.properties.produksi_kab_ton || 0;
                luasVal = feature.properties.luas_panen_ha || 0;
                prodvtVal = feature.properties.produktivitas_ton_ha || 0;
            }

            const prodStr = prodVal ? prodVal.toLocaleString('id-ID') + ' Ton' : '-';
            const luasStr = luasVal ? luasVal.toLocaleString('id-ID') + ' Ha' : '-';
            const prodvtStr = prodvtVal ? prodvtVal.toLocaleString('id-ID') + ' Ton/Ha' : '-';
            const dataBadge = (dataYear !== periodYear)
                ? `Periode Harga: ${selectedPeriod} (Ref. Satu Data ${dataYear})`
                : `Tahun Data: ${dataYear}`;

            layer.bindTooltip(`
                <div style="font-family: inherit; font-size: 0.8rem; line-height: 1.45;">
                    <div style="font-weight: 800; font-size: 0.9rem; color: #0f172a; margin-bottom: 3px;">${name}</div>
                    <span style="background: #e0f2fe; color: #0369a1; font-weight: 700; font-size: 0.72rem; padding: 2px 7px; border-radius: 4px; display: inline-block; margin-bottom: 4px;">${dataBadge}</span>
                    <div><span style="color: #64748b;">Produksi:</span> <b>${prodStr}</b></div>
                    <div><span style="color: #64748b;">Luas Panen:</span> <b>${luasStr}</b></div>
                    <div><span style="color: #64748b;">Produktivitas:</span> <b style="color: #15803d;">${prodvtStr}</b></div>
                </div>
            `, {
                sticky: true,
                className: 'kab-tooltip'
            });
        }
    }).addTo(boundaryLayerGroup);
}

// -----------------------------------------------------------------------------
// 7. Render Titik Sentra & Panah Perpindahan (Leaflet-PolylineDecorator)
// -----------------------------------------------------------------------------
function renderMapLayers() {
    const vectors = generateVectors();
    renderNodes();
    renderVectors(vectors);
    updateStats(vectors);
}

function renderNodes() {
    nodeLayerGroup.clearLayers();

    const factorySvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px;"><path d="M2 20h20M6 20V10l6 4V8l6 4V4h2v16H2z"/></svg>`;
    const scaleSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width: 13px; height: 13px;"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1zM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1zM7 21h10M12 3v18M3 7h18"/></svg>`;

    const visibleNodes = getFilteredNodes();

    visibleNodes.forEach(node => {
        const colorStyle = getHargaColor(node.harga_bersih);
        const isFactory = node.jenis_pembeli === 'Pabrik Tapioka';

        const markerClass = isFactory ? 'marker-pin-factory' : 'marker-pin-collector';
        const markerSize = isFactory ? [26, 26] : [22, 22];

        const isDummyNode = Boolean(node.is_dummy);
        const dummyStyle = isDummyNode ? 'border: 2px dashed #fef08a; opacity: 0.92;' : '';

        const customIcon = L.divIcon({
            className: 'custom-leaflet-marker',
            html: `
                <div class="marker-pin ${markerClass}" 
                     style="background-color: ${colorStyle.bg}; width: ${markerSize[0]}px; height: ${markerSize[1]}px; ${dummyStyle}">
                    ${isFactory ? factorySvg : scaleSvg}
                </div>
            `,
            iconSize: markerSize,
            iconAnchor: [markerSize[0] / 2, markerSize[1] / 2]
        });

        const marker = L.marker([node.lat, node.lng], { icon: customIcon });
        const kodeStr = node.kode_pabrik ? `<span style="color:#64748b;font-weight:600;">[${node.kode_pabrik}]</span> ` : '';
        const hasPrice = node.harga_bersih !== null && node.harga_bersih > 0;
        const brutoText = hasPrice ? `Rp ${node.harga_beli.toLocaleString('id-ID')} / Kg` : '<i style="color:#64748b;">Belum ada data</i>';
        const rafText = hasPrice ? `${node.rafaksi_persen}%` : '<i style="color:#64748b;">-</i>';
        const bersihText = hasPrice ? `Rp ${node.harga_bersih.toLocaleString('id-ID')} / Kg` : 'Belum ada data';
        const dummyBanner = '';
        const jenisDataBadge = (node.jenis_data ? `<div style="font-size:0.68rem;color:#475569;margin-top:2px;">Kategori: <b>${node.jenis_data}</b></div>` : '') + dummyBanner;
        const coordVerifyLink = (node.sumber_koordinat && node.sumber_koordinat.startsWith('http'))
            ? ` • <a href="${node.sumber_koordinat}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;">Google Maps</a>`
            : '';
        const keyakinanHtml = node.keyakinan_lokasi
            ? `<div style="font-size:0.69rem;color:#64748b;margin-top:2px;">Keyakinan Koordinat: <b>${node.keyakinan_lokasi}</b>${coordVerifyLink}</div>`
            : '';

        const popupContent = `
            <div class="ubikayu-popup">
                <h4>${kodeStr}${node.nama_lokasi}</h4>
                <span class="badge-entity ${isFactory ? 'badge-factory' : 'badge-collector'}">
                    ${isFactory ? '🏭 Pabrik Tapioka (Pengolah)' : '⚖️ Lapak Pengumpul (Perantara)'}
                </span>
                
                <div class="popup-grid">
                    <div class="popup-grid-item">
                        <span class="label">Periode Data:</span>
                        <span class="val"><b>${formatMonthYear(node.periode_data || selectedPeriod)}</b> (${node.periode_data || selectedPeriod})</span>
                    </div>
                    <div class="popup-grid-item">
                        <span class="label">Kabupaten / Kec:</span>
                        <span class="val">${node.kabupaten} (${node.kecamatan})</span>
                    </div>
                    <div class="popup-grid-item">
                        <span class="label">Harga Beli Bruto:</span>
                        <span class="val">${brutoText}</span>
                    </div>
                    <div class="popup-grid-item">
                        <span class="label">Rafaksi (Potongan):</span>
                        <span class="val">${rafText}</span>
                    </div>
                </div>

                <div class="popup-net-box" style="${hasPrice ? '' : 'background:#f1f5f9;border-left-color:#94a3b8;'}">
                    <span class="label" style="${hasPrice ? '' : 'color:#475569;'}">HARGA BERSIH DITERIMA:</span>
                    <div class="val" style="${hasPrice ? '' : 'color:#64748b;font-size:0.95rem;'}">${bersihText}</div>
                    <small style="color: #4b5563; font-size: 0.7rem;">Status: <b>${colorStyle.label}</b></small>
                    ${jenisDataBadge}
                </div>

                ${keyakinanHtml}
                <div style="font-size: 0.7rem; color: #64748b; margin-top: 4px; word-break: break-word;">
                    Sumber: <i>${node.sumber_data || 'Satu Data & Lapangan'}</i>
                </div>

                <button class="popup-btn-edit" onclick="openEditModal(${node.id})">
                    ✏️ ${hasPrice ? 'Ubah' : 'Isi'} Harga / Rafaksi (${formatMonthYear(node.periode_data || selectedPeriod)})
                </button>
            </div>
        `;

 marker.bindPopup(popupContent, {
            autoPan: true,
            autoPanPaddingTopLeft: L.point(20, 230)
        });

        marker.addTo(nodeLayerGroup);
    });
}

function renderVectors(vectors) {
    vectorLayerGroup.clearLayers();
    decoratorLayerGroup.clearLayers();

    vectors.forEach(vec => {
        const latlngs = [
            [vec.origin.lat, vec.origin.lng],
            [vec.dest.lat, vec.dest.lng]
        ];

        const polyline = L.polyline(latlngs, {
            color: '#d97706',
            weight: 2.4,
            opacity: 0.8,
            dashArray: '5, 6'
        });

        polyline.bindTooltip(`
            <b>Potensi Perpindahan Pemasok (${selectedPeriod})</b><br>
            Dari: ${vec.origin.nama_lokasi} (Rp ${vec.origin.harga_bersih.toLocaleString('id-ID')}/Kg)<br>
            Menuju: <b>${vec.dest.nama_lokasi}</b> (Rp ${vec.dest.harga_bersih.toLocaleString('id-ID')}/Kg)<br>
            Selisih Keuntungan: <b style="color: #16a34a;">+Rp ${vec.diff.toLocaleString('id-ID')}/Kg</b><br>
            Jarak Tempuh: <b>${vec.dist_km} Km</b> (Gradien: ${vec.gradient})
        `, { sticky: true });

        vectorLayerGroup.addLayer(polyline);

        if (typeof L.polylineDecorator === 'function') {
            const decorator = L.polylineDecorator(polyline, {
                patterns: [
                    {
                        offset: '95%',
                        repeat: 0,
                        symbol: L.Symbol.arrowHead({
                            pixelSize: 15,
                            polygon: false,
                            pathOptions: {
                                stroke: true,
                                color: '#b45309',
                                weight: 3.5,
                                opacity: 1
                            }
                        })
                    }
                ]
            });
            decoratorLayerGroup.addLayer(decorator);
        }
    });
}

// -----------------------------------------------------------------------------
// 8. Pembaruan Statistik KPI Real-Time
// -----------------------------------------------------------------------------
function updateStats(vectors) {
    const activeNodes = getFilteredNodes();
    const pricedNodes = activeNodes.filter(n => n.harga_bersih !== null && n.harga_bersih > 0);
    const totalNodes = activeNodes.length;
    const totalPriced = pricedNodes.length;
    const totalVectors = vectors.length;

    let sumBeli = 0;
    let sumRafaksi = 0;
    let sumBersih = 0;

    pricedNodes.forEach(n => {
        sumBeli += n.harga_beli;
        sumRafaksi += n.rafaksi_persen;
        sumBersih += n.harga_bersih;
    });

    const avgBeli = totalPriced ? Math.round(sumBeli / totalPriced) : 0;
    const avgRafaksi = totalPriced ? (sumRafaksi / totalPriced).toFixed(1) : '0.0';
    const avgBersih = totalPriced ? Math.round(sumBersih / totalPriced * 10) / 10 : 0;

    const elTotal = document.getElementById('stat-total-nodes');
    const elBeli = document.getElementById('stat-avg-bruto');
    const elRafaksi = document.getElementById('stat-avg-rafaksi');
    const elBersih = document.getElementById('stat-avg-bersih');
    const elVectors = document.getElementById('stat-total-vectors');

    if (elTotal) elTotal.innerText = `${totalPriced} / ${totalNodes}`;
    if (elBeli) elBeli.innerText = totalPriced ? `Rp ${avgBeli.toLocaleString('id-ID')}` : '-';
    if (elRafaksi) elRafaksi.innerText = totalPriced ? `${avgRafaksi}%` : '-';
    if (elBersih) elBersih.innerText = totalPriced ? `Rp ${avgBersih.toLocaleString('id-ID')}` : '-';
    if (elVectors) elVectors.innerText = totalVectors;

    const cfg = getActivePeriodConfig();
    const dataYear = getDataYearForSelectedPeriod();
    const periodYear = String(cfg.kode_periode).slice(0, 4);

    const elPeriodeBadge = document.getElementById('stat-periode-badge');
    const elDataNote = document.getElementById('stat-data-year-note');
    const elProvProd = document.getElementById('stat-prov-produksi');
    const elProvLuas = document.getElementById('stat-prov-luas');

    if (elPeriodeBadge) elPeriodeBadge.innerText = cfg.kode_periode;
    if (elDataNote) elDataNote.innerText = (dataYear !== periodYear) ? `(${dataYear})` : '';

    const provData = PROVINSI_TAHUNAN[dataYear];
    if (provData) {
        if (elProvProd) elProvProd.innerText = provData.produksi_ton.toLocaleString('id-ID') + ' Ton';
        if (elProvLuas) elProvLuas.innerText = provData.luas_panen_ha.toLocaleString('id-ID') + ' Ha';
    }
}

// -----------------------------------------------------------------------------
// 9. Ringkasan Statistik Kabupaten & Perbandingan Lintas Periode
// -----------------------------------------------------------------------------
async function renderSummaryModal() {
    const dbBox = document.getElementById('summaryDbInfo');
    const lblActive = document.getElementById('summaryActivePeriodLabel');
    const kabBody = document.querySelector('#kabupatenSummaryTable tbody');
    const compBody = document.querySelector('#periodComparisonTable tbody');

    const cfg = getActivePeriodConfig();
    if (lblActive) lblActive.innerText = `${cfg.kode_periode} (${cfg.nama_periode})`;

    if (dbBox) {
        if (dbStatusInfo.storage_mode === 'postgres') {
            dbBox.innerHTML = `
                <b>Basis Data Aktif:</b> PostgreSQL + PostGIS di Neon (<code>${dbStatusInfo.database_name}</code>)<br>
                <b>Tabel Utama:</b> <code>titik_sentra_ubikayu</code>, <code>periode_harga</code>, <code>harga_histori_ubikayu</code>, <code>direktori_pabrik</code>, dan <code>statistik_produksi</code>.
            `;
        } else {
            dbBox.innerHTML = `
                <b>Basis Data:</b> belum terhubung.<br>
                <small style="color:#64748b">Pastikan variabel <code>DATABASE_URL</code> (Neon) sudah diisi dan <code>database/schema.sql</code> + <code>database/seed.sql</code> sudah dijalankan.</small>
            `;
        }
    }

    if (kabBody) {
        kabBody.innerHTML = '';
        let totalDir = 0;
        let totalObs = 0;
        let allBruto = [];
        let allRaf = [];
        let allNet = [];

        TARGET_KABUPATEN.forEach(kab => {
            const kabNodes = getFilteredNodes().filter(n => n.kabupaten === kab);
            const dirCount = kabNodes.length;
            const pricedKabNodes = kabNodes.filter(n => n.harga_bersih !== null && n.harga_bersih > 0);
            totalDir += dirCount;
            totalObs += pricedKabNodes.length;

            if (pricedKabNodes.length === 0) {
                kabBody.innerHTML += `
                    <tr>
                        <td><b>${kab}</b></td>
                        <td>${dirCount} entitas</td>
                        <td>0 terdata (${kabNodes.length} titik)</td>
                        <td>-</td><td>-</td><td>-</td><td>-</td>
                    </tr>`;
                return;
            }

            const brutos = pricedKabNodes.map(n => n.harga_beli);
            const rafs = pricedKabNodes.map(n => n.rafaksi_persen);
            const nets = pricedKabNodes.map(n => n.harga_bersih);
            allBruto.push(...brutos);
            allRaf.push(...rafs);
            allNet.push(...nets);

            const avgB = Math.round(brutos.reduce((a, b) => a + b, 0) / pricedKabNodes.length);
            const avgR = (rafs.reduce((a, b) => a + b, 0) / pricedKabNodes.length).toFixed(1);
            const avgN = Math.round(nets.reduce((a, b) => a + b, 0) / pricedKabNodes.length * 10) / 10;
            const minB = Math.min(...brutos);
            const maxB = Math.max(...brutos);

            kabBody.innerHTML += `
                <tr>
                    <td><b>${kab}</b></td>
                    <td>${dirCount} entitas</td>
                    <td>${pricedKabNodes.length} terdata (${kabNodes.length} titik)</td>
                    <td>Rp ${avgB.toLocaleString('id-ID')}</td>
                    <td>${avgR}%</td>
                    <td><b style="color:#15803d;">Rp ${avgN.toLocaleString('id-ID')}</b></td>
                    <td>Rp ${minB.toLocaleString('id-ID')} – Rp ${maxB.toLocaleString('id-ID')}</td>
                </tr>`;
        });

        const totAvgB = allBruto.length ? Math.round(allBruto.reduce((a, b) => a + b, 0) / allBruto.length) : 0;
        const totAvgR = allRaf.length ? (allRaf.reduce((a, b) => a + b, 0) / allRaf.length).toFixed(1) : '0.0';
        const totAvgN = allNet.length ? Math.round(allNet.reduce((a, b) => a + b, 0) / allNet.length * 10) / 10 : 0;
        const totMinB = allBruto.length ? Math.min(...allBruto) : 0;
        const totMaxB = allBruto.length ? Math.max(...allBruto) : 0;

        kabBody.innerHTML += `
            <tr class="summary-total-row">
                <td>TOTAL / RATA-RATA 5 KABUPATEN</td>
                <td>${totalDir} pabrik</td>
                <td>${totalObs} titik</td>
                <td>Rp ${totAvgB.toLocaleString('id-ID')}</td>
                <td>${totAvgR}%</td>
                <td>Rp ${totAvgN.toLocaleString('id-ID')}</td>
                <td>Rp ${totMinB.toLocaleString('id-ID')} – Rp ${totMaxB.toLocaleString('id-ID')}</td>
            </tr>`;
    }

    if (compBody) {
        const activeYear = String(selectedPeriod).slice(0, 4);
        const yearLabel = document.getElementById('summaryComparisonYear');
        const periodNote = document.getElementById('summaryPeriodNote');
        if (yearLabel) yearLabel.textContent = activeYear;
        if (periodNote) periodNote.textContent = `Menampilkan ringkasan bulanan Januari–Desember ${activeYear} (hanya bulan yang sudah tersedia pada daftar periode).`;
        compBody.innerHTML = '<tr><td colspan="5">Memuat perbandingan periode...</td></tr>';
        const rows = [];
        const yearPeriods = [...periodsList]
            .filter(p => String(p.kode_periode || '').startsWith(activeYear + '-'))
            .sort((a, b) => a.kode_periode.localeCompare(b.kode_periode));
        for (const p of yearPeriods) {
            let pNodes = [];
            try {
                const res = await fetch(getApiUrl('titik-sentra', null, { period: p.kode_periode }));
                if (res.ok) {
                    const g = await res.json();
                    pNodes = mapFeaturesToNodes(g.features);
                }
            } catch (_) {}

            if (pNodes.length === 0 && rawFeaturesFallback.length > 0) {
                pNodes = mapFeaturesToNodes(rawFeaturesFallback).map(n => getEffectivePabrikData(n, p.kode_periode));
            }

            const scopedNodes = filterJenis === 'ALL' ? pNodes : pNodes.filter(n => normalizeBuyerType(n.jenis_pembeli) === normalizeBuyerType(filterJenis));
            const pricedPNodes = scopedNodes.filter(n => n.harga_bersih !== null && n.harga_bersih > 0);
            const count = pricedPNodes.length;
            const avgB = count ? Math.round(pricedPNodes.reduce((s, n) => s + n.harga_beli, 0) / count) : 0;
            const avgR = count ? (pricedPNodes.reduce((s, n) => s + n.rafaksi_persen, 0) / count).toFixed(1) : '-';
            const avgN = count ? Math.round(pricedPNodes.reduce((s, n) => s + n.harga_bersih, 0) / count * 10) / 10 : 0;
            const isActive = p.kode_periode === selectedPeriod;

            rows.push(`
                <tr class="${isActive ? 'active-period-row' : ''}">
                    <td><b>${formatMonthYear(p.kode_periode)}</b> (${p.kode_periode}) ${isActive ? '<span class="highlight-badge">Aktif</span>' : ''}</td>
                    <td>${p.regulasi || p.nama_periode} <small style="color:#64748b;">(${count} titik terdata)</small></td>
                    <td>${count ? `Rp ${avgB.toLocaleString('id-ID')} / Kg` : '-'}</td>
                    <td>${count ? `${avgR}%` : '-'}</td>
                    <td><b style="color:#15803d;">${count ? `Rp ${avgN.toLocaleString('id-ID')} / Kg` : '-'}</b></td>
                </tr>
            `);
        }
        compBody.innerHTML = rows.length ? rows.join('') : '<tr><td colspan="5">Belum ada periode bulanan yang tercatat untuk tahun ini.</td></tr>';
    }
}

// -----------------------------------------------------------------------------
// Statistik Produksi Satu Data Lampung
// -----------------------------------------------------------------------------
let activeStatsMetric = 'produksi_ton';
let productionOverrides = [];
let productionLoaded = false;
const STATS_METRICS = {
    luas_panen_ha: { label: 'Luas Panen', unit: 'ha', decimals: 1 },
    produksi_ton: { label: 'Produksi', unit: 'ton', decimals: 1 },
    produktivitas_ton_ha: { label: 'Produktivitas', unit: 'ton/ha', decimals: 3 }
};

function getAnnualStatsRows(year) {
    const features = boundaryData?.features || [];
    const base = new Map();
    features.forEach(feature => {
        const props = feature.properties || {};
        const annual = props.data_tahunan?.[String(year)];
        if (annual) base.set(String(props.name || '').replace(/^Kabupaten\s+/, ''), {
            name: String(props.name || '').replace(/^Kabupaten\s+/, ''),
            luas_panen_ha: Number(annual.luas_panen_ha) || 0,
            produksi_ton: Number(annual.produksi_ton) || 0,
            produktivitas_ton_ha: Number(annual.produktivitas_ton_ha) || 0
        });
    });
    productionOverrides.filter(r => String(r.tahun) === String(year)).forEach(r => base.set(r.kabupaten, {
        name: r.kabupaten, luas_panen_ha: Number(r.luas_panen_ha) || 0,
        produksi_ton: Number(r.produksi_ton) || 0,
        produktivitas_ton_ha: Number(r.produktivitas_ton_ha) || 0
    }));
    return [...base.values()].sort((a, b) => b[activeStatsMetric] - a[activeStatsMetric]);
}

function formatStatsNumber(value, decimals = 1) {
    return Number(value || 0).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: decimals });
}

function renderProductionStatistics() {
    const year = document.getElementById('statsYear')?.value || '2025';
    const rows = getAnnualStatsRows(year);
    const area = rows.reduce((sum, row) => sum + row.luas_panen_ha, 0);
    const production = rows.reduce((sum, row) => sum + row.produksi_ton, 0);
    const productivity = area > 0 ? production / area : 0;

    const areaEl = document.getElementById('statsTotalArea');
    const prodEl = document.getElementById('statsTotalProduction');
    const productivityEl = document.getElementById('statsTotalProductivity');
    if (areaEl) areaEl.textContent = formatStatsNumber(area, 1);
    if (prodEl) prodEl.textContent = formatStatsNumber(production, 1);
    if (productivityEl) productivityEl.textContent = formatStatsNumber(productivity, 3);

    const metric = STATS_METRICS[activeStatsMetric];
    const maxValue = Math.max(1, ...rows.map(row => row[activeStatsMetric]));
    const chart = document.getElementById('statsChart');
    if (chart) {
        chart.innerHTML = rows.length ? rows.map(row => `
            <div class="stats-bar-row">
                <div class="stats-bar-name" title="${row.name}">${row.name}</div>
                <div class="stats-bar-track"><div class="stats-bar-fill" style="width:${Math.max(0, row[activeStatsMetric] / maxValue * 100)}%"></div></div>
                <div class="stats-bar-value">${formatStatsNumber(row[activeStatsMetric], metric.decimals)} ${metric.unit}</div>
            </div>`).join('') : '<p>Data statistik untuk tahun ini belum tersedia.</p>';
    }

    const tbody = document.getElementById('statsDataTableBody');
    const tfoot = document.getElementById('statsDataTableFoot');
    if (tbody) tbody.innerHTML = rows.length ? rows.slice().sort((a, b) => a.name.localeCompare(b.name, 'id')).map(row => `
        <tr><td>${row.name}</td><td>${formatStatsNumber(row.luas_panen_ha, 1)}</td><td>${formatStatsNumber(row.produksi_ton, 1)}</td><td>${formatStatsNumber(row.produktivitas_ton_ha, 3)}</td></tr>`).join('') : '<tr><td colspan="4">Data belum tersedia.</td></tr>';
    if (tfoot) tfoot.innerHTML = rows.length ? `<tr><td>Total / Produktivitas Provinsi</td><td>${formatStatsNumber(area, 1)}</td><td>${formatStatsNumber(production, 1)}</td><td>${formatStatsNumber(productivity, 3)}</td></tr>` : '';

    document.querySelectorAll('.metric-button').forEach(button => button.classList.toggle('active', button.dataset.metric === activeStatsMetric));
}

function getPriceHistoryForYear(year) {
    const monthNames = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    const rows = [];
    for (let m = 1; m <= 12; m++) {
        const code = `${year}-${String(m).padStart(2,'0')}`;
        const values = [];
        (rawNodesData || []).forEach(node => {
            const h = node.riwayat_harga?.[code];
            if (h && Number(h.harga_beli) > 0) values.push({buy:Number(h.harga_beli), net:Number(h.harga_bersih ?? computeHargaBersih(h.harga_beli, h.rafaksi_persen || 0))});
            else if (!node.riwayat_harga && selectedPeriod === code && Number(node.harga_beli) > 0) values.push({buy:Number(node.harga_beli), net:Number(node.harga_bersih || computeHargaBersih(node.harga_beli,node.rafaksi_persen||0))});
        });
        rows.push({code, month:monthNames[m-1], count:values.length, buy:values.length?values.reduce((a,v)=>a+v.buy,0)/values.length:null, net:values.length?values.reduce((a,v)=>a+v.net,0)/values.length:null});
    }
    return rows;
}

function renderDashboard() {
    const year = document.getElementById('dashboardYear')?.value || '2026';
    const buyers = rawNodesData || [];
    const collectors = buyers.filter(n => String(n.jenis_pembeli || '').toLowerCase().includes('pengumpul') || String(n.jenis_pembeli || '').toLowerCase().includes('pengepul'));
    const monthly = getPriceHistoryForYear(year);
    const allPrices = [];
    buyers.forEach(node => { for(let m=1;m<=12;m++){const code=`${year}-${String(m).padStart(2,'0')}`;const h=node.riwayat_harga?.[code];if(h&&Number(h.harga_beli)>0){allPrices.push({buy:Number(h.harga_beli),net:Number(h.harga_bersih??computeHargaBersih(h.harga_beli,h.rafaksi_persen||0))});} else if(!node.riwayat_harga&&selectedPeriod===code&&Number(node.harga_beli)>0){allPrices.push({buy:Number(node.harga_beli),net:Number(node.harga_bersih||computeHargaBersih(node.harga_beli,node.rafaksi_persen||0))});}} });
    const avgBuy = allPrices.length ? allPrices.reduce((s,v)=>s+v.buy,0)/allPrices.length : null;
    const avgNet = allPrices.length ? allPrices.reduce((s,v)=>s+v.net,0)/allPrices.length : null;
    const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    const rupiah = v => v === null || !Number.isFinite(v) ? 'Belum tersedia' : `Rp ${Math.round(v).toLocaleString('id-ID')}`;
    setText('dashAvgBuy', rupiah(avgBuy)); setText('dashAvgNet', rupiah(avgNet));
    setText('dashBuyers', String(buyers.length)); setText('dashCollectors', String(collectors.length));
    const note=document.getElementById('dashboardDataNote');
    const yearEntries=buyers.flatMap(n=>Object.entries(n.riwayat_harga||{}).filter(([code,h])=>code.startsWith(`${year}-`) && Number(h.harga_beli)>0).map(([,h])=>h));
    if(note){const estimated=yearEntries.filter(h=>h.is_dummy||String(h.jenis_data||'').toLowerCase().includes('estimasi')||String(h.jenis_data||'').toLowerCase().includes('simulasi')).length;note.textContent=estimated?`Perhatian: ${estimated} catatan harga pada tahun ${year} berstatus estimasi/simulasi. Gunakan sebagai ilustrasi, bukan harga aktual lapangan. Data bulan/wilayah tanpa harga tidak dihitung sebagai nol.`:'Ringkasan menggunakan riwayat harga per bulan pada data titik pembeli. Data yang belum tersedia tidak dihitung sebagai nol.';}

    const chart = document.getElementById('priceMonthlyChart');
    if (chart) {
        const max = Math.max(1, ...monthly.flatMap(m=>[m.buy||0,m.net||0]));
        chart.innerHTML = monthly.map(m => `<div class="price-month-row"><div class="price-month-name">${m.month}</div><div class="price-month-bars">${m.count ? `<div class="price-bar-track"><div class="price-bar-buy" style="width:${m.buy/max*100}%"></div></div><div class="price-bar-track"><div class="price-bar-net" style="width:${m.net/max*100}%"></div></div>` : '<span class="price-no-data">Belum ada data harga</span>'}</div><div class="price-month-value">${m.count ? `Beli Rp ${Math.round(m.buy).toLocaleString('id-ID')}<br>Bersih Rp ${Math.round(m.net).toLocaleString('id-ID')}` : '-'}</div></div>`).join('') + '<div class="price-chart-legend"><span><i class="price-bar-buy"></i> Harga beli</span><span><i class="price-bar-net"></i> Harga bersih</span></div>';
    }
    const regionMap = new Map();
    buyers.forEach(n => {
        const kab = n.kabupaten || n.kabupaten_kota || 'Wilayah belum teridentifikasi';
        if (!regionMap.has(kab)) regionMap.set(kab,{name:kab,factory:0,collector:0,total:0,prices:[]});
        const r=regionMap.get(kab); r.total++;
        const kind=String(n.jenis_pembeli||'').toLowerCase();
        if (kind.includes('pengumpul')||kind.includes('pengepul')) r.collector++; else if (kind.includes('pabrik')) r.factory++;
        for(let m=1;m<=12;m++){const code=`${year}-${String(m).padStart(2,'0')}`;const h=n.riwayat_harga?.[code];if(h&&Number(h.harga_beli)>0)r.prices.push(Number(h.harga_bersih??computeHargaBersih(h.harga_beli,h.rafaksi_persen||0)));}
        if (!n.riwayat_harga && Number(n.harga_bersih)>0) r.prices.push(Number(n.harga_bersih));
    });
    const regions=[...regionMap.values()].sort((a,b)=>a.name.localeCompare(b.name,'id'));
    const regionChart=document.getElementById('priceRegionChart');
    if(regionChart){const max=Math.max(1,...regions.map(r=>r.prices.length?r.prices.reduce((a,b)=>a+b,0)/r.prices.length:0));regionChart.innerHTML=regions.length?regions.map(r=>{const avg=r.prices.length?r.prices.reduce((a,b)=>a+b,0)/r.prices.length:null;return `<div class="stats-bar-row"><div class="stats-bar-name">${escapeHtml(r.name)}</div><div class="stats-bar-track"><div class="stats-bar-fill" style="width:${avg?avg/max*100:0}%"></div></div><div class="stats-bar-value">${avg?`Rp ${Math.round(avg).toLocaleString('id-ID')}/kg`:'Belum ada harga'}</div></div>`}).join(''):'<p>Belum ada titik pembeli yang dapat dikelompokkan berdasarkan wilayah.</p>';}
    const tbody=document.getElementById('priceRegionTable');
    if(tbody) tbody.innerHTML=regions.length?regions.map(r=>{const avg=r.prices.length?r.prices.reduce((a,b)=>a+b,0)/r.prices.length:null;return `<tr><td>${escapeHtml(r.name)}</td><td>${r.factory}</td><td>${r.collector}</td><td>${r.total}</td><td>${avg?rupiah(avg):'-'}</td></tr>`}).join(''):'<tr><td colspan="5">Belum ada data titik pembeli.</td></tr>';
}

async function loadProductionOverrides() {
    try { const res=await fetch(getApiUrl('statistik-produksi')); if(!res.ok) throw new Error('API'); const data=await res.json(); productionOverrides=Array.isArray(data.data)?data.data:[]; productionLoaded=true; }
    catch(e){ productionOverrides=[]; productionLoaded=false; }
}

function populateProductionSelectors() {
    const regions=(boundaryData?.features||[]).map(f=>String(f.properties?.name||'').replace(/^Kabupaten\s+/, '')).filter(Boolean);
    const lastYear=Math.max(2036,new Date().getFullYear()+10); const years=Array.from({length:lastYear-2020},(_,i)=>String(2021+i));
    const y=document.getElementById('statsYear'), py=document.getElementById('productionYear'), r=document.getElementById('productionRegion'), dy=document.getElementById('dashboardYear');
    if(y){const current=y.value||'2025';y.innerHTML=years.map(v=>`<option value="${v}">${v}</option>`).join('');y.value=years.includes(current)?current:'2025';}
    if(py)py.innerHTML=years.map(v=>`<option value="${v}">${v}</option>`).join('');
    if(dy){const current=dy.value||'2026';dy.innerHTML=years.map(v=>`<option value="${v}">${v}</option>`).join('');dy.value=years.includes(current)?current:'2026';}
    if(r)r.innerHTML=regions.map(v=>`<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
}

function renderProductionCrud() {
    const body=document.getElementById('productionCrudBody'); if(!body)return;
    const selYear=String(document.getElementById('statsYear')?.value||'');
    const rows=productionOverrides.filter(r=>!selYear||String(r.tahun)===selYear).slice().sort((a,b)=>String(b.tahun).localeCompare(String(a.tahun))||a.kabupaten.localeCompare(b.kabupaten,'id'));
    body.innerHTML=rows.length?rows.map(r=>`<tr><td>${escapeHtml(r.kabupaten)}</td><td>${r.tahun}</td><td>${formatStatsNumber(r.luas_panen_ha,2)}</td><td>${formatStatsNumber(r.produksi_ton,2)}</td><td>${formatStatsNumber(r.produktivitas_ton_ha,3)}</td><td><button type="button" class="btn btn-outline-sm" data-edit-production="${r.id}">Edit</button> <button type="button" class="btn btn-danger-sm" data-delete-production="${r.id}">Hapus</button></td></tr>`).join(''):`<tr><td colspan="6">Belum ada data tambahan untuk tahun ${selYear}. Data sumber awal tetap tampil pada tabel statistik.</td></tr>`;
}

function resetProductionForm(){const f=document.getElementById('productionForm');f?.reset();document.getElementById('productionRecordId').value='';document.getElementById('productionForm')?.classList.add('hidden');document.getElementById('productionProductivity').value='';}
function updateProductionProductivity(){const a=Number(document.getElementById('productionArea').value),p=Number(document.getElementById('productionVolume').value);document.getElementById('productionProductivity').value=a>0&&p>=0?(p/a).toFixed(3):'';}

async function saveProductionRecord(event){event.preventDefault();const id=document.getElementById('productionRecordId').value;const area=Number(document.getElementById('productionArea').value),volume=Number(document.getElementById('productionVolume').value);if(!(area>0)||volume<0){alert('Luas panen harus lebih dari 0 dan produksi tidak boleh negatif.');return;}const payload={kabupaten:document.getElementById('productionRegion').value,tahun:document.getElementById('productionYear').value,luas_panen_ha:area,produksi_ton:volume,produktivitas_ton_ha:volume/area};try{const res=await fetch(getApiUrl('statistik-produksi',id||null),{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await res.json();if(!res.ok)throw new Error(data.error||'Gagal menyimpan data');await loadProductionOverrides();populateProductionSelectors();renderProductionStatistics();renderProductionCrud();resetProductionForm();alert('Data statistik produksi berhasil disimpan.');}catch(e){alert(`Data belum tersimpan: ${e.message}. Periksa koneksi database.`);}}

function editProductionRecord(id){const r=productionOverrides.find(x=>String(x.id)===String(id));if(!r)return;document.getElementById('productionRecordId').value=r.id;document.getElementById('productionRegion').value=r.kabupaten;document.getElementById('productionYear').value=r.tahun;document.getElementById('productionArea').value=r.luas_panen_ha;document.getElementById('productionVolume').value=r.produksi_ton;updateProductionProductivity();document.getElementById('productionForm').classList.remove('hidden');document.getElementById('productionForm').scrollIntoView({behavior:'smooth',block:'center'});}
async function deleteProductionRecord(id){if(!confirm('Hapus data tambahan ini? Data sumber awal tidak akan dihapus.'))return;try{const res=await fetch(getApiUrl('statistik-produksi',id),{method:'DELETE'});const data=await res.json();if(!res.ok)throw new Error(data.error||'Gagal menghapus');await loadProductionOverrides();renderProductionStatistics();renderProductionCrud();}catch(e){alert(`Data gagal dihapus: ${e.message}`);}}

function exportPriceCsv(){const year=document.getElementById('dashboardYear')?.value||'2026';const rows=getPriceHistoryForYear(year);downloadCsv(`ringkasan_harga_ubi_kayu_${year}.csv`,[['Tahun','Bulan','Jumlah Titik Harga','Rata-rata Harga Beli (Rp/kg)','Rata-rata Harga Bersih (Rp/kg)'],...rows.map(r=>[year,r.month,r.count,r.buy??'',r.net??''])]);}
function printPriceReport(){const year=document.getElementById('dashboardYear')?.value||'2026';const rows=getPriceHistoryForYear(year);const html=rows.map(r=>`<tr><td>${r.month}</td><td>${r.count}</td><td>${r.buy?Math.round(r.buy).toLocaleString('id-ID'):'-'}</td><td>${r.net?Math.round(r.net).toLocaleString('id-ID'):'-'}</td></tr>`).join('');const w=window.open('','_blank');if(!w){alert('Izinkan pop-up browser untuk membuat PDF.');return;}w.document.write(`<!doctype html><html lang="id"><meta charset="utf-8"><title>Ringkasan Harga ${year}</title><style>body{font:12px Arial;padding:28px;color:#24364b}table{border-collapse:collapse;width:100%;margin-top:20px}td,th{border:1px solid #ccd6e0;padding:9px;text-align:left}th{background:#eef4fa}</style><h1>Ringkasan Harga Ubi Kayu Lampung</h1><p>Tahun ${year} · Rata-rata dihitung dari titik yang memiliki data harga</p><table><thead><tr><th>Bulan</th><th>Jumlah Titik</th><th>Harga Beli Rata-rata (Rp/kg)</th><th>Harga Bersih Rata-rata (Rp/kg)</th></tr></thead><tbody>${html}</tbody></table><script>window.onload=()=>window.print()<\/script></html>`);w.document.close();}

function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function setMainView(view) {
    const isMap=view==='map', isStats=view==='stats', isDashboard=view==='dashboard';
    document.body.classList.toggle('workspace-mode',!isMap);
    document.getElementById('statsPage')?.classList.toggle('hidden',!isStats);
    document.getElementById('dashboardPage')?.classList.toggle('hidden',!isDashboard);
    ['navPeta','navRingkasan','navStatistik'].forEach(id=>document.getElementById(id)?.classList.remove('active'));
    document.getElementById(isMap?'navPeta':isDashboard?'navRingkasan':'navStatistik')?.classList.add('active');
    if(isStats){populateProductionSelectors();renderProductionStatistics();renderProductionCrud();}
    if(isDashboard)renderDashboard();
    if(isMap&&map)setTimeout(()=>map.invalidateSize(),80);
}

function downloadCsv(filename, rows) {
    if (!rows.length) { alert('Tidak ada data yang dapat diekspor.'); return; }
    const csv = '\uFEFF' + rows.map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

function exportStatisticsCsv() {
    const year = document.getElementById('statsYear')?.value || '2025';
    const rows = getAnnualStatsRows(year).slice().sort((a,b)=>a.name.localeCompare(b.name,'id'));
    downloadCsv(`statistik_produksi_ubi_kayu_${year}.csv`, [['Tahun','Kabupaten/Kota','Luas Panen (ha)','Produksi (ton)','Produktivitas (ton/ha)'], ...rows.map(r=>[year,r.name,r.luas_panen_ha,r.produksi_ton,r.produktivitas_ton_ha])]);
}

// -----------------------------------------------------------------------------
// 10. Event Listeners UI & Interaksi Modal CRUD
// -----------------------------------------------------------------------------
function initEventListeners() {
    document.getElementById('navPeta')?.addEventListener('click', () => setMainView('map'));
    document.getElementById('navRingkasan')?.addEventListener('click', () => setMainView('dashboard'));
    document.getElementById('navStatistik')?.addEventListener('click', () => setMainView('stats'));
    document.getElementById('dashboardYear')?.addEventListener('change', renderDashboard);
    document.getElementById('btnExportStats')?.addEventListener('click', exportStatisticsCsv);
    document.getElementById('statsYear')?.addEventListener('change', () => { renderProductionStatistics(); renderProductionCrud(); });
    document.getElementById('btnExportPrice')?.addEventListener('click', exportPriceCsv);
    document.getElementById('btnPrintPrice')?.addEventListener('click', printPriceReport);
    document.getElementById('btnPrintReport')?.addEventListener('click', () => { const y=document.getElementById('statsYear')?.value||'2025'; const rows=getAnnualStatsRows(y); const csvRows=[['Kabupaten/Kota','Luas Panen (ha)','Produksi (ton)','Produktivitas (ton/ha)'],...rows.map(r=>[r.name,r.luas_panen_ha,r.produksi_ton,r.produktivitas_ton_ha])]; const w=window.open('','_blank'); if(!w){alert('Izinkan pop-up browser untuk membuat PDF.');return;} const body=csvRows.slice(1).map(r=>`<tr>${r.map(v=>`<td>${escapeHtml(v)}</td>`).join('')}</tr>`).join(''); w.document.write(`<html><meta charset="utf-8"><title>Statistik Produksi ${y}</title><style>body{font:12px Arial;padding:28px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccd6e0;padding:8px}</style><h1>Statistik Produksi Ubi Kayu ${y}</h1><table><tr><th>Kabupaten/Kota</th><th>Luas Panen</th><th>Produksi</th><th>Produktivitas</th></tr>${body}</table><script>window.onload=()=>window.print()<\/script></html>`);w.document.close(); });
    document.getElementById('btnNewProduction')?.addEventListener('click',()=>{resetProductionForm();document.getElementById('productionForm')?.classList.remove('hidden');});
    document.getElementById('btnCancelProduction')?.addEventListener('click',resetProductionForm);
    document.getElementById('productionForm')?.addEventListener('submit',saveProductionRecord);
    ['productionArea','productionVolume'].forEach(id=>document.getElementById(id)?.addEventListener('input',updateProductionProductivity));
    document.getElementById('productionCrudBody')?.addEventListener('click',e=>{const edit=e.target.closest('[data-edit-production]');const del=e.target.closest('[data-delete-production]');if(edit)editProductionRecord(edit.dataset.editProduction);if(del)deleteProductionRecord(del.dataset.deleteProduction);});
    document.querySelectorAll('.metric-button').forEach(button => button.addEventListener('click', () => {
        activeStatsMetric = button.dataset.metric || 'produksi_ton';
        renderProductionStatistics();
    }));
    // Klik area gelap di luar kotak modal untuk menutup dialog tanpa wajib menekan X.
    ['summaryModal', 'addModal', 'editModal', 'addPeriodModal'].forEach((modalId) => {
        const backdrop = document.getElementById(modalId);
        if (!backdrop) return;
        backdrop.addEventListener('click', (event) => {
            if (event.target !== backdrop) return;
            backdrop.classList.add('hidden');
            if (modalId === 'addModal') removeTempMarker();
        });
    });
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        ['summaryModal', 'addModal', 'editModal', 'addPeriodModal'].forEach(id => document.getElementById(id)?.classList.add('hidden'));
        removeTempMarker();
    });

    // Filter periode terpisah: tahun dan bulan.
    const yearFilter = document.getElementById('filterTahun');
    const monthFilter = document.getElementById('filterBulan');
    if (yearFilter) {
        yearFilter.addEventListener('change', () => {
            const months = getSortedPeriods().filter(p => String(p.kode_periode).startsWith(yearFilter.value + '-'));
            if (!months.length) return;
            const preferred = months.find(p => p.kode_periode.endsWith('-' + String(selectedPeriod).slice(5, 7))) || months[months.length - 1];
            selectedPeriod = preferred.kode_periode;
            renderPeriodRuler();
            selectPeriodByCode(selectedPeriod);
        });
    }
    if (monthFilter) {
        monthFilter.addEventListener('change', (e) => selectPeriodByCode(e.target.value));
    }

    // Filter Dropdown Jenis Pembeli
    const selFilter = document.getElementById('filterJenis');
    if (selFilter) {
        selFilter.addEventListener('change', (e) => {
            filterJenis = e.target.value;
            renderMapLayers();
        });
    }

    // Slider Radius Transportasi Jalan
    const sliderRadius = document.getElementById('sliderRadius');
    const labelRadius = document.getElementById('labelRadius');
    if (sliderRadius) {
        sliderRadius.addEventListener('input', (e) => {
            maxRadiusKm = parseInt(e.target.value, 10) || 100;
            if (labelRadius) labelRadius.innerText = `${maxRadiusKm} km`;
            renderMapLayers();
        });
    }

    // Modal Tambah Titik
    const addModal = document.getElementById('addModal');
    const btnOpenAdd = document.getElementById('btnOpenAddModal');
    const btnCloseAdd = document.getElementById('btnCloseAddModal');
    const btnCancelAdd = document.getElementById('btnCancelAdd');

    if (btnOpenAdd && addModal) {
        btnOpenAdd.addEventListener('click', () => {
            resetAddForm();
            addModal.classList.remove('hidden');
        });
    }
    if (btnCloseAdd && addModal) {
        btnCloseAdd.addEventListener('click', () => {
            addModal.classList.add('hidden');
            removeTempMarker();
        });
    }
    if (btnCancelAdd && addModal) {
        btnCancelAdd.addEventListener('click', () => {
            addModal.classList.add('hidden');
            removeTempMarker();
        });
    }

    // Live Preview Harga Bersih (Form Tambah)
    const inHarga = document.getElementById('add_harga');
    const inRafaksi = document.getElementById('add_rafaksi');
    const prevNet = document.getElementById('add_preview_net');
    const updateAddPreview = () => {
        if (!prevNet) return;
        const net = computeHargaBersih(inHarga ? inHarga.value : 0, inRafaksi ? inRafaksi.value : 0);
        prevNet.innerText = `Rp ${net.toLocaleString('id-ID')} / Kg`;
    };
    if (inHarga) inHarga.addEventListener('input', updateAddPreview);
    if (inRafaksi) inRafaksi.addEventListener('input', updateAddPreview);

    // Dropdown Kabupaten -> isi dropdown Kecamatan
    const selKabAdd = document.getElementById('add_kab');
    if (selKabAdd) {
        selKabAdd.addEventListener('change', () => populateKecamatanDropdown(selKabAdd.value));
    }

    // Auto-deteksi Kabupaten & Kecamatan saat Latitude/Longitude diketik manual
    const inLatManual = document.getElementById('add_lat');
    const inLngManual = document.getElementById('add_lng');
    const handleManualCoord = () => {
        const lat = parseCoord(inLatManual ? inLatManual.value : '');
        const lng = parseCoord(inLngManual ? inLngManual.value : '');
        if (!isNaN(lat) && !isNaN(lng)) {
            setTempMarker(lat, lng);
            const selKabNow = document.getElementById('add_kab');
            // Isi otomatis hanya jika kabupaten belum dipilih manual (atau sedang terkunci dari klik peta)
            if (selKabNow && (selKabNow.disabled || !selKabNow.value)) {
                const kabFeature = findKabupatenByLatLng(lat, lng);
                if (kabFeature) {
                    setKabupatenSelect(formatKabupatenName(kabFeature.properties.name || kabFeature.properties.KAB_KOTA || ''), selKabNow.disabled);
                }
            }
        }
    };
    if (inLatManual) inLatManual.addEventListener('change', handleManualCoord);
    if (inLngManual) inLngManual.addEventListener('change', handleManualCoord);

    // Submit Form Tambah Titik Baru — hanya nyatakan berhasil jika server benar-benar menyimpan.
    const addForm = document.getElementById('addLocationForm');
    if (addForm) {
        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = addForm.querySelector('button[type="submit"]');
            if (submitBtn?.disabled) return;

            const lat = parseCoord(document.getElementById('add_lat')?.value);
            const lng = parseCoord(document.getElementById('add_lng')?.value);
            const kab = (document.getElementById('add_kab')?.value || '').trim();
            const nama = (document.getElementById('add_nama')?.value || '').trim();
            const harga = Number(document.getElementById('add_harga')?.value);
            const rafaksi = Number(document.getElementById('add_rafaksi')?.value);

            if (!nama || !kab || kab === 'Di luar wilayah Lampung' || !Number.isFinite(lat) || !Number.isFinite(lng) ||
                !Number.isFinite(harga) || harga <= 0 || !Number.isFinite(rafaksi) || rafaksi < 0 || rafaksi > 60) {
                alert('Periksa kembali nama, lokasi di wilayah Lampung, harga beli, dan rafaksi (0–60%).');
                return;
            }

            const kabFeatureCek = findKabupatenByLatLng(lat, lng);
            if (kabFeatureCek) {
                const kabKoordinat = formatKabupatenName(kabFeatureCek.properties.name || kabFeatureCek.properties.KAB_KOTA || '');
                if (kabKoordinat !== kab) {
                    alert(`Koordinat berada di ${kabKoordinat}, bukan ${kab}. Samakan pilihan kabupaten atau perbaiki koordinatnya.`);
                    return;
                }
            }

            const payload = {
                nama_lokasi: nama,
                jenis_pembeli: document.getElementById('add_jenis')?.value || 'Pabrik Tapioka',
                kabupaten: kab,
                kecamatan: document.getElementById('add_kec')?.value || '-',
                harga_beli: harga,
                rafaksi_persen: rafaksi,
                latitude: lat,
                longitude: lng,
                sumber_data: (document.getElementById('add_sumber')?.value || '').trim() || 'Input Pengguna WebGIS',
                periode: selectedPeriod
            };

            if (submitBtn) { submitBtn.disabled = true; submitBtn.dataset.originalText = submitBtn.textContent; submitBtn.textContent = 'Menyimpan...'; }
            try {
                const res = await fetch(getApiUrl('titik-sentra'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const result = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(result.error || `Server menolak penyimpanan (HTTP ${res.status})`);
                if (result.storage_mode) dbStatusInfo.storage_mode = result.storage_mode;
                addModal.classList.add('hidden');
                removeTempMarker();
                await loadNodesForPeriod(selectedPeriod);
                renderMapLayers();
                alert(result.message || 'Titik berhasil disimpan.');
            } catch (err) {
                alert(`Titik belum tersimpan. ${err.message || 'Periksa koneksi server dan konfigurasi API.'}`);
            } finally {
                if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.originalText || 'Simpan'; }
            }
        });
    }

    // Modal Edit
    const editModal = document.getElementById('editModal');
    const btnCloseEdit = document.getElementById('btnCloseEditModal');
    if (btnCloseEdit && editModal) {
        btnCloseEdit.addEventListener('click', () => editModal.classList.add('hidden'));
    }

    const editHarga = document.getElementById('edit_harga');
    const editRafaksi = document.getElementById('edit_rafaksi');
    const editPrevNet = document.getElementById('edit_preview_net');
    const updateEditPreview = () => {
        if (!editPrevNet) return;
        const net = computeHargaBersih(editHarga ? editHarga.value : 0, editRafaksi ? editRafaksi.value : 0);
        editPrevNet.innerText = `Rp ${net.toLocaleString('id-ID')} / Kg`;
    };
    if (editHarga) editHarga.addEventListener('input', updateEditPreview);
    if (editRafaksi) editRafaksi.addEventListener('input', updateEditPreview);

    const editForm = document.getElementById('editLocationForm');
    if (editForm) {
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('edit_id').value;
            const payload = {
                nama_lokasi: document.getElementById('edit_nama').value.trim(),
                harga_beli: parseFloat(document.getElementById('edit_harga').value),
                rafaksi_persen: parseFloat(document.getElementById('edit_rafaksi').value),
                sumber_data: document.getElementById('edit_sumber').value.trim(),
                periode: selectedPeriod
            };

            try {
                const res = await fetch(getApiUrl('titik-sentra', id), {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const result = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(result.error || `Server menolak perubahan (HTTP ${res.status})`);
                editModal.classList.add('hidden');
                await loadNodesForPeriod(selectedPeriod);
                renderMapLayers();
            } catch (err) {
                alert(`Perubahan belum tersimpan. ${err.message || 'Periksa koneksi server.'}`);
            }
        });
    }

    const btnDelete = document.getElementById('btnDeleteLocation');
    if (btnDelete) {
        btnDelete.addEventListener('click', async () => {
            const id = document.getElementById('edit_id').value;
            if (!id || !confirm('Hapus titik ini beserta riwayat harga seluruh periodenya? Tindakan ini tidak dapat dibatalkan.')) return;
            btnDelete.disabled = true;
            const oldText = btnDelete.textContent;
            btnDelete.textContent = 'Menghapus...';
            try {
                const res = await fetch(getApiUrl('titik-sentra', id), { method: 'DELETE' });
                const result = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(result.error || `Gagal menghapus (HTTP ${res.status})`);
                editModal.classList.add('hidden');
                await loadNodesForPeriod(selectedPeriod);
                renderMapLayers();
                alert(result.message || 'Titik berhasil dihapus.');
            } catch (err) {
                alert(`Titik belum terhapus dari penyimpanan. ${err.message || 'Periksa koneksi server.'}`);
            } finally {
                btnDelete.disabled = false;
                btnDelete.textContent = oldText || 'Hapus Titik';
            }
        });
    }

    // Modal Tambah Periode Baru
    const addPeriodModal = document.getElementById('addPeriodModal');
    const btnOpenAddPeriod = document.getElementById('btnOpenAddPeriodModal');
    const btnCloseAddPeriod = document.getElementById('btnCloseAddPeriodModal');
    const btnCancelAddPeriod = document.getElementById('btnCancelAddPeriod');
    const pHarga = document.getElementById('period_harga_awal');
    const pRaf = document.getElementById('period_rafaksi_awal');
    const pPrev = document.getElementById('period_preview_net');

    const updatePeriodPreview = () => {
        if (!pPrev) return;
        const net = computeHargaBersih(pHarga ? pHarga.value : 0, pRaf ? pRaf.value : 0);
        pPrev.innerText = `Rp ${net.toLocaleString('id-ID')} / Kg`;
    };
    if (pHarga) pHarga.addEventListener('input', updatePeriodPreview);
    if (pRaf) pRaf.addEventListener('input', updatePeriodPreview);

    // Isi pilihan Tahun Data Pertanian 2021-2036 (sama dengan filter statistik)
    const pTahunData = document.getElementById('period_tahun_data');
    if (pTahunData && !pTahunData.options.length) {
        const lastYr = Math.max(2036, new Date().getFullYear() + 10);
        for (let y = 2021; y <= lastYr; y++) {
            pTahunData.add(new Option(y === 2025 ? '2025 (Satu Data)' : String(y), String(y), y === 2025, y === 2025));
        }
        pTahunData.value = '2025';
    }

    if (btnOpenAddPeriod && addPeriodModal) {
        btnOpenAddPeriod.addEventListener('click', () => {
            updatePeriodPreview();
            addPeriodModal.classList.remove('hidden');
        });
    }
    if (btnCloseAddPeriod && addPeriodModal) {
        btnCloseAddPeriod.addEventListener('click', () => addPeriodModal.classList.add('hidden'));
    }
    if (btnCancelAddPeriod && addPeriodModal) {
        btnCancelAddPeriod.addEventListener('click', () => addPeriodModal.classList.add('hidden'));
    }

    const addPeriodForm = document.getElementById('addPeriodForm');
    if (addPeriodForm) {
        addPeriodForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const code = document.getElementById('period_kode').value.trim();
            const nama = document.getElementById('period_nama').value.trim();
            if (code > MAX_ALLOWED_PERIOD) {
                alert('Periode masa depan (di atas Desember 2036) tidak diperbolehkan.');
                return;
            }
            const tahunData = document.getElementById('period_tahun_data').value;
            const hbAwal = parseFloat(document.getElementById('period_harga_awal').value);
            const rfAwal = parseFloat(document.getElementById('period_rafaksi_awal').value);
            const sumber = document.getElementById('period_sumber').value.trim();

            try {
                const res = await fetch(getApiUrl('periode'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        kode_periode: code,
                        nama_periode: nama,
                        label_singkat: code,
                        tahun_bps: tahunData,
                        tahun_data: tahunData,
                        regulasi: sumber,
                        sumber_umum: sumber,
                        harga_beli_awal: hbAwal,
                        rafaksi_awal: rfAwal
                    })
                });
                const result = await res.json();
                if (!res.ok) throw new Error(result.error || 'Gagal menambah periode');

                selectedPeriod = code;
                const periodPayload = await fetchJsonWithFallback(getApiUrl('periode'));
                periodsList = Array.isArray(periodPayload) ? periodPayload : (periodPayload.periods || []);
                renderPeriodRuler();

                addPeriodModal.classList.add('hidden');
                addPeriodForm.reset();

                await loadNodesForPeriod(selectedPeriod);
                renderLegendForPeriod();
                renderBoundary();
                renderMapLayers();
            } catch (err) {
                alert('Gagal menyimpan periode baru: ' + err.message);
            }
        });
    }

    // Modal Ringkasan Statistik
    const summaryModal = document.getElementById('summaryModal');
    const btnOpenSummary = document.getElementById('btnOpenSummaryModal');
    const btnCloseSummary = document.getElementById('btnCloseSummaryModal');

    if (btnOpenSummary && summaryModal) {
        btnOpenSummary.addEventListener('click', async () => {
            summaryModal.classList.remove('hidden');
            await renderSummaryModal();
        });
    }
    if (btnCloseSummary && summaryModal) {
        btnCloseSummary.addEventListener('click', () => summaryModal.classList.add('hidden'));
    }
}

// -----------------------------------------------------------------------------
// 11. Interaksi Klik Peta & Modal Edit
// -----------------------------------------------------------------------------
function onMapClick(e) {
    const addModal = document.getElementById('addModal');
    const editModal = document.getElementById('editModal');
    const summaryModal = document.getElementById('summaryModal');
    const addPeriodModal = document.getElementById('addPeriodModal');
    if (!addModal) return;

    if ((editModal && !editModal.classList.contains('hidden')) ||
        (summaryModal && !summaryModal.classList.contains('hidden')) ||
        (addPeriodModal && !addPeriodModal.classList.contains('hidden'))) {
        return;
    }

    const lat = Number(e.latlng.lat.toFixed(5));
    const lng = Number(e.latlng.lng.toFixed(5));

    resetAddForm();
    addModal.classList.remove('hidden');

    const inLat = document.getElementById('add_lat');
    const inLng = document.getElementById('add_lng');
    const inKab = document.getElementById('add_kab');

    if (inLat) inLat.value = lat;
    if (inLng) inLng.value = lng;
    setTempMarker(lat, lng);

    const kabFeature = findKabupatenByLatLng(lat, lng);
    if (kabFeature) {
        const rawKab = kabFeature.properties.name || kabFeature.properties.KAB_KOTA || '';
        setKabupatenSelect(formatKabupatenName(rawKab), true);
    } else {
        setKabupatenSelect('Di luar wilayah Lampung', true);
    }
}

function openEditModal(id) {
    const node = nodesData.find(n => String(n.id) === String(id));
    if (!node) return;

    const editModal = document.getElementById('editModal');
    if (!editModal) return;

    const cfg = getActivePeriodConfig();
    const editPeriodLbl = document.getElementById('edit_period_label');
    if (editPeriodLbl) editPeriodLbl.innerText = `${cfg.kode_periode} — ${cfg.nama_periode}`;

    const hasPrice = node.harga_bersih !== null && node.harga_bersih > 0;
    document.getElementById('edit_id').value = node.id;
    document.getElementById('edit_nama').value = node.nama_lokasi;
    document.getElementById('edit_jenis').value = node.jenis_pembeli;
    document.getElementById('edit_kab').value = node.kabupaten;
    document.getElementById('edit_harga').value = hasPrice ? node.harga_beli : '';
    document.getElementById('edit_rafaksi').value = hasPrice ? node.rafaksi_persen : '';
    document.getElementById('edit_sumber').value = hasPrice ? (node.sumber_data || '') : '';
    document.getElementById('edit_preview_net').innerText = hasPrice
        ? `Rp ${node.harga_bersih.toLocaleString('id-ID')} / Kg`
        : 'Rp - / Kg';

    editModal.classList.remove('hidden');
}
