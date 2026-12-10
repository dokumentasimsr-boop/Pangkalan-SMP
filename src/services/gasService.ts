import {
  Anggota,
  AppConfig,
  Dokumentasi,
  Inventaris,
  JadwalLatihan,
  Kegiatan,
  KeuanganRecord,
  LogAktivitas,
  MateriLatihan,
  Pembina,
  PencapaianSKK,
  PencapaianSKU,
  PresensiRecord,
  Prestasi,
  ProgramKerja,
  Regu,
  SKKItem,
  SKUItem,
  SuratRecord,
  User,
  LandingPageContent,
  LandingKegiatanItem,
  LandingKarakterItem,
  LandingReguItem,
  LandingPembinaItem,
} from '../types';

/**
 * URL Web App Google Apps Script default terintegrasi langsung
 */
export const DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycby-8H2ZkmqDGumaaYQQmOgdTMdC2n_C0sWmZ22VHHONSy3S0CA-2UCCmzDnPxgrob2f/exec';

export interface FullDatabasePayload {
  config?: Partial<AppConfig>;
  users?: User[];
  pembina?: Pembina[];
  anggota?: Anggota[];
  regu?: Regu[];
  programKerja?: ProgramKerja[];
  jadwalLatihan?: JadwalLatihan[];
  materiLatihan?: MateriLatihan[];
  presensi?: PresensiRecord[];
  pencapaianSKU?: PencapaianSKU[];
  pencapaianSKK?: PencapaianSKK[];
  kegiatan?: Kegiatan[];
  inventaris?: Inventaris[];
  keuangan?: KeuanganRecord[];
  prestasi?: Prestasi[];
  dokumentasi?: Dokumentasi[];
  suratMenyurat?: SuratRecord[];
  logAktivitas?: LogAktivitas[];
  spreadsheetId?: string;
  landingContent?: LandingPageContent;
  landingIdentitas?: Array<{ Parameter: string; Nilai: string; Kategori: string; Keterangan: string }>;
  landingGaleri?: any[];
  landingKarakter?: any[];
  landingReguPembina?: any[];
}

export interface GasApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
  counts?: Record<string, number>;
  timestamp?: string;
  [key: string]: unknown;
}

// Normalizer helpers for data from Google Sheets (which might have uppercase/lowercase headers or date objects)
function normalizeKey(key: string): string {
  return key.trim().toLowerCase().replace(/[^a-zA-Z0-9]/g, '');
}

function formatDateValue(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') {
    // If it's an ISO string from JSON date
    if (val.includes('T') && val.includes('-')) {
      try {
        const d = new Date(val);
        if (!isNaN(d.getTime())) {
          return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
        }
      } catch {
        // ignore
      }
    }
    return val.trim();
  }
  if (val instanceof Date || (typeof val === 'object' && val !== null && 'toISOString' in (val as Record<string, unknown>))) {
    const d = new Date(val as Date);
    if (!isNaN(d.getTime())) {
      return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }
  }
  return String(val).trim();
}

function parseNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number') return isNaN(val) ? fallback : val;
  if (!val) return fallback;
  const cleaned = String(val).replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? fallback : num;
}

// Maps arbitrary sheet row objects into normalized Anggota
export function normalizeAnggota(raw: Record<string, unknown>, index: number): Anggota {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  const id = String(norm['id'] || `AGT-${String(index + 1).padStart(4, '0')}`).trim();
  const nama = String(norm['nama'] || norm['namaanggota'] || norm['namalengkap'] || 'Anggota').trim();
  const nisn = String(norm['nisn'] || '').trim();
  const nta = String(norm['nta'] || '').trim();
  const jenisKelamin = (String(norm['jeniskelamin'] || norm['jk'] || 'L').toUpperCase().startsWith('P') ? 'P' : 'L') as 'L' | 'P';
  const tempatLahir = String(norm['tempatlahir'] || 'Malang').trim();
  const tanggalLahir = formatDateValue(norm['tanggallahir'] || '01/01/2010');
  const agama = String(norm['agama'] || 'Islam').trim();
  const kelas = String(norm['kelas'] || '7A').trim();
  const alamat = String(norm['alamat'] || '').trim();
  const namaOrtu = String(norm['namaortu'] || norm['orangtua'] || '').trim();
  const noHpOrtu = String(norm['nohportu'] || norm['nohp'] || norm['telepon'] || '').trim();
  const regu = String(norm['regu'] || norm['namaregu'] || 'Garuda').trim();
  const jabatanRegu = (norm['jabatanregu'] || norm['jabatan'] || 'Anggota') as 'Pinru' | 'Wapinru' | 'Anggota';
  const status = (norm['status'] || 'Aktif') as 'Aktif' | 'Alumni' | 'Pindah/Keluar';
  const tingkatSKU = (norm['tingkatsku'] || norm['tingkat'] || 'Calon Penggalang') as Anggota['tingkatSKU'];
  const fotoUrl = String(norm['fotourl'] || norm['foto'] || '').trim();

  return {
    id,
    nama,
    nisn,
    nta,
    jenisKelamin,
    tempatLahir,
    tanggalLahir,
    agama,
    kelas,
    alamat,
    namaOrtu,
    noHpOrtu,
    regu,
    jabatanRegu,
    status,
    tingkatSKU,
    fotoUrl,
  };
}

export function normalizePembina(raw: Record<string, unknown>, index: number): Pembina {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `PEM-${String(index + 1).padStart(4, '0')}`).trim(),
    nip: String(norm['nip'] || '').trim(),
    nta: String(norm['nta'] || '').trim(),
    nama: String(norm['nama'] || norm['namalengkap'] || 'Pembina').trim(),
    gelar: String(norm['gelar'] || '').trim(),
    jenisKelamin: (String(norm['jeniskelamin'] || norm['jk'] || 'L').toUpperCase().startsWith('P') ? 'P' : 'L') as 'L' | 'P',
    jabatan: String(norm['jabatan'] || 'Pembina Penggalang').trim(),
    kualifikasiIjazah: String(norm['kualifikasiijazah'] || norm['kualifikasi'] || 'KMD').trim(),
    noHp: String(norm['nohp'] || norm['telepon'] || norm['kontak'] || '').trim(),
    email: String(norm['email'] || '').trim(),
    status: (norm['status'] || 'Aktif') as Pembina['status'],
    keterangan: String(norm['keterangan'] || '').trim(),
  };
}

export function normalizeRegu(raw: Record<string, unknown>, index: number): Regu {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  const namaRegu = String(norm['namaregu'] || norm['nama'] || `Regu ${index + 1}`).trim();
  const kategori = (String(norm['kategori'] || norm['gender'] || 'Putra').toLowerCase().includes('putri') ? 'Putri' : 'Putra') as 'Putra' | 'Putri';

  return {
    id: String(norm['id'] || `REG-${String(index + 1).padStart(3, '0')}`).trim(),
    namaRegu,
    kategori,
    pinru: String(norm['pinru'] || norm['pemimpinregu'] || '').trim(),
    wapinru: String(norm['wapinru'] || norm['wakilpemimpin'] || '').trim(),
    jumlahAnggota: parseNumber(norm['jumlahanggota'] || norm['jumlah'] || norm['anggota'], 0),
    pangkalan: String(norm['pangkalan'] || '').trim(),
    slogan: String(norm['slogan'] || norm['semboyan'] || '').trim(),
  };
}

export function normalizeProgramKerja(raw: Record<string, unknown>, index: number): ProgramKerja {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `PRG-${String(index + 1).padStart(4, '0')}`).trim(),
    namaProgram: String(norm['namaprogram'] || norm['nama'] || norm['program'] || '').trim(),
    bidang: String(norm['bidang'] || 'Kepramukaan').trim(),
    tujuan: String(norm['tujuan'] || '').trim(),
    sasaran: String(norm['sasaran'] || '').trim(),
    waktuPelaksanaan: String(norm['waktupelaksanaan'] || norm['waktu'] || norm['tanggal'] || '').trim(),
    penanggungJawab: String(norm['penanggungjawab'] || norm['pj'] || '').trim(),
    anggaran: parseNumber(norm['anggaran'] || norm['dana'] || norm['biaya'], 0),
    status: (norm['status'] || 'Belum Terlaksana') as ProgramKerja['status'],
    keterangan: String(norm['keterangan'] || '').trim(),
  };
}

export function normalizeJadwal(raw: Record<string, unknown>, index: number): JadwalLatihan {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `LAT-${String(index + 1).padStart(4, '0')}`).trim(),
    tanggal: formatDateValue(norm['tanggal'] || ''),
    hari: String(norm['hari'] || 'Jumat').trim(),
    waktuMulai: String(norm['waktumulai'] || '13:30').trim(),
    waktuSelesai: String(norm['waktuselesai'] || '15:30').trim(),
    kategori: String(norm['kategori'] || 'Rutin').trim(),
    materi: String(norm['materi'] || norm['judulmateri'] || '').trim(),
    pembina: String(norm['pembina'] || norm['instruktur'] || '').trim(),
    lokasi: String(norm['lokasi'] || norm['tempat'] || 'Pangkalan').trim(),
    status: (norm['status'] || 'Terjadwal') as JadwalLatihan['status'],
    keterangan: String(norm['keterangan'] || '').trim(),
  };
}

export function normalizeMateri(raw: Record<string, unknown>, index: number): MateriLatihan {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  const judul = String(norm['judulmateri'] || norm['judul'] || norm['materi'] || `Materi ${index + 1}`).trim();
  const desc = String(norm['deskripsiringkas'] || norm['deskripsi'] || norm['tujuan'] || '').trim();
  const konten = String(norm['kontenlengkap'] || norm['materi'] || norm['isi'] || desc).trim();

  return {
    id: String(norm['id'] || `MAT-${String(index + 1).padStart(4, '0')}`).trim(),
    judul,
    judulMateri: judul,
    kategori: String(norm['kategori'] || 'Kepramukaan Umum').trim(),
    tingkat: String(norm['tingkat'] || 'Semua Tingkat').trim(),
    deskripsiRingkas: desc,
    kontenLengkap: konten,
    tujuan: desc,
    materi: konten,
    fileUrl: String(norm['fileurl'] || norm['link'] || '').trim(),
    author: String(norm['author'] || norm['penulis'] || 'Kak Pembina').trim(),
  };
}

export function normalizePresensi(raw: Record<string, unknown>, index: number): PresensiRecord {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `PRS-${String(index + 1).padStart(4, '0')}`).trim(),
    tanggal: formatDateValue(norm['tanggal'] || ''),
    idAnggota: String(norm['idanggota'] || '').trim(),
    namaAnggota: String(norm['namaanggota'] || norm['nama'] || '').trim(),
    regu: String(norm['regu'] || '').trim(),
    status: (norm['status'] || 'Hadir') as PresensiRecord['status'],
    kegiatan: String(norm['kegiatan'] || 'Latihan Rutin Mingguan').trim(),
    keterangan: String(norm['keterangan'] || norm['catatan'] || '').trim(),
  };
}

export function normalizePencapaianSKU(raw: Record<string, unknown>, index: number): PencapaianSKU {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `PSKU-${String(index + 1).padStart(4, '0')}`).trim(),
    idAnggota: String(norm['idanggota'] || '').trim(),
    namaAnggota: String(norm['namaanggota'] || norm['nama'] || '').trim(),
    regu: String(norm['regu'] || '').trim(),
    tingkat: (norm['tingkat'] || 'Penggalang Ramu') as PencapaianSKU['tingkat'],
    idSKU: String(norm['idsku'] || '').trim(),
    nomorSKU: parseNumber(norm['nomorsku'] || norm['nomorbutir'] || norm['nomor'], 1),
    butirSKU: String(norm['butirsku'] || norm['deskripsi'] || '').trim(),
    tanggalUjian: formatDateValue(norm['tanggalujian'] || norm['tanggalpencapaian'] || norm['tanggal'] || ''),
    penguji: String(norm['penguji'] || 'Pembina').trim(),
    status: (norm['status'] || 'Tuntas') as PencapaianSKU['status'],
    catatan: String(norm['catatan'] || norm['keterangan'] || '').trim(),
  };
}

export function normalizePencapaianSKK(raw: Record<string, unknown>, index: number): PencapaianSKK {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `PSKK-${String(index + 1).padStart(4, '0')}`).trim(),
    idAnggota: String(norm['idanggota'] || '').trim(),
    namaAnggota: String(norm['namaanggota'] || norm['nama'] || '').trim(),
    regu: String(norm['regu'] || '').trim(),
    namaSKK: String(norm['namaskk'] || norm['skk'] || '').trim(),
    tingkat: (norm['tingkat'] || 'Purwa') as PencapaianSKK['tingkat'],
    bidang: String(norm['bidang'] || 'Agama & Moral').trim(),
    tanggalUjian: formatDateValue(norm['tanggalujian'] || norm['tanggal'] || ''),
    penguji: String(norm['penguji'] || 'Pembina').trim(),
    status: (norm['status'] || 'Tuntas') as PencapaianSKK['status'],
    catatan: String(norm['catatan'] || norm['keterangan'] || '').trim(),
  };
}

export function normalizeKegiatan(raw: Record<string, unknown>, index: number): Kegiatan {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `KEG-${String(index + 1).padStart(4, '0')}`).trim(),
    namaKegiatan: String(norm['namakegiatan'] || norm['nama'] || '').trim(),
    jenis: String(norm['jenis'] || 'Perkemahan').trim(),
    tanggalMulai: formatDateValue(norm['tanggalmulai'] || norm['tanggal'] || ''),
    tanggalSelesai: formatDateValue(norm['tanggalselesai'] || norm['tanggalmulai'] || ''),
    tempat: String(norm['tempat'] || norm['lokasi'] || '').trim(),
    tingkat: String(norm['tingkat'] || 'Pangkalan').trim(),
    penanggungJawab: String(norm['penanggungjawab'] || norm['pj'] || '').trim(),
    jumlahPeserta: parseNumber(norm['jumlahpeserta'] || norm['peserta'], 0),
    anggaran: parseNumber(norm['anggaran'] || norm['biaya'], 0),
    status: String(norm['status'] || 'Rencana').trim(),
    keterangan: String(norm['keterangan'] || norm['deskripsi'] || '').trim(),
  };
}

export function normalizeInventaris(raw: Record<string, unknown>, index: number): Inventaris {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `INV-${String(index + 1).padStart(4, '0')}`).trim(),
    kodeBarang: String(norm['kodebarang'] || norm['kode'] || '').trim(),
    namaBarang: String(norm['namabarang'] || norm['nama'] || '').trim(),
    kategori: String(norm['kategori'] || 'Lainnya').trim(),
    jumlah: parseNumber(norm['jumlah'] || norm['qty'], 1),
    satuan: String(norm['satuan'] || 'buah').trim(),
    kondisi: String(norm['kondisi'] || 'Baik').trim(),
    lokasiPenyimpanan: String(norm['lokasipenyimpanan'] || norm['lokasi'] || 'Sanggar Pramuka').trim(),
    sumberPengadaan: String(norm['sumberpengadaan'] || norm['sumber'] || 'BOS / Gudep').trim(),
    tanggalPengadaan: formatDateValue(norm['tanggalpengadaan'] || norm['tanggal'] || ''),
    keterangan: String(norm['keterangan'] || '').trim(),
  };
}

export function normalizeKeuangan(raw: Record<string, unknown>, index: number): KeuanganRecord {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  const jenis = (String(norm['jenis'] || '').toLowerCase().includes('keluar') ? 'Pengeluaran' : 'Pemasukan') as 'Pemasukan' | 'Pengeluaran';

  return {
    id: String(norm['id'] || `TRX-${String(index + 1).padStart(4, '0')}`).trim(),
    tanggal: formatDateValue(norm['tanggal'] || ''),
    jenis,
    kategori: String(norm['kategori'] || 'Operasional').trim(),
    nominal: parseNumber(norm['nominal'] || norm['jumlah'] || norm['total'], 0),
    keterangan: String(norm['keterangan'] || norm['uraian'] || '').trim(),
    penanggungJawab: String(norm['penanggungjawab'] || norm['pj'] || '').trim(),
    nomorKwitansi: String(norm['nomorkwitansi'] || norm['kwitansi'] || norm['nobukti'] || '').trim(),
  };
}

export function normalizePrestasi(raw: Record<string, unknown>, index: number): Prestasi {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `PST-${String(index + 1).padStart(4, '0')}`).trim(),
    namaKejuaraan: String(norm['namakejuaraan'] || norm['kejuaraan'] || norm['nama'] || '').trim(),
    cabangLomba: String(norm['cabanglomba'] || norm['lomba'] || '').trim(),
    peringkat: String(norm['peringkat'] || norm['prestasi'] || norm['juara'] || 'Juara 1').trim(),
    tingkat: String(norm['tingkat'] || 'Kecamatan').trim(),
    tahun: String(norm['tahun'] || '2024').trim(),
    tanggal: formatDateValue(norm['tanggal'] || ''),
    penyelenggara: String(norm['penyelenggara'] || 'Kwarran Turen').trim(),
    delegasiPeserta: String(norm['delegasipeserta'] || norm['delegasi'] || norm['peserta'] || '').trim(),
    pembinaPendamping: String(norm['pembinapendamping'] || norm['pembina'] || '').trim(),
    keterangan: String(norm['keterangan'] || '').trim(),
  };
}

export function normalizeDokumentasi(raw: Record<string, unknown>, index: number): Dokumentasi {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `DOK-${String(index + 1).padStart(4, '0')}`).trim(),
    judul: String(norm['judul'] || norm['namakegiatan'] || 'Dokumentasi').trim(),
    tanggal: formatDateValue(norm['tanggal'] || ''),
    kegiatan: String(norm['kegiatan'] || norm['namakegiatan'] || '').trim(),
    kategori: String(norm['kategori'] || 'Foto Kegiatan').trim(),
    driveUrl: String(norm['driveurl'] || norm['link'] || norm['url'] || '').trim(),
    keterangan: String(norm['keterangan'] || '').trim(),
  };
}

export function normalizeSurat(raw: Record<string, unknown>, index: number): SuratRecord {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  return {
    id: String(norm['id'] || `SRT-${String(index + 1).padStart(4, '0')}`).trim(),
    jenisSurat: String(norm['jenissurat'] || norm['jenis'] || 'Surat Keluar').trim(),
    nomorSurat: String(norm['nomorsurat'] || norm['nomor'] || '').trim(),
    tanggalSurat: formatDateValue(norm['tanggalsurat'] || norm['tanggal'] || ''),
    pengirimTujuan: String(norm['pengirimtujuan'] || norm['tujuan'] || norm['pengirim'] || '').trim(),
    perihal: String(norm['perihal'] || norm['isi'] || '').trim(),
    penanggungJawab: String(norm['penanggungjawab'] || norm['pj'] || '').trim(),
    fileUrl: String(norm['fileurl'] || norm['link'] || '').trim(),
    keterangan: String(norm['keterangan'] || '').trim(),
  };
}

export function normalizeUser(raw: Record<string, unknown>, index: number): User {
  const norm: Record<string, unknown> = {};
  for (const k in raw) {
    norm[normalizeKey(k)] = raw[k];
  }

  const roleStr = String(norm['role'] || 'PEMBINA').toUpperCase();
  const role = (roleStr.includes('ADMIN') ? 'ADMIN' : roleStr.includes('PETUGAS') ? 'PETUGAS' : 'PEMBINA') as User['role'];
  const pw = String(norm['password'] || norm['passwordhash'] || '123456').trim();

  return {
    id: String(norm['id'] || `USR-${String(index + 1).padStart(3, '0')}`).trim(),
    username: String(norm['username'] || norm['user'] || `user${index + 1}`).trim(),
    nama: String(norm['nama'] || norm['namalengkap'] || 'Pengguna').trim(),
    role,
    status: (norm['status'] || 'Aktif') as User['status'],
    password: pw,
    passwordHash: pw,
    terakhirLogin: formatDateValue(norm['terakhirlogin'] || norm['lastlogin'] || 'Belum pernah'),
  };
}

export function normalizeConfig(raw: unknown, existingConfig?: Partial<AppConfig>): Partial<AppConfig> {
  if (!raw) return {};

  const kvMap: Record<string, string> = {};

  const cleanPrefix = (str: string): string => {
    return str
      .replace(/^[0-9]+[\.\-\)\s_:]+/, '') // Strip leading numbers "1.", "01 -", "1:", etc.
      .replace(/^[a-zA-Z][\.\-\)\s_:]+/, '') // Strip leading letters "A.", "a)", etc.
      .replace(/[:=]+$/, '') // Strip trailing colons or equals
      .trim();
  };

  const registerKv = (rawKey: string, rawVal: unknown) => {
    if (rawVal === undefined || rawVal === null) return;
    let v = String(rawVal).trim();
    if (!v || v === ':' || v === '=' || v === '-') return;

    // Clean any leading colon in value
    v = v.replace(/^[:=\s]+/, '').trim();
    if (!v) return;

    const normK = normalizeKey(rawKey);
    const cleanedK = normalizeKey(cleanPrefix(rawKey));

    const ignoredKeys = ['no', 'nomor', 'num', 'key', 'kunci', 'parameter', 'kunciparameter', 'namaparameter', 'variabel', 'setting', 'atribut', 'kolom', 'uraian', 'item'];

    if (normK && !ignoredKeys.includes(normK)) {
      kvMap[normK] = v;
    }
    if (cleanedK && !ignoredKeys.includes(cleanedK)) {
      kvMap[cleanedK] = v;
    }

    // Special auto-mapping for known keywords in key
    if (normK.includes('mabigus') || normK.includes('kamabigus') || normK.includes('kepalasekolah') || normK.includes('kepsek') || normK.includes('majelispembimbing')) {
      kvMap['kamabigus'] = v;
      kvMap['namamabigus'] = v;
      kvMap['ketuamabigus'] = v;
    }
    if (normK.includes('kagudep') || normK.includes('ketuagudep') || normK.includes('ketuagugusdepan')) {
      if (normK.includes('pi') || normK.includes('putri')) {
        kvMap['kagudeppi'] = v;
        kvMap['ketuagudeppi'] = v;
      } else {
        kvMap['kagudeppa'] = v;
        kvMap['ketuagudeppa'] = v;
        kvMap['namaketuagudep'] = v;
      }
    }
    if (normK.includes('pembinaputra') || normK.includes('pembinapa') || normK.includes('pembinasatuanputra')) {
      kvMap['namapembinaputra'] = v;
      kvMap['pembinaputra'] = v;
    }
    if (normK.includes('pembinaputri') || normK.includes('pembinapi') || normK.includes('pembinasatuanputri')) {
      kvMap['namapembinaputri'] = v;
      kvMap['pembinaputri'] = v;
    }
    if (normK.includes('pangkalan') && !normK.includes('nomor') && !normK.includes('no') && !normK.includes('alamat')) {
      kvMap['namapangkalan'] = v;
    }
    if ((normK.includes('sekolah') || normK.includes('instansi') || normK.includes('lembaga')) && !normK.includes('alamat') && !normK.includes('kepala') && !normK.includes('logo')) {
      kvMap['namasekolah'] = v;
    }
    if (normK.includes('gudep') && (normK.includes('putra') || normK.includes('pa') || normK.includes('091')) && (normK.includes('no') || normK.includes('nomor') || /^[0-9]/.test(v))) {
      kvMap['nomorgudeppa'] = v;
      kvMap['nomorgudepputra'] = v;
    }
    if (normK.includes('gudep') && (normK.includes('putri') || normK.includes('pi') || normK.includes('092')) && (normK.includes('no') || normK.includes('nomor') || /^[0-9]/.test(v))) {
      kvMap['nomorgudeppi'] = v;
      kvMap['nomorgudepputri'] = v;
    }
    if (normK.includes('kwarran') || normK.includes('ranting') || normK.includes('kecamatan')) {
      kvMap['kwarran'] = v;
    }
    if (normK.includes('kwarcab') || normK.includes('cabang') || normK.includes('kabupaten') || normK.includes('kota')) {
      kvMap['kwarcab'] = v;
    }
    if (normK.includes('kwarda') || normK.includes('daerah') || normK.includes('provinsi')) {
      kvMap['kwarda'] = v;
    }
    if (normK.includes('alamat') || normK.includes('jalan') || normK.includes('lokasi')) {
      kvMap['alamat'] = v;
    }
    if (normK.includes('tahunpelajaran') || normK.includes('tahunajaran') || normK.includes('tapel') || normK === 'tp') {
      kvMap['tahunpelajaran'] = v;
    }
    if (normK.includes('tahunkegiatan') || normK.includes('tahunanggaran') || normK === 'tahun' || normK === 'thn') {
      kvMap['tahunkegiatan'] = v;
    }
  };

  // Helper to extract key-value from a single row array (handles any column layout)
  const parseRowArray = (row: unknown[]) => {
    if (!Array.isArray(row) || row.length === 0) return;
    
    // Clean cells
    const nonBlankCells = row
      .map(c => (c !== undefined && c !== null ? String(c).trim() : ''))
      .filter(c => c !== '');

    if (nonBlankCells.length === 0) return;

    // Filter out colon ':' or '=' standalone cells
    const meaningfulCells = nonBlankCells.filter(c => c !== ':' && c !== '=' && c !== '-');
    if (meaningfulCells.length === 0) return;

    if (meaningfulCells.length === 1) {
      // Could be "Ketua Mabigus: Ainul Yaqin" or "1. Ketua Mabigus = Ainul Yaqin"
      const cell = meaningfulCells[0];
      if (cell.includes(':') || cell.includes('=')) {
        const parts = cell.split(/[:=]/);
        if (parts.length >= 2) {
          registerKv(parts[0], parts.slice(1).join(':'));
          return;
        }
      }
      return;
    }

    // If first cell is a list number (e.g. "1", "01", "1.", "A."):
    let keyIdx = 0;
    if (/^[0-9]+[\.\)]?$/.test(meaningfulCells[0]) || /^[a-zA-Z][\.\)]$/.test(meaningfulCells[0])) {
      keyIdx = 1;
    }

    if (keyIdx < meaningfulCells.length) {
      const rawKey = meaningfulCells[keyIdx];
      // Value is the next meaningful cell
      const valIdx = keyIdx + 1;
      if (valIdx < meaningfulCells.length) {
        const rawVal = meaningfulCells[valIdx];
        registerKv(rawKey, rawVal);
      }
    }

    // Also handle 4+ column pairs: [Key1, Val1, Key2, Val2]
    if (meaningfulCells.length >= 4 && keyIdx === 0) {
      registerKv(meaningfulCells[0], meaningfulCells[1]);
      registerKv(meaningfulCells[2], meaningfulCells[3]);
    }
  };

  // Flatten any response shape (2D array, array of row objects, nested object)
  const extractKv = (item: unknown) => {
    if (!item) return;

    // Case 1: Array
    if (Array.isArray(item)) {
      if (item.length === 0) return;

      // Check if 2D array:
      if (Array.isArray(item[0])) {
        // Inspect row 0
        const row0 = item[0] as unknown[];
        const row0Cells = row0.map(c => String(c ?? '').trim());
        const firstCellNorm = normalizeKey(row0Cells[0] || '');
        const isHeaderKey = ['no', 'nomor', 'key', 'kunci', 'parameter', 'namaparameter', 'variabel', 'setting', 'atribut', 'uraian', 'item', 'jabatan'].includes(firstCellNorm);

        // Check if row 0 has multiple recognized Pramuka config keys horizontally (e.g. namaPangkalan, namaSekolah, kaMabigus)
        const recognizedKeywords = ['namapangkalan', 'namasekolah', 'kamabigus', 'namamabigus', 'ketuamabigus', 'nomorgudep', 'kwarran', 'kwarcab', 'kwarda', 'alamat', 'tahunpelajaran'];
        const matchedKeywordsInRow0 = row0Cells.filter(c => {
          const norm = normalizeKey(c);
          return recognizedKeywords.some(k => norm.includes(k) || k.includes(norm));
        });

        if (matchedKeywordsInRow0.length >= 2 && item.length > 1) {
          // Pure Horizontal Layout: Row 0 = Field Names, Row 1 = Values
          const headers = row0Cells;
          const dataRow = (item[1] as unknown[]) || [];
          for (let col = 0; col < headers.length; col++) {
            const h = headers[col];
            const val = dataRow[col];
            if (h) registerKv(h, val);
          }
        } else {
          // Vertical Layout (each row has Key and Value, regardless of headers)
          const startIdx = isHeaderKey ? 1 : 0;
          for (let i = startIdx; i < item.length; i++) {
            parseRowArray(item[i] as unknown[]);
          }
        }
        return;
      }

      // Array of Objects: [ { ... }, { ... } ]
      for (const el of item) {
        if (typeof el === 'object' && el !== null) {
          const rec = el as Record<string, unknown>;
          const entries = Object.entries(rec);

          // Check if this object represents a single Key-Value row from a spreadsheet table
          // e.g. { No: 1, Parameter: "Ketua Mabigus", Nilai: "Ainul Yaqin" }
          // e.g. { 'Nama Parameter': 'Kamabigus', 'Isi': 'Ainul Yaqin' }
          // e.g. { 'Jabatan': 'Ketua Mabigus', 'Nama': 'Ainul Yaqin' }
          let detectedKey = '';
          let detectedVal = '';

          // Look through all values in the object to see if any value is a known parameter name
          for (const [propName, propVal] of entries) {
            if (propVal === undefined || propVal === null) continue;
            const strVal = String(propVal).trim();
            if (!strVal || strVal === ':' || strVal === '=') continue;

            const normPropName = normalizeKey(propName);
            const normVal = normalizeKey(strVal);

            // Explicit Key / Parameter column
            if (['key', 'kunci', 'parameter', 'namaparameter', 'kunciparameter', 'item', 'variabel', 'atribut', 'setting', 'uraian', 'jabatan', 'komponen', 'bidang', 'identitas'].includes(normPropName)) {
              detectedKey = strVal;
            } 
            // Explicit Value / Nilai column (takes top priority)
            else if (['value', 'nilai', 'isi', 'val', 'data'].includes(normPropName)) {
              detectedVal = strVal;
            } else if (['nama', 'pejabat', 'hasil', 'teks'].includes(normPropName) && !detectedVal) {
              detectedVal = strVal;
            }

            // Or is the cell VALUE itself a recognized parameter name (e.g. "Ketua Mabigus", "Nama Sekolah")?
            const isParamValue = [
              'mabigus', 'kamabigus', 'pangkalan', 'sekolah', 'gudep', 'kwarran', 'kwarcab', 'kwarda',
              'pembina', 'alamat', 'tahunpelajaran', 'tahunajaran', 'jenjang', 'telepon', 'email', 'website'
            ].some(keyword => normVal.includes(keyword));

            if (isParamValue && !detectedKey) {
              detectedKey = strVal;
            }
          }

          if (detectedKey) {
            // Find the corresponding value from the remaining fields in the object
            if (!detectedVal) {
              for (const [propName, propVal] of entries) {
                if (propVal === undefined || propVal === null) continue;
                const strVal = String(propVal).trim();
                const normPropName = normalizeKey(propName);
                if (
                  strVal &&
                  strVal !== detectedKey &&
                  strVal !== ':' &&
                  strVal !== '=' &&
                  !/^[0-9]+$/.test(strVal) && // Skip row numbers
                  !['no', 'nomor', 'keterangan', 'deskripsi', 'kategori'].includes(normPropName) &&
                  strVal !== 'Konfigurasi Sistem' &&
                  strVal !== 'Identitas'
                ) {
                  detectedVal = strVal;
                  break;
                }
              }
            }
            if (detectedVal) {
              registerKv(detectedKey, detectedVal);
              continue;
            }
          }

          // Otherwise, treat object properties directly as Key-Value pairs
          for (const [k, v] of entries) {
            if (v === undefined || v === null || v === '') continue;
            const normK = normalizeKey(k);

            if (['config', 'data', 'items', 'rows', 'payload', 'values'].includes(normK) && (Array.isArray(v) || typeof v === 'object')) {
              extractKv(v);
            } else if (typeof v === 'object' && !Array.isArray(v)) {
              extractKv(v);
            } else {
              registerKv(k, v);
            }
          }
        }
      }
      return;
    }

    // Case 2: Object
    if (typeof item === 'object' && item !== null) {
      const rec = item as Record<string, unknown>;
      const entries = Object.entries(rec);

      // Check if this object represents a single Key-Value row: e.g. { Key: "namaPangkalan", Value: "..." }
      let detectedKey = '';
      let detectedVal = '';
      for (const [propName, propVal] of entries) {
        if (propVal === undefined || propVal === null) continue;
        const strVal = String(propVal).trim();
        if (!strVal || strVal === ':' || strVal === '=') continue;
        const normPropName = normalizeKey(propName);
        if (['key', 'kunci', 'parameter', 'namaparameter', 'kunciparameter', 'item', 'variabel', 'atribut', 'setting', 'uraian', 'jabatan'].includes(normPropName)) {
          detectedKey = strVal;
        } else if (['value', 'nilai', 'isi', 'data', 'val'].includes(normPropName)) {
          if (!detectedVal) detectedVal = strVal;
        }
      }
      if (detectedKey && detectedVal) {
        registerKv(detectedKey, detectedVal);
      }

      for (const [k, v] of entries) {
        if (v === undefined || v === null || v === '') continue;
        const normK = normalizeKey(k);

        if (['config', 'data', 'items', 'rows', 'payload', 'values'].includes(normK) && (Array.isArray(v) || typeof v === 'object')) {
          extractKv(v);
        } else if (typeof v === 'object' && !Array.isArray(v)) {
          extractKv(v);
        } else {
          registerKv(k, v);
        }
      }
    }
  };

  extractKv(raw);

  // Multi-tier value extractor
  const getVal = (aliases: string[], fallback?: string): string | undefined => {
    // Tier 1: Direct normalized key match
    for (const alias of aliases) {
      const norm = normalizeKey(alias);
      if (kvMap[norm] !== undefined && kvMap[norm] !== '') {
        return kvMap[norm];
      }
    }

    // Tier 2: Substring contains match in kvMap keys
    for (const alias of aliases) {
      const normAlias = normalizeKey(alias);
      if (normAlias.length < 3) continue;

      for (const k in kvMap) {
        if (!kvMap[k]) continue;
        if (k === normAlias || k.includes(normAlias) || normAlias.includes(k)) {
          return kvMap[k];
        }
      }
    }

    return fallback;
  };

  // 1. Nama Pangkalan
  const namaPangkalan = getVal(
    ['namaPangkalan', 'pangkalan', 'namapangkalan', 'nama_pangkalan', 'namapangkalangudep', 'namalembaga', 'gugusdepan', 'namagudep', 'pangkalansekolah', 'pangkalangudep'],
    existingConfig?.namaPangkalan
  );

  // 2. Nama Sekolah Induk
  const namaSekolah = getVal(
    ['namaSekolah', 'namasekolah', 'sekolah', 'nama_sekolah', 'namalengkaplembaga', 'namasekolahinduk', 'namainstansi', 'instansi', 'lembaga', 'namasekolahpangkalan', 'namasekolahresmi', 'sekolahinduk', 'namalembagapendidikan', 'satuanpendidikan'],
    existingConfig?.namaSekolah
  );

  // 3. Nomor Gudep Putra
  const nomorGudepPa = getVal(
    ['nomorGudepPutra', 'nomorGudepPa', 'nomorgudepputra', 'nomorgudeppa', 'gudepPutra', 'gudepPa', 'gudep_putra', 'gudeppa', 'nogudeppa', 'nogudepputra', 'nomorgudep', 'nogudep_pa', 'nogudep_putra', 'nomorputra', 'nogudep'],
    existingConfig?.nomorGudepPa || existingConfig?.nomorGudepPutra
  );

  // 4. Nomor Gudep Putri
  const nomorGudepPi = getVal(
    ['nomorGudepPutri', 'nomorGudepPi', 'nomorgudepputri', 'nomorgudeppi', 'gudepPutri', 'gudepPi', 'gudep_putri', 'gudeppi', 'nogudeppi', 'nogudepputri', 'nogudep_pi', 'nogudep_putri', 'nomorputri'],
    existingConfig?.nomorGudepPi || existingConfig?.nomorGudepPutri
  );

  // 5. Jenjang Pendidikan
  const jenjang = getVal(
    ['jenjang', 'jenjangPendidikan', 'tingkat', 'tingkatpendidikan', 'jenjang_pendidikan', 'satuanpendidikan', 'jenjangsekolah', 'golongan', 'tingkatsekolah'],
    existingConfig?.jenjang || 'SMP / MTs'
  );

  // 6. Kwartir Ranting (Kwarran)
  const kwarran = getVal(
    ['kwarran', 'kwartirRanting', 'kwartir_ranting', 'ranting', 'kecamatan', 'kwaran', 'kwartirranting'],
    existingConfig?.kwarran
  );

  // 7. Kwartir Cabang (Kwarcab)
  const kwarcab = getVal(
    ['kwarcab', 'kwartirCabang', 'kwartir_cabang', 'cabang', 'kabupaten', 'kota', 'kwartircabang', 'kabupatenkota'],
    existingConfig?.kwarcab
  );

  // 8. Kwartir Daerah (Kwarda)
  const kwarda = getVal(
    ['kwarda', 'kwartirDaerah', 'kwartir_daerah', 'daerah', 'provinsi', 'kwartirdaerah'],
    existingConfig?.kwarda || 'Jawa Timur'
  );

  // 9. Alamat Lengkap
  const alamat = getVal(
    ['alamat', 'alamatPangkalan', 'alamatSekolah', 'lokasi', 'alamatlengkap', 'jalan', 'alamat_lengkap', 'alamatgudep', 'domisili'],
    existingConfig?.alamat
  );

  // 10. Email, Telepon, Website
  const email = getVal(
    ['email', 'emailResmi', 'emailPangkalan', 'emailSekolah', 'surel'],
    existingConfig?.email
  );

  const telepon = getVal(
    ['telepon', 'telp', 'nohp', 'whatsapp', 'notelp', 'nomortelepon', 'kontak', 'wa', 'handphone'],
    existingConfig?.telepon
  );

  const website = getVal(
    ['website', 'web', 'situs', 'linkwebsite', 'portal'],
    existingConfig?.website
  );

  // 11. Nama Mabigus (Kamabigus) - Supports Ketua Mabigus, Ainul Yaqin, etc.
  const kaMabigus = getVal(
    ['namaMabigus', 'kaMabigus', 'kamabigus', 'ketuaMabigus', 'mabigus', 'kepalaSekolah', 'kepsek', 'kamabigusnama', 'namaKamabigus', 'ketua_mabigus', 'namamabigus', 'namakepalasekolah', 'ka_mabigus', 'majelispembimbing', 'ketuamajelispembimbing', 'ketuamajelispembimbinggugusdepan', 'pembimbinggudep', 'kamabiguspangkalan'],
    existingConfig?.kaMabigus || existingConfig?.namaMabigus
  );

  // 12. Nama Ketua Gudep (Ka Gudep Putra & Putri)
  const kaGudepPa = getVal(
    ['namaKetuaGudep', 'kaGudepPa', 'kagudep', 'kaGudep', 'ketuaGudep', 'ketuaGudepPa', 'namaKetuaGudepPa', 'namakagudep', 'namakagudeppa', 'kagudepputra', 'namaketuagudep', 'ketua_gudep', 'ketuagudeppa', 'ketuagudepputra', 'ka_gudep', 'ketuagugusdepan'],
    existingConfig?.kaGudepPa || existingConfig?.namaKetuaGudep
  );

  const kaGudepPi = getVal(
    ['kaGudepPi', 'kagudeppi', 'ketuaGudepPi', 'ketuaGudepPutri', 'namakagudeppi', 'namakagudepputri', 'ketua_gudep_pi', 'ketuagudeppi', 'ketuagudepputri', 'namaketuagudeppi'],
    existingConfig?.kaGudepPi
  );

  // 13. Nama Pembina Putra
  const namaPembinaPutra = getVal(
    ['namaPembinaPutra', 'pembinaPutra', 'namapembinaputra', 'pembinapa', 'pembinasatuanputra', 'namapembinasatuanputra', 'pembina_pa', 'pembinaputra_nama', 'namapembina_pa', 'pembina_putra', 'pembinasatpa'],
    existingConfig?.namaPembinaPutra || kaGudepPa
  );

  // 14. Nama Pembina Putri
  const namaPembinaPutri = getVal(
    ['namaPembinaPutri', 'pembinaPutri', 'namapembinaputri', 'pembinapi', 'pembinasatuanputri', 'namapembinasatuanputri', 'pembina_pi', 'pembinaputri_nama', 'namapembina_pi', 'pembina_putri', 'pembinasatpi'],
    existingConfig?.namaPembinaPutri || kaGudepPi
  );

  // 15. Tahun Pelajaran & Tahun Kegiatan
  const tahunPelajaran = getVal(
    ['tahunPelajaran', 'tp', 'tahunAjaran', 'ta', 'tapel', 'periode', 'tahun_pelajaran', 'tahun_ajaran', 'tahunpelajaran', 'tahunakademik'],
    existingConfig?.tahunPelajaran || '2026/2027'
  );

  const tahunKegiatan = getVal(
    ['tahunKegiatan', 'tahun', 'thn', 'tahunkegiatan', 'tahunkegiatanberjalan', 'tahunanggaran'],
    existingConfig?.tahunKegiatan || '2026'
  );

  const logoSekolah = getVal(
    ['logoSekolah', 'logosekolah', 'logolembaga'],
    existingConfig?.logoSekolah
  );

  const logoPramuka = getVal(
    ['logoPramuka', 'logopramuka', 'logocikal'],
    existingConfig?.logoPramuka
  );

  const gasWebAppUrl = getVal(
    ['gasWebAppUrl', 'googleSheetWebAppUrl', 'webappurl', 'gasurl', 'scripturl', 'url'],
    existingConfig?.gasWebAppUrl
  );

  const googleSpreadsheetId = getVal(
    ['googleSpreadsheetId', 'spreadsheetId', 'sheetid'],
    existingConfig?.googleSpreadsheetId
  );

  const result: Partial<AppConfig> = {};
  if (namaPangkalan !== undefined) result.namaPangkalan = namaPangkalan;
  if (namaSekolah !== undefined) {
    result.namaSekolah = namaSekolah;
    if (!result.namaPangkalan) result.namaPangkalan = namaSekolah;
  } else if (result.namaPangkalan) {
    result.namaSekolah = result.namaPangkalan;
  }

  if (nomorGudepPa !== undefined) {
    result.nomorGudepPa = nomorGudepPa;
    result.nomorGudepPutra = nomorGudepPa;
  }
  if (nomorGudepPi !== undefined) {
    result.nomorGudepPi = nomorGudepPi;
    result.nomorGudepPutri = nomorGudepPi;
  }
  if (jenjang !== undefined) result.jenjang = jenjang;
  if (kwarran !== undefined) result.kwarran = kwarran;
  if (kwarcab !== undefined) result.kwarcab = kwarcab;
  if (kwarda !== undefined) result.kwarda = kwarda;
  if (alamat !== undefined) result.alamat = alamat;
  if (email !== undefined) result.email = email;
  if (telepon !== undefined) result.telepon = telepon;
  if (website !== undefined) result.website = website;
  if (kaMabigus !== undefined) {
    result.kaMabigus = kaMabigus;
    result.namaMabigus = kaMabigus;
  }
  if (kaGudepPa !== undefined) {
    result.kaGudepPa = kaGudepPa;
    result.namaKetuaGudep = kaGudepPa;
  }
  if (kaGudepPi !== undefined) result.kaGudepPi = kaGudepPi;
  if (namaPembinaPutra !== undefined) result.namaPembinaPutra = namaPembinaPutra;
  if (namaPembinaPutri !== undefined) result.namaPembinaPutri = namaPembinaPutri;
  if (tahunPelajaran !== undefined) result.tahunPelajaran = tahunPelajaran;
  if (tahunKegiatan !== undefined) result.tahunKegiatan = tahunKegiatan;
  if (logoSekolah !== undefined) result.logoSekolah = logoSekolah;
  if (logoPramuka !== undefined) result.logoPramuka = logoPramuka;
  if (gasWebAppUrl !== undefined && gasWebAppUrl.startsWith('http')) {
    result.gasWebAppUrl = gasWebAppUrl;
    result.googleSheetWebAppUrl = gasWebAppUrl;
  }
  if (googleSpreadsheetId !== undefined) result.googleSpreadsheetId = googleSpreadsheetId;

  return result;
}

/**
 * Konversi struktur objek LandingPageContent menjadi data baris untuk 4 Sheet di Google Spreadsheet:
 * 1. LANDING_IDENTITAS
 * 2. LANDING_GALERI
 * 3. LANDING_KARAKTER
 * 4. LANDING_REGU_PEMBINA
 */
export function convertLandingContentToSheetsPayload(content: LandingPageContent) {
  const identitas = content.identitas || ({} as any);
  const hero = identitas.hero || {};

  const identitasRows = [
    { Parameter: 'NAMA_PANGKALAN', Nilai: identitas.namaPangkalan || '', Kategori: 'Identitas', Keterangan: 'Nama pangkalan resmi Gugus Depan' },
    { Parameter: 'NAMA_SEKOLAH', Nilai: identitas.namaSekolah || '', Kategori: 'Identitas', Keterangan: 'Nama lembaga sekolah induk' },
    { Parameter: 'NOMOR_GUDEP_PA', Nilai: identitas.nomorGudepPutra || '', Kategori: 'Gugus Depan', Keterangan: 'Nomor Gudep Satuan Putra' },
    { Parameter: 'NOMOR_GUDEP_PI', Nilai: identitas.nomorGudepPutri || '', Kategori: 'Gugus Depan', Keterangan: 'Nomor Gudep Satuan Putri' },
    { Parameter: 'KWARRAN', Nilai: identitas.kwarran || '', Kategori: 'Kwartir', Keterangan: 'Kwartir Ranting' },
    { Parameter: 'KWARCAB', Nilai: identitas.kwarcab || '', Kategori: 'Kwartir', Keterangan: 'Kwartir Cabang' },
    { Parameter: 'KWARDA', Nilai: identitas.kwarda || '', Kategori: 'Kwartir', Keterangan: 'Kwartir Daerah' },
    { Parameter: 'ALAMAT', Nilai: identitas.alamat || '', Kategori: 'Kontak', Keterangan: 'Alamat lengkap pangkalan' },
    { Parameter: 'TELEPON', Nilai: identitas.telepon || '', Kategori: 'Kontak', Keterangan: 'Nomor telepon pangkalan' },
    { Parameter: 'EMAIL', Nilai: identitas.email || '', Kategori: 'Kontak', Keterangan: 'Email resmi pangkalan' },
    { Parameter: 'WEBSITE', Nilai: identitas.website || '', Kategori: 'Kontak', Keterangan: 'Website resmi pangkalan / sekolah' },
    { Parameter: 'LOGO_PANGKALAN_URL', Nilai: identitas.logoPangkalanUrl || '', Kategori: 'Media', Keterangan: 'URL logo pangkalan / gugus depan' },
    { Parameter: 'HERO_TAGLINE', Nilai: hero.tagline || '', Kategori: 'Hero Banner', Keterangan: 'Sub-judul di atas judul hero' },
    { Parameter: 'HERO_TITLE', Nilai: hero.title || '', Kategori: 'Hero Banner', Keterangan: 'Judul utama hero section landing page' },
    { Parameter: 'HERO_DESCRIPTION', Nilai: hero.description || '', Kategori: 'Hero Banner', Keterangan: 'Deskripsi singkat di banner utama' },
    { Parameter: 'HERO_IMAGE_URL', Nilai: hero.heroImageUrl || '', Kategori: 'Hero Banner', Keterangan: 'URL foto utama background hero banner' },
    { Parameter: 'BADGE_AKBAR_TITLE', Nilai: hero.badgeAkbarTitle || '', Kategori: 'Kegiatan Akbar', Keterangan: 'Judul Kegiatan Akbar pada hero banner' },
    { Parameter: 'BADGE_AKBAR_SUB', Nilai: hero.badgeAkbarSub || '', Kategori: 'Kegiatan Akbar', Keterangan: 'Label sub-judul Kegiatan Akbar pada hero banner' },
    { Parameter: 'BADGE_SKU_TITLE', Nilai: hero.badgeSkuTitle || '', Kategori: 'Kurikulum SKU', Keterangan: 'Judul Kurikulum SKU pada hero banner' },
    { Parameter: 'BADGE_SKU_SUB', Nilai: hero.badgeSkuSub || '', Kategori: 'Kurikulum SKU', Keterangan: 'Label sub-judul Kurikulum SKU pada hero banner' },
    { Parameter: 'KWARDA_TEXT', Nilai: hero.kwardaText || '', Kategori: 'Hero Banner', Keterangan: 'Teks kwarda/kwarcab badge' },
  ];

  const galeriRows = (content.galeriKegiatan || []).map((g: LandingKegiatanItem) => ({
    ID_Galeri: g.id || '',
    Judul_Liputan: g.judul || '',
    Kategori: g.kategori || '',
    Nama_Kegiatan: g.namaKegiatan || '',
    Deskripsi: g.deskripsi || '',
    URL_Foto: g.imageUrl || '',
    Sasaran: g.sasaran || '',
    Frekuensi: g.frekuensi || '',
    Tag_Warna: g.tagWarna || 'amber',
    Sorotan_Highlights: Array.isArray(g.poinHighlights) ? g.poinHighlights.join(' | ') : (g.poinHighlights || ''),
  }));

  const karakterRows: any[] = [];
  if (Array.isArray(content.kodeKehormatan?.triSatyaPoin)) {
    content.kodeKehormatan.triSatyaPoin.forEach((p, idx) => {
      karakterRows.push({
        Kategori_Kode: 'TRISATYA',
        Nomor_Urut: idx + 1,
        Istilah_Atau_Judul: `Poin ${idx + 1}`,
        Arti_Terjemahan: p,
        Penjelasan_Deskripsi: p,
        Ikon: 'Award',
      });
    });
  }
  if (Array.isArray(content.kodeKehormatan?.dasaDarmaItems)) {
    content.kodeKehormatan.dasaDarmaItems.forEach((d, idx) => {
      karakterRows.push({
        Kategori_Kode: 'DASADARMA',
        Nomor_Urut: idx + 1,
        Istilah_Atau_Judul: `Darma ${idx + 1}`,
        Arti_Terjemahan: d,
        Penjelasan_Deskripsi: d,
        Ikon: 'Star',
      });
    });
  }
  if (Array.isArray(content.kodeKehormatan?.karakterSITItems)) {
    content.kodeKehormatan.karakterSITItems.forEach((sit, idx) => {
      karakterRows.push({
        Kategori_Kode: 'KARAKTER_SIT',
        Nomor_Urut: sit.nomor || (idx + 1),
        Istilah_Atau_Judul: sit.istilahArab || '',
        Arti_Terjemahan: sit.arti || '',
        Penjelasan_Deskripsi: sit.keterangan || '',
        Ikon: sit.id || 'Karakter',
      });
    });
  }

  const reguPembinaRows: any[] = [];
  if (Array.isArray(content.reguDanPembina?.pembinaList)) {
    content.reguDanPembina.pembinaList.forEach(p => {
      reguPembinaRows.push({
        Tipe_Data: 'PEMBINA',
        ID: p.id || '',
        Nama_Lengkap_Atau_Regu: p.nama || '',
        Gender: p.gender || 'Pa',
        Gelar_Atau_Pinru: p.gelar || '',
        Jabatan_Atau_Anggota: p.jabatan || '',
        Kontak_Atau_Slogan: p.kontak || '',
        Email_Atau_Emoji: p.email || '',
        URL_Foto_Atau_Lambang: p.fotoUrl || '',
        Pesan_Motivasi: p.pesanMotivasi || '',
      });
    });
  }
  if (Array.isArray(content.reguDanPembina?.reguPutra)) {
    content.reguDanPembina.reguPutra.forEach(r => {
      reguPembinaRows.push({
        Tipe_Data: 'REGU_PA',
        ID: r.id || '',
        Nama_Lengkap_Atau_Regu: r.nama || '',
        Gender: 'Pa',
        Gelar_Atau_Pinru: r.pinru || '',
        Jabatan_Atau_Anggota: String(r.jumlahAnggota || 8),
        Kontak_Atau_Slogan: r.semboyan || '',
        Email_Atau_Emoji: r.iconEmoji || '🦅',
        URL_Foto_Atau_Lambang: r.lambangUrl || '',
        Pesan_Motivasi: '',
      });
    });
  }
  if (Array.isArray(content.reguDanPembina?.reguPutri)) {
    content.reguDanPembina.reguPutri.forEach(r => {
      reguPembinaRows.push({
        Tipe_Data: 'REGU_PI',
        ID: r.id || '',
        Nama_Lengkap_Atau_Regu: r.nama || '',
        Gender: 'Pi',
        Gelar_Atau_Pinru: r.pinru || '',
        Jabatan_Atau_Anggota: String(r.jumlahAnggota || 8),
        Kontak_Atau_Slogan: r.semboyan || '',
        Email_Atau_Emoji: r.iconEmoji || '🌸',
        URL_Foto_Atau_Lambang: r.lambangUrl || '',
        Pesan_Motivasi: '',
      });
    });
  }

  return {
    landingIdentitas: identitasRows,
    landingGaleri: galeriRows,
    landingKarakter: karakterRows,
    landingReguPembina: reguPembinaRows,
  };
}

export function normalizeLandingIdentitas(raw: any, existingIdentitas?: any) {
  const dict: Record<string, string> = {};
  if (Array.isArray(raw)) {
    raw.forEach(r => {
      if (typeof r === 'object' && r !== null) {
        const p = normalizeKey(String(r.Parameter || r.parameter || r.Key || r.key || ''));
        const v = String(r.Nilai !== undefined ? r.Nilai : (r.nilai !== undefined ? r.nilai : (r.Value !== undefined ? r.Value : ''))).trim();
        if (p) dict[p] = v;
      }
    });
  } else if (typeof raw === 'object' && raw !== null) {
    Object.keys(raw).forEach(k => {
      dict[normalizeKey(k)] = String(raw[k] || '').trim();
    });
  }

  return {
    namaPangkalan: dict['namapangkalan'] || dict['namasekolah'] || existingIdentitas?.namaPangkalan || 'Pangkalan SMP IT Albashiroh Turen',
    namaSekolah: dict['namasekolah'] || dict['namapangkalan'] || existingIdentitas?.namaSekolah || 'SMP IT Albashiroh',
    nomorGudepPutra: dict['nomorgudeppa'] || dict['nomorgudepputra'] || existingIdentitas?.nomorGudepPutra || '14.213',
    nomorGudepPutri: dict['nomorgudeppi'] || dict['nomorgudepputri'] || existingIdentitas?.nomorGudepPutri || '14.214',
    kwarran: dict['kwarran'] || existingIdentitas?.kwarran || 'Turen',
    kwarcab: dict['kwarcab'] || existingIdentitas?.kwarcab || 'Kabupaten Malang',
    kwarda: dict['kwarda'] || existingIdentitas?.kwarda || 'Jawa Timur',
    alamat: dict['alamat'] || existingIdentitas?.alamat || 'Jl. Panglima Sudirman No. 45, Turen',
    telepon: dict['telepon'] || existingIdentitas?.telepon || '(0341) 824555',
    email: dict['email'] || existingIdentitas?.email || 'pramuka.albashiroh@gmail.com',
    website: dict['website'] || existingIdentitas?.website || 'https://smpitalbashiroh.sch.id',
    logoPangkalanUrl: dict['logopangkalanurl'] || dict['logosekolah'] || existingIdentitas?.logoPangkalanUrl || '',
    hero: {
      tagline: dict['herotagline'] || existingIdentitas?.hero?.tagline || 'GERAKAN PRAMUKA SIT • GUGUS DEPAN KAB. MALANG',
      title: dict['herotitle'] || existingIdentitas?.hero?.title || 'Pramuka Penggalang SMP IT Albashiroh Turen',
      description: dict['herodescription'] || existingIdentitas?.hero?.description || 'Membina generasi muslim tangguh, mandiri, disiplin, berakhlak mulia, dan siap memimpin masa depan bangsa.',
      heroImageUrl: dict['heroimageurl'] || existingIdentitas?.hero?.heroImageUrl || '',
      badgeAkbarTitle: dict['badgeakbartitle'] || dict['kegiatanakbartitle'] || dict['kegiatanakbar'] || dict['badgeakbar'] || existingIdentitas?.hero?.badgeAkbarTitle || 'PERKASA Mukhoyyam',
      badgeAkbarSub: dict['badgeakbarsub'] || dict['kegiatanakbarsub'] || dict['labelkegiatanakbar'] || existingIdentitas?.hero?.badgeAkbarSub || 'Kegiatan Akbar',
      badgeSkuTitle: dict['badgeskutitle'] || dict['kurikulumskutitle'] || dict['kurikulumsku'] || dict['badgesku'] || existingIdentitas?.hero?.badgeSkuTitle || 'Ramu, Rakit, Terap',
      badgeSkuSub: dict['badgeskusub'] || dict['kurikulumskusub'] || dict['labelkurikulumsku'] || existingIdentitas?.hero?.badgeSkuSub || 'SKU & SKK',
      kwardaText: dict['kwardatext'] || existingIdentitas?.hero?.kwardaText || 'Jawa Timur',
    },
  };
}

export function normalizeLandingGaleri(rows: any[]): LandingKegiatanItem[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((r, idx) => {
    const norm: Record<string, any> = {};
    for (const k in r) {
      norm[normalizeKey(k)] = r[k];
    }

    const hlRaw = norm['sorotanhighlights'] || norm['highlights'] || norm['sorotan'] || '';
    let poinHighlights: string[] = [];
    if (Array.isArray(hlRaw)) {
      poinHighlights = hlRaw;
    } else if (typeof hlRaw === 'string' && hlRaw.trim()) {
      poinHighlights = hlRaw.split(/[|\n]/).map(s => s.trim()).filter(Boolean);
    }

    return {
      id: String(norm['idgaleri'] || norm['id'] || `KEG-${idx + 1}`).trim(),
      judul: String(norm['judulliputan'] || norm['judul'] || 'KEGIATAN PRAMUKA').trim(),
      kategori: String(norm['kategori'] || 'Kegiatan Kepramukaan').trim(),
      namaKegiatan: String(norm['namakegiatan'] || norm['nama'] || 'Kegiatan').trim(),
      deskripsi: String(norm['deskripsi'] || norm['keterangan'] || '').trim(),
      imageUrl: String(norm['urlfoto'] || norm['imageurl'] || norm['foto'] || '').trim(),
      sasaran: String(norm['sasaran'] || 'Seluruh Santri').trim(),
      frekuensi: String(norm['frekuensi'] || 'Tahunan').trim(),
      tagWarna: (norm['tagwarna'] || 'amber') as any,
      poinHighlights,
    };
  });
}

export function normalizeLandingKarakter(rows: any[], existing?: any) {
  const triSatyaPoin: string[] = [];
  const dasaDarmaItems: string[] = [];
  const karakterSITItems: LandingKarakterItem[] = [];

  if (Array.isArray(rows)) {
    rows.forEach((r, idx) => {
      const norm: Record<string, any> = {};
      for (const k in r) {
        norm[normalizeKey(k)] = r[k];
      }

      const kat = String(norm['kategorikode'] || norm['kategori'] || norm['tipe'] || '').trim().toUpperCase();
      const nomor = Number(norm['nomorurut'] || norm['nomor'] || norm['no'] || idx + 1);
      const judul = String(norm['istilahatau_judul'] || norm['istilahataujudul'] || norm['judul'] || norm['istilah'] || '').trim();
      const arti = String(norm['artiterjemahan'] || norm['arti'] || norm['terjemahan'] || '').trim();
      const deskripsi = String(norm['penjelasandeskripsi'] || norm['deskripsi'] || norm['keterangan'] || '').trim();

      if (kat.includes('TRISATYA') || kat.includes('TRI_SATYA')) {
        triSatyaPoin.push(arti || deskripsi || judul);
      } else if (kat.includes('DASADARMA') || kat.includes('DASA_DARMA')) {
        dasaDarmaItems.push(arti || deskripsi || judul);
      } else if (kat.includes('KARAKTER') || kat.includes('SIT')) {
        karakterSITItems.push({
          id: `karakter-${nomor}`,
          nomor: isNaN(nomor) ? idx + 1 : nomor,
          istilahArab: judul,
          arti: arti,
          keterangan: deskripsi,
        });
      }
    });
  }

  return {
    triSatyaTitle: existing?.triSatyaTitle || 'TRI SATYA PRAMUKA',
    triSatyaIntro: existing?.triSatyaIntro || 'Demi kehormatanku aku berjanji akan bersungguh-sungguh:',
    triSatyaPoin: triSatyaPoin.length > 0 ? triSatyaPoin : (existing?.triSatyaPoin || []),
    dasaDarmaTitle: existing?.dasaDarmaTitle || 'DASA DARMA PRAMUKA',
    dasaDarmaItems: dasaDarmaItems.length > 0 ? dasaDarmaItems : (existing?.dasaDarmaItems || []),
    karakterSITTitle: existing?.karakterSITTitle || '7 Karakter Utama Pramuka SIT',
    karakterSITItems: karakterSITItems.length > 0 ? karakterSITItems : (existing?.karakterSITItems || []),
    catatanKarakter: existing?.catatanKarakter || '',
  };
}

export function normalizeLandingReguPembina(rows: any[], existing?: any) {
  const pembinaList: LandingPembinaItem[] = [];
  const reguPutra: LandingReguItem[] = [];
  const reguPutri: LandingReguItem[] = [];

  if (Array.isArray(rows)) {
    rows.forEach((r, idx) => {
      const norm: Record<string, any> = {};
      for (const k in r) {
        norm[normalizeKey(k)] = r[k];
      }

      const tipe = String(norm['tipedata'] || norm['tipe'] || '').trim().toUpperCase();
      const id = String(norm['id'] || `ID-${idx + 1}`).trim();
      const nama = String(norm['namalengkapatauregu'] || norm['nama'] || '').trim();
      const gender = (String(norm['gender'] || 'Pa').toLowerCase().includes('pi') ? 'Pi' : 'Pa') as 'Pa' | 'Pi';
      const gelarOrPinru = String(norm['gelaratau_pinru'] || norm['gelarataupinru'] || norm['gelar'] || norm['pinru'] || '').trim();
      const jabOrAnggota = String(norm['jabatanatau_anggota'] || norm['jabatanatauanggota'] || norm['jabatan'] || norm['jumlahanggota'] || '').trim();
      const kontakOrSlogan = String(norm['kontakatau_slogan'] || norm['kontakatauslogan'] || norm['kontak'] || norm['slogan'] || norm['semboyan'] || '').trim();
      const emailOrEmoji = String(norm['emailatau_emoji'] || norm['emailatauemoji'] || norm['email'] || norm['emoji'] || '').trim();
      const fotoOrLambang = String(norm['urlfotoataulambang'] || norm['urlfotoatau_lambang'] || norm['foto'] || norm['lambang'] || norm['fotourl'] || '').trim();
      const motivasi = String(norm['pesanmotivasi'] || norm['motivasi'] || '').trim();

      if (tipe === 'PEMBINA' || (!tipe && (gelarOrPinru.includes('KM') || norm['kontak']))) {
        pembinaList.push({
          id,
          nama,
          gelar: gelarOrPinru || 'KMD',
          jabatan: jabOrAnggota || 'Pembina Penggalang',
          gender,
          kontak: kontakOrSlogan,
          email: emailOrEmoji,
          fotoUrl: fotoOrLambang,
          pesanMotivasi: motivasi,
        });
      } else if (tipe === 'REGU_PI' || gender === 'Pi') {
        reguPutri.push({
          id,
          nama: nama.startsWith('Regu') ? nama : `Regu ${nama}`,
          gender: 'Pi',
          pinru: gelarOrPinru || 'Pemimpin Regu',
          jumlahAnggota: parseInt(jabOrAnggota, 10) || 8,
          semboyan: kontakOrSlogan,
          iconEmoji: emailOrEmoji || '🌸',
          lambangUrl: fotoOrLambang,
        });
      } else {
        reguPutra.push({
          id,
          nama: nama.startsWith('Regu') ? nama : `Regu ${nama}`,
          gender: 'Pa',
          pinru: gelarOrPinru || 'Pemimpin Regu',
          jumlahAnggota: parseInt(jabOrAnggota, 10) || 8,
          semboyan: kontakOrSlogan,
          iconEmoji: emailOrEmoji || '🦅',
          lambangUrl: fotoOrLambang,
        });
      }
    });
  }

  return {
    namaPasukanPutra: existing?.namaPasukanPutra || 'Pasukan Penggalang Putra',
    noGudepPutra: existing?.noGudepPutra || '14.213',
    namaPasukanPutri: existing?.namaPasukanPutri || 'Pasukan Penggalang Putri',
    noGudepPutri: existing?.noGudepPutri || '14.214',
    pembinaList: pembinaList.length > 0 ? pembinaList : (existing?.pembinaList || []),
    reguPutra: reguPutra.length > 0 ? reguPutra : (existing?.reguPutra || []),
    reguPutri: reguPutri.length > 0 ? reguPutri : (existing?.reguPutri || []),
  };
}

/**
 * Parser CSV standar RFC 4180 untuk membaca hasil ekspor data dari Google Visualization API / Spreadsheet
 */
export function parseCsvText(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let insideQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (insideQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i++; // skip next quote
      } else if (char === '"') {
        insideQuotes = false;
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        insideQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (char === '\r') {
        // ignore carriage return
      } else if (char === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some(c => c.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some(c => c.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Mengubah array baris CSV menjadi array objek dengan key sesuai baris header
 */
export function csvRowsToObjects(rows: string[][]): Record<string, string>[] {
  if (rows.length === 0) return [];
  const headers = rows[0].map(h => h.trim());
  const objects: Record<string, string>[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      const header = headers[c];
      if (header) {
        obj[header] = row[c] !== undefined ? row[c] : '';
      }
    }
    objects.push(obj);
  }
  return objects;
}

export class GasService {
  /**
   * Memvalidasi apakah URL merupakan endpoint Google Apps Script Web App yang valid dan siap digunakan
   */
  static isValidGasUrl(url?: string): boolean {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return false;
    if (
      trimmed.includes('AKfycbx...') ||
      trimmed.includes('your-script-id') ||
      trimmed.includes('example.com') ||
      trimmed === 'https://script.google.com/macros/s/' ||
      trimmed.endsWith('/macros/s/')
    ) {
      return false;
    }
    return true;
  }

  /**
   * Mengirim request ke Google Apps Script Web App
   * Menggunakan Content-Type text/plain untuk menghindari CORS Preflight OPTIONS error di GAS
   */
  static async requestGas<T = unknown>(
    webAppUrl: string,
    action: string,
    payload?: unknown,
    method: 'GET' | 'POST' = 'POST',
    timeoutMs = 35000
  ): Promise<GasApiResponse<T>> {
    const trimmedUrl = (webAppUrl || '').trim();
    if (!trimmedUrl || !trimmedUrl.startsWith('http')) {
      throw new Error('URL Web App Google Apps Script tidak valid.');
    }

    if (!this.isValidGasUrl(trimmedUrl)) {
      throw new Error('Format URL Web App tidak sesuai. Masukkan URL Web App Google Apps Script resmi.');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      let response: Response;

      if (method === 'GET' && !payload) {
        const separator = trimmedUrl.includes('?') ? '&' : '?';
        const urlWithQuery = `${trimmedUrl}${separator}action=${encodeURIComponent(action)}&_t=${Date.now()}`;

        response = await fetch(urlWithQuery, {
          method: 'GET',
          redirect: 'follow',
          signal: controller.signal,
        });
      } else {
        // GAS Web App POST with text/plain is optimal for CORS
        response = await fetch(trimmedUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8',
          },
          body: JSON.stringify({ action, payload, timestamp: Date.now() }),
          redirect: 'follow',
          signal: controller.signal,
        });
      }

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
      }

      const json = await response.json();
      return json as GasApiResponse<T>;
    } catch (err: unknown) {
      clearTimeout(timeoutId);
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Waktu permintaan habis (Request Timeout). Proses sinkronisasi membutuhkan koneksi internet yang stabil.');
      }

      const rawMsg = err instanceof Error ? err.message : String(err);
      if (rawMsg.includes('Failed to fetch') || rawMsg.includes('NetworkError') || rawMsg.includes('Load failed')) {
        throw new Error(
          'Tidak dapat terhubung ke Google Apps Script. Pastikan Web App di-deploy dengan opsi "Who has access: Anyone" (Siapa Saja) dan URL berakhiran /exec.'
        );
      }

      throw new Error(`Gagal berkomunikasi dengan Google Apps Script: ${rawMsg}`);
    }
  }

  /**
   * Menguji konektivitas ke Google Apps Script Web App
   */
  static async testConnection(webAppUrl: string): Promise<{ success: boolean; message: string; latencyMs: number }> {
    const trimmedUrl = (webAppUrl || '').trim();
    if (!this.isValidGasUrl(trimmedUrl)) {
      return {
        success: false,
        message: 'URL Google Apps Script tidak valid. Masukkan URL Web App resmi berakhiran /exec.',
        latencyMs: 0,
      };
    }

    const start = Date.now();
    try {
      // First try GET ?action=GET_ALL_DATA
      const res = await this.requestGas(trimmedUrl, 'GET_ALL_DATA', undefined, 'GET', 12000);
      const latency = Date.now() - start;

      if (res && res.success !== false) {
        return {
          success: true,
          message: `Koneksi sukses ke Google Spreadsheet! Waktu respon: ${latency} ms.`,
          latencyMs: latency,
        };
      } else {
        throw new Error(res.message || res.error || 'Respon GAS tidak valid.');
      }
    } catch (e: unknown) {
      // Fallback try POST
      try {
        const postRes = await this.requestGas(trimmedUrl, 'GET_ALL_DATA', {}, 'POST', 12000);
        const latency = Date.now() - start;
        if (postRes && postRes.success !== false) {
          return {
            success: true,
            message: `Koneksi sukses via POST! Waktu respon: ${latency} ms.`,
            latencyMs: latency,
          };
        }
      } catch {
        // continue to formatted error below
      }

      const msg = e instanceof Error ? e.message : String(e);
      return {
        success: false,
        message: msg,
        latencyMs: Date.now() - start,
      };
    }
  }

  /**
   * Menarik seluruh data database dari Google Spreadsheet (GAS Web App + Direct Gviz Sheets untuk CONFIG & 4 Sheet Landing, serta fallback Gviz operasional)
   */
  static async pullFullDatabase(
    webAppUrl: string,
    spreadsheetId = '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4'
  ): Promise<FullDatabasePayload> {
    const targetSpreadsheetId = spreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';

    const fetchViaGas = async (): Promise<FullDatabasePayload | null> => {
      if (!this.isValidGasUrl(webAppUrl)) return null;
      try {
        const res = await this.requestGas<Record<string, unknown[]>>(webAppUrl, 'GET_ALL_DATA', undefined, 'GET', 20000);
        if (res && res.success !== false) {
          return this.parseAndNormalizeGasPayload(res);
        }
      } catch {
        // Fallback to POST below
      }
      try {
        const postRes = await this.requestGas<Record<string, unknown[]>>(webAppUrl, 'GET_ALL_DATA', {}, 'POST', 20000);
        if (postRes && postRes.success !== false) {
          return this.parseAndNormalizeGasPayload(postRes);
        }
      } catch {
        // Handled by direct Gviz fallback
      }
      return null;
    };

    const [gasParsed, directLanding] = await Promise.all([
      fetchViaGas(),
      this.pullLandingDirectFromSheets(targetSpreadsheetId).catch(() => null),
    ]);

    let result: FullDatabasePayload;
    if (gasParsed) {
      result = { ...gasParsed };
    } else {
      // Fallback: baca seluruh sheet operasional langsung dari Gviz CSV agar aplikasi tetap mengambil data terbaru spreadsheet
      result = await this.pullOperationalSheetsDirectFromSheets(targetSpreadsheetId);
    }

    // Gabungkan CONFIG lengkap dari sheet CONFIG (Gviz) di atas hasil GAS (mengatasi GAS lama yang hanya mengembalikan 1 baris CONFIG)
    if (directLanding?.configUpdates && Object.keys(directLanding.configUpdates).length > 0) {
      result.config = {
        ...(result.config || {}),
        ...directLanding.configUpdates,
      };
    }

    // Prioritaskan 4 sheet khusus LANDING_* jika tersedia di Spreadsheet
    if (directLanding?.success) {
      result.landingContent = {
        ...(result.landingContent || {}),
        ...directLanding.landingContent,
      };
    }

    return result;
  }

  /**
   * Membaca seluruh sheet operasional langsung dari endpoint Gviz CSV Google Spreadsheet (tanpa bergantung pada GAS)
   */
  static async pullOperationalSheetsDirectFromSheets(
    spreadsheetId = '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4'
  ): Promise<FullDatabasePayload> {
    const fetchSheet = async (sheetNames: string[]): Promise<Record<string, string>[] | undefined> => {
      for (const name of sheetNames) {
        try {
          const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(name)}&_t=${Date.now()}`;
          const res = await fetch(url, { method: 'GET', cache: 'no-store' });
          if (!res.ok) continue;
          const text = await res.text();
          if (!text || !text.trim()) continue;
          const rows = parseCsvText(text);
          if (rows.length === 0) continue;
          return csvRowsToObjects(rows);
        } catch {
          // try next alias
        }
      }
      return undefined;
    };

    const [
      anggotaRows,
      pembinaRows,
      reguRows,
      prokerRows,
      jadwalRows,
      materiRows,
      presensiRows,
      skuRows,
      skkRows,
      kegiatanRows,
      inventarisRows,
      keuanganRows,
      prestasiRows,
      dokumentasiRows,
      suratRows,
      usersRows,
    ] = await Promise.all([
      fetchSheet(['ANGGOTA']),
      fetchSheet(['PEMBINA']),
      fetchSheet(['REGU']),
      fetchSheet(['PROKER', 'PROGRAM_KERJA']),
      fetchSheet(['JADWAL_LATIHAN']),
      fetchSheet(['MATERI_LATIHAN']),
      fetchSheet(['PRESENSI']),
      fetchSheet(['SKU_PENCAPAIAN', 'PENCAPAIAN_SKU']),
      fetchSheet(['SKK_PENCAPAIAN', 'PENCAPAIAN_SKK']),
      fetchSheet(['KEGIATAN']),
      fetchSheet(['INVENTARIS']),
      fetchSheet(['KEUANGAN']),
      fetchSheet(['PRESTASI']),
      fetchSheet(['DOKUMENTASI']),
      fetchSheet(['SURAT', 'SURAT_MENYURAT']),
      fetchSheet(['USERS']),
    ]);

    const result: FullDatabasePayload = {};
    if (anggotaRows !== undefined) result.anggota = anggotaRows.map((r, i) => normalizeAnggota(r, i));
    if (pembinaRows !== undefined) result.pembina = pembinaRows.map((r, i) => normalizePembina(r, i));
    if (reguRows !== undefined) result.regu = reguRows.map((r, i) => normalizeRegu(r, i));
    if (prokerRows !== undefined) result.programKerja = prokerRows.map((r, i) => normalizeProgramKerja(r, i));
    if (jadwalRows !== undefined) result.jadwalLatihan = jadwalRows.map((r, i) => normalizeJadwal(r, i));
    if (materiRows !== undefined) result.materiLatihan = materiRows.map((r, i) => normalizeMateri(r, i));
    if (presensiRows !== undefined) result.presensi = presensiRows.map((r, i) => normalizePresensi(r, i));
    if (skuRows !== undefined) result.pencapaianSKU = skuRows.map((r, i) => normalizePencapaianSKU(r, i));
    if (skkRows !== undefined) result.pencapaianSKK = skkRows.map((r, i) => normalizePencapaianSKK(r, i));
    if (kegiatanRows !== undefined) result.kegiatan = kegiatanRows.map((r, i) => normalizeKegiatan(r, i));
    if (inventarisRows !== undefined) result.inventaris = inventarisRows.map((r, i) => normalizeInventaris(r, i));
    if (keuanganRows !== undefined) result.keuangan = keuanganRows.map((r, i) => normalizeKeuangan(r, i));
    if (prestasiRows !== undefined) result.prestasi = prestasiRows.map((r, i) => normalizePrestasi(r, i));
    if (dokumentasiRows !== undefined) result.dokumentasi = dokumentasiRows.map((r, i) => normalizeDokumentasi(r, i));
    if (suratRows !== undefined) result.suratMenyurat = suratRows.map((r, i) => normalizeSurat(r, i));
    if (usersRows !== undefined && usersRows.length > 0) result.users = usersRows.map((r, i) => normalizeUser(r, i));

    return result;
  }

  private static parseAndNormalizeGasPayload(res: GasApiResponse<any>): FullDatabasePayload {
    const data = (res.data || res) as Record<string, any[]>;

    const result: FullDatabasePayload = {};

    // 1. ANGGOTA
    if (Array.isArray(data.anggota)) {
      result.anggota = data.anggota.map((row: any, idx: number) => normalizeAnggota(row, idx));
    }

    // 2. PEMBINA
    if (Array.isArray(data.pembina)) {
      result.pembina = data.pembina.map((row: any, idx: number) => normalizePembina(row, idx));
    }

    // 3. REGU
    if (Array.isArray(data.regu)) {
      result.regu = data.regu.map((row: any, idx: number) => normalizeRegu(row, idx));
    }

    // 4. PROGRAM KERJA / PROKER
    const prokerData = data.programKerja || data.proker || data.program;
    if (Array.isArray(prokerData)) {
      result.programKerja = prokerData.map((row: any, idx: number) => normalizeProgramKerja(row, idx));
    }

    // 5. JADWAL LATIHAN
    const jadwalData = data.jadwalLatihan || data.jadwal || data.latihan;
    if (Array.isArray(jadwalData)) {
      result.jadwalLatihan = jadwalData.map((row: any, idx: number) => normalizeJadwal(row, idx));
    }

    // 6. MATERI LATIHAN
    const materiData = data.materiLatihan || data.materi;
    if (Array.isArray(materiData)) {
      result.materiLatihan = materiData.map((row: any, idx: number) => normalizeMateri(row, idx));
    }

    // 7. PRESENSI
    if (Array.isArray(data.presensi)) {
      result.presensi = data.presensi.map((row: any, idx: number) => normalizePresensi(row, idx));
    }

    // 8. SKU PENCAPAIAN
    const skuData = data.pencapaianSKU || data.skuPencapaian || data.sku;
    if (Array.isArray(skuData)) {
      result.pencapaianSKU = skuData.map((row: any, idx: number) => normalizePencapaianSKU(row, idx));
    }

    // 9. SKK PENCAPAIAN
    const skkData = data.pencapaianSKK || data.skkPencapaian || data.skk;
    if (Array.isArray(skkData)) {
      result.pencapaianSKK = skkData.map((row: any, idx: number) => normalizePencapaianSKK(row, idx));
    }

    // 10. KEGIATAN
    if (Array.isArray(data.kegiatan)) {
      result.kegiatan = data.kegiatan.map((row: any, idx: number) => normalizeKegiatan(row, idx));
    }

    // 11. INVENTARIS
    if (Array.isArray(data.inventaris)) {
      result.inventaris = data.inventaris.map((row: any, idx: number) => normalizeInventaris(row, idx));
    }

    // 12. KEUANGAN
    if (Array.isArray(data.keuangan)) {
      result.keuangan = data.keuangan.map((row: any, idx: number) => normalizeKeuangan(row, idx));
    }

    // 13. PRESTASI
    if (Array.isArray(data.prestasi)) {
      result.prestasi = data.prestasi.map((row: any, idx: number) => normalizePrestasi(row, idx));
    }

    // 14. DOKUMENTASI
    if (Array.isArray(data.dokumentasi)) {
      result.dokumentasi = data.dokumentasi.map((row: any, idx: number) => normalizeDokumentasi(row, idx));
    }

    // 15. SURAT
    const suratData = data.suratMenyurat || data.surat;
    if (Array.isArray(suratData)) {
      result.suratMenyurat = suratData.map((row: any, idx: number) => normalizeSurat(row, idx));
    }

    // 16. USERS
    if (Array.isArray(data.users)) {
      result.users = data.users.map((row: any, idx: number) => normalizeUser(row, idx));
    }

    // 17. CONFIG
    if (data.config) {
      result.config = normalizeConfig(data.config);
    }

    // 18. LANDING CONTENT (Optional customized payload from spreadsheet)
    if (data.landingContent || data.landingPageContent) {
      const rawLc = data.landingContent || data.landingPageContent;
      if (typeof rawLc === 'object' && rawLc !== null && !Array.isArray(rawLc)) {
        result.landingContent = (rawLc as unknown) as LandingPageContent;
      } else if (typeof rawLc === 'string') {
        try {
          result.landingContent = JSON.parse(rawLc) as LandingPageContent;
        } catch {
          // ignore parse error
        }
      }
    }

    // 19. LANDING 4 SUB-TABS DEDICATED SHEETS (LANDING_IDENTITAS, LANDING_GALERI, LANDING_KARAKTER, LANDING_REGU_PEMBINA)
    if (data.landingIdentitas || data.landingGaleri || data.landingKarakter || data.landingReguPembina) {
      const currentLc = (result.landingContent || {}) as Partial<LandingPageContent>;

      let nextIdentitas = currentLc.identitas;
      if (data.landingIdentitas) {
        nextIdentitas = normalizeLandingIdentitas(data.landingIdentitas, currentLc.identitas);
      }

      let nextGaleri = currentLc.galeriKegiatan;
      if (Array.isArray(data.landingGaleri) && data.landingGaleri.length > 0) {
        nextGaleri = normalizeLandingGaleri(data.landingGaleri);
      }

      let nextKarakter = currentLc.kodeKehormatan;
      if (Array.isArray(data.landingKarakter) && data.landingKarakter.length > 0) {
        nextKarakter = normalizeLandingKarakter(data.landingKarakter, currentLc.kodeKehormatan);
      }

      let nextReguPembina = currentLc.reguDanPembina;
      if (Array.isArray(data.landingReguPembina) && data.landingReguPembina.length > 0) {
        nextReguPembina = normalizeLandingReguPembina(data.landingReguPembina, currentLc.reguDanPembina);
      }

      result.landingContent = {
        ...(result.landingContent || {}),
        identitas: nextIdentitas || result.landingContent?.identitas,
        galeriKegiatan: nextGaleri || result.landingContent?.galeriKegiatan || [],
        kodeKehormatan: nextKarakter || result.landingContent?.kodeKehormatan,
        reguDanPembina: nextReguPembina || result.landingContent?.reguDanPembina,
      } as LandingPageContent;
    }

    return result;
  }

  /**
   * Menyamakan properti alias agar payload kompatibel dengan skrip GAS versi lama maupun versi terbaru
   */
  static enrichPayloadAliases(fullData: FullDatabasePayload): FullDatabasePayload {
    return {
      ...fullData,
      users: fullData.users?.map(u => {
        const pw = String(u.password || u.passwordHash || '123456').trim();
        return { ...u, password: pw, passwordHash: pw };
      }),
      regu: fullData.regu?.map(r => ({
        ...r,
        nama: r.namaRegu,
        pemimpinRegu: r.pemimpinRegu || r.pinru || '',
        pinru: r.pinru || r.pemimpinRegu || '',
        wakilPemimpin: r.wakilPemimpin || r.wapinru || '',
        wapinru: r.wapinru || r.wakilPemimpin || '',
        semboyan: r.semboyan || r.slogan || '',
        slogan: r.slogan || r.semboyan || '',
      }) as any),
      programKerja: fullData.programKerja?.map(p => ({
        ...p,
        nama: p.namaProgram,
        waktu: p.waktuPelaksanaan,
        indikator: p.indikatorKeberhasilan || '',
      }) as any),
      materiLatihan: fullData.materiLatihan?.map(m => ({
        ...m,
        judul: m.judul || m.judulMateri || '',
        judulMateri: m.judulMateri || m.judul || '',
        materi: m.materi || m.kontenLengkap || '',
        kontenLengkap: m.kontenLengkap || m.materi || '',
        ringkasan: m.deskripsiRingkas || m.tujuan || '',
      }) as any),
      kegiatan: fullData.kegiatan?.map(k => ({
        ...k,
        nama: k.namaKegiatan,
        lokasi: k.lokasi || k.tempat || '',
        tempat: k.tempat || k.lokasi || '',
        deskripsi: k.deskripsi || k.keterangan || '',
      }) as any),
      inventaris: fullData.inventaris?.map(i => ({
        ...i,
        kode: i.kodeBarang || '',
        nama: i.namaBarang,
        lokasi: i.lokasi || i.lokasiPenyimpanan || '',
        sumberDana: i.sumberDana || i.sumberPengadaan || '',
      }) as any),
      keuangan: fullData.keuangan?.map(k => ({
        ...k,
        uraian: k.uraian || k.keterangan || '',
        sumber: k.sumberTujuan || k.penanggungJawab || '',
      }) as any),
      prestasi: fullData.prestasi?.map(p => ({
        ...p,
        kegiatan: p.namaKejuaraan || p.namaKegiatan || '',
        namaPeserta: p.delegasiPeserta || p.namaPesertaRegu || '',
        juara: p.peringkat || p.prestasi || '',
        fotoUrl: p.linkPiagam || '',
      }) as any),
      dokumentasi: fullData.dokumentasi?.map(d => ({
        ...d,
        url: d.driveUrl || d.linkFoto || '',
      }) as any),
      suratMenyurat: fullData.suratMenyurat?.map(s => ({
        ...s,
        nomor: s.nomorSurat,
        tanggal: s.tanggalSurat || s.tanggal || '',
        jenis: s.jenisSurat,
        tujuan: s.pengirimTujuan || s.tujuan || '',
        linkFile: s.fileUrl || s.linkFile || '',
      }) as any),
    };
  }

  /**
   * Mengirim & menimpa seluruh sheet database ke Google Spreadsheet (Push All)
   */
  static async pushFullDatabase(webAppUrl: string, fullData: FullDatabasePayload): Promise<GasApiResponse> {
    const targetSpreadsheetId = fullData.spreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';
    const enriched = this.enrichPayloadAliases(fullData);
    let payloadToSend: FullDatabasePayload = {
      ...enriched,
      spreadsheetId: targetSpreadsheetId,
    };
    if (fullData.landingContent) {
      const sheetsPayload = convertLandingContentToSheetsPayload(fullData.landingContent);
      payloadToSend = {
        ...payloadToSend,
        ...sheetsPayload,
      };
    }
    const res = await this.requestGas(webAppUrl, 'SYNC_ALL', payloadToSend, 'POST', 45000);
    if (res && res.success === false) {
      throw new Error(res.message || res.error || 'Gagal menyinkronkan data ke Google Spreadsheet.');
    }
    return res;
  }

  /**
   * Mengirim perubahan spesifik secara otomatis (per-sheet SAVE_* jika didukung, atau fallback ke SYNC_ALL)
   */
  static async pushChanges(
    webAppUrl: string,
    dirtyKeys: string[],
    fullData: FullDatabasePayload
  ): Promise<{ success: boolean; syncedKeys: string[]; warning?: string }> {
    const targetSpreadsheetId = fullData.spreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';
    const enriched = this.enrichPayloadAliases(fullData);
    const uniqueKeys = Array.from(new Set(dirtyKeys));
    const syncedKeys: string[] = [];
    let warning: string | undefined;

    const hasLanding = uniqueKeys.includes('landingContent');
    const operationalKeys = uniqueKeys.filter(k => k !== 'landingContent');

    // 1. Sync operational slices (targeted SAVE_* when 1-3 slices, otherwise SYNC_ALL)
    if (operationalKeys.length > 0) {
      const actionMap: Record<string, { action: string; data: unknown }> = {
        anggota: { action: 'SAVE_ANGGOTA', data: enriched.anggota || [] },
        pembina: { action: 'SAVE_PEMBINA', data: enriched.pembina || [] },
        regu: { action: 'SAVE_REGU', data: enriched.regu || [] },
        programKerja: { action: 'SAVE_PROKER', data: enriched.programKerja || [] },
        jadwalLatihan: { action: 'SAVE_JADWAL', data: enriched.jadwalLatihan || [] },
        materiLatihan: { action: 'SAVE_MATERI', data: enriched.materiLatihan || [] },
        presensi: { action: 'SAVE_PRESENSI', data: enriched.presensi || [] },
        pencapaianSKU: { action: 'SAVE_SKU_PENCAPAIAN', data: enriched.pencapaianSKU || [] },
        pencapaianSKK: { action: 'SAVE_SKK_PENCAPAIAN', data: enriched.pencapaianSKK || [] },
        kegiatan: { action: 'SAVE_KEGIATAN', data: enriched.kegiatan || [] },
        inventaris: { action: 'SAVE_INVENTARIS', data: enriched.inventaris || [] },
        keuangan: { action: 'SAVE_KEUANGAN', data: enriched.keuangan || [] },
        prestasi: { action: 'SAVE_PRESTASI', data: enriched.prestasi || [] },
        dokumentasi: { action: 'SAVE_DOKUMENTASI', data: enriched.dokumentasi || [] },
        suratMenyurat: { action: 'SAVE_SURAT', data: enriched.suratMenyurat || [] },
        users: { action: 'SAVE_USERS', data: enriched.users || [] },
        config: { action: 'SAVE_CONFIG', data: enriched.config || {} },
      };

      let needFullSyncFallback = operationalKeys.length > 3;

      if (!needFullSyncFallback) {
        for (const key of operationalKeys) {
          const entry = actionMap[key];
          if (!entry) continue;
          const res = await this.pushEntity(webAppUrl, entry.action, entry.data, targetSpreadsheetId);
          if (res && res.success === false) {
            const msg = String(res.message || res.error || '').toLowerCase();
            if (msg.includes('tidak dikenali') || msg.includes('unknown action') || msg.includes('not found')) {
              needFullSyncFallback = true;
              break;
            }
            throw new Error(res.message || res.error || `Gagal menyimpan ${key} ke Google Spreadsheet.`);
          }
          syncedKeys.push(key);
        }
      }

      if (needFullSyncFallback) {
        await this.pushFullDatabase(webAppUrl, { ...enriched, spreadsheetId: targetSpreadsheetId });
        operationalKeys.forEach(k => {
          if (!syncedKeys.includes(k)) syncedKeys.push(k);
        });
      }
    }

    // 2. Sync landingContent if dirty
    if (hasLanding && fullData.landingContent) {
      try {
        await this.pushLandingContent(webAppUrl, fullData.landingContent, targetSpreadsheetId);
        syncedKeys.push('landingContent');
      } catch (err: any) {
        const msg = String(err?.message || '').toLowerCase();
        if (msg.includes('versi lama') || msg.includes('save_landing_content')) {
          // Older GAS script already synced CONFIG identitas above; surface non-blocking notice
          warning = 'Identitas utama tersimpan ke Spreadsheet, namun 4 sheet khusus Landing Page membutuhkan deployment script GAS terbaru.';
        } else {
          throw err;
        }
      }
    }

    return { success: true, syncedKeys, warning };
  }

  /**
   * Menguji keberadaan 4 Sheet Landing Page langsung di Google Spreadsheet secara real-time
   */
  static async checkLandingSheetsStatus(spreadsheetId = '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4'): Promise<{
    identitas: boolean;
    galeri: boolean;
    karakter: boolean;
    reguPembina: boolean;
    allPresent: boolean;
    missingIdentitasBadges: boolean;
  }> {
    const fetchSheetCsv = async (sheetName: string): Promise<string> => {
      try {
        const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(sheetName)}&_t=${Date.now()}`;
        const res = await fetch(url, { method: 'GET', cache: 'no-store' });
        if (!res.ok) return '';
        const text = await res.text();
        return text.trim();
      } catch {
        return '';
      }
    };

    const [identitasCsv, galeriCsv, karakterCsv, reguPembinaCsv] = await Promise.all([
      fetchSheetCsv('LANDING_IDENTITAS'),
      fetchSheetCsv('LANDING_GALERI'),
      fetchSheetCsv('LANDING_KARAKTER'),
      fetchSheetCsv('LANDING_REGU_PEMBINA'),
    ]);

    const identitas = identitasCsv.length > 0;
    const galeri = galeriCsv.length > 0;
    const karakter = karakterCsv.length > 0;
    const reguPembina = reguPembinaCsv.length > 0;

    let missingIdentitasBadges = false;
    if (identitas) {
      const upper = identitasCsv.toUpperCase();
      const hasAkbar = upper.includes('BADGE_AKBAR_TITLE') || upper.includes('KEGIATAN_AKBAR');
      const hasSku = upper.includes('BADGE_SKU_TITLE') || upper.includes('KURIKULUM_SKU');
      missingIdentitasBadges = !hasAkbar || !hasSku;
    }

    return {
      identitas,
      galeri,
      karakter,
      reguPembina,
      allPresent: identitas && galeri && karakter && reguPembina,
      missingIdentitasBadges,
    };
  }

  /**
   * Menarik seluruh data konten Landing Page (4 Sheet: IDENTITAS, GALERI, KARAKTER, REGU_PEMBINA, dan CONFIG)
   * secara langsung & instan dari Google Spreadsheet via Gviz CSV endpoint.
   * Sangat cepat (~100-200ms), 0 limitasi GAS, dan berjalan real-time di background tanpa perlu klik tombol manual.
   */
  static async pullLandingDirectFromSheets(
    spreadsheetId = '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4',
    currentContent?: LandingPageContent
  ): Promise<{
    success: boolean;
    landingContent: LandingPageContent;
    configUpdates: Partial<AppConfig>;
    hasChanged: boolean;
    timestamp: string;
    sheetsDetected: {
      identitas: boolean;
      galeri: boolean;
      karakter: boolean;
      reguPembina: boolean;
      config: boolean;
    };
  }> {
    const fetchSheetRows = async (sheetName: string): Promise<Record<string, string>[]> => {
      try {
        const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(sheetName)}&_t=${Date.now()}`;
        const res = await fetch(url, { method: 'GET', cache: 'no-store' });
        if (!res.ok) return [];
        const text = await res.text();
        if (!text || !text.trim()) return [];
        const rows = parseCsvText(text);
        return csvRowsToObjects(rows);
      } catch {
        return [];
      }
    };

    const [identitasRows, galeriRows, karakterRows, reguPembinaRows, configRows] = await Promise.all([
      fetchSheetRows('LANDING_IDENTITAS'),
      fetchSheetRows('LANDING_GALERI'),
      fetchSheetRows('LANDING_KARAKTER'),
      fetchSheetRows('LANDING_REGU_PEMBINA'),
      fetchSheetRows('CONFIG'),
    ]);

    const hasAnyData = identitasRows.length > 0 || galeriRows.length > 0 || karakterRows.length > 0 || reguPembinaRows.length > 0;
    if (!hasAnyData && configRows.length === 0 && !currentContent) {
      return {
        success: false,
        landingContent: currentContent || ({} as LandingPageContent),
        configUpdates: {},
        hasChanged: false,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        sheetsDetected: { identitas: false, galeri: false, karakter: false, reguPembina: false, config: false },
      };
    }

    let nextIdentitas = currentContent?.identitas;
    if (identitasRows.length > 0) {
      nextIdentitas = normalizeLandingIdentitas(identitasRows, currentContent?.identitas);
    }

    let nextGaleri = currentContent?.galeriKegiatan;
    if (galeriRows.length > 0) {
      nextGaleri = normalizeLandingGaleri(galeriRows);
    }

    let nextKarakter = currentContent?.kodeKehormatan;
    if (karakterRows.length > 0) {
      nextKarakter = normalizeLandingKarakter(karakterRows, currentContent?.kodeKehormatan);
    }

    let nextReguPembina = currentContent?.reguDanPembina;
    if (reguPembinaRows.length > 0) {
      nextReguPembina = normalizeLandingReguPembina(reguPembinaRows, currentContent?.reguDanPembina);
    }

    let configUpdates: Partial<AppConfig> = {};
    if (configRows.length > 0) {
      configUpdates = normalizeConfig(configRows);
    }

    // Merge config updates to identitas if present
    if (nextIdentitas && Object.keys(configUpdates).length > 0) {
      if (configUpdates.namaPangkalan) nextIdentitas.namaPangkalan = configUpdates.namaPangkalan;
      if (configUpdates.namaSekolah) nextIdentitas.namaSekolah = configUpdates.namaSekolah;
      if (configUpdates.nomorGudepPa || configUpdates.nomorGudepPutra) {
        nextIdentitas.nomorGudepPutra = configUpdates.nomorGudepPa || configUpdates.nomorGudepPutra || nextIdentitas.nomorGudepPutra;
      }
      if (configUpdates.nomorGudepPi || configUpdates.nomorGudepPutri) {
        nextIdentitas.nomorGudepPutri = configUpdates.nomorGudepPi || configUpdates.nomorGudepPutri || nextIdentitas.nomorGudepPutri;
      }
      if (configUpdates.kwarran) nextIdentitas.kwarran = configUpdates.kwarran;
      if (configUpdates.kwarcab) nextIdentitas.kwarcab = configUpdates.kwarcab;
      if (configUpdates.kwarda) nextIdentitas.kwarda = configUpdates.kwarda;
      if (configUpdates.alamat) nextIdentitas.alamat = configUpdates.alamat;
      if (configUpdates.telepon) nextIdentitas.telepon = configUpdates.telepon;
      if (configUpdates.email) nextIdentitas.email = configUpdates.email;
      if (configUpdates.website) nextIdentitas.website = configUpdates.website;
    }

    if (nextReguPembina) {
      nextReguPembina = {
        ...nextReguPembina,
        noGudepPutra: nextIdentitas?.nomorGudepPutra || configUpdates.nomorGudepPa || configUpdates.nomorGudepPutra || '14.213',
        noGudepPutri: nextIdentitas?.nomorGudepPutri || configUpdates.nomorGudepPi || configUpdates.nomorGudepPutri || '14.214',
      };
    }

    const nextLandingContent: LandingPageContent = {
      identitas: nextIdentitas || currentContent?.identitas || ({} as any),
      galeriKegiatan: nextGaleri || currentContent?.galeriKegiatan || [],
      kodeKehormatan: nextKarakter || currentContent?.kodeKehormatan || ({} as any),
      reguDanPembina: nextReguPembina || currentContent?.reguDanPembina || ({} as any),
    };

    const hasChanged = JSON.stringify(currentContent) !== JSON.stringify(nextLandingContent);
    const timestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    return {
      success: hasAnyData,
      landingContent: nextLandingContent,
      configUpdates,
      hasChanged,
      timestamp,
      sheetsDetected: {
        identitas: identitasRows.length > 0,
        galeri: galeriRows.length > 0,
        karakter: karakterRows.length > 0,
        reguPembina: reguPembinaRows.length > 0,
        config: configRows.length > 0,
      },
    };
  }

  /**
   * Mengirim data Landing Page 4 sub-tab secara spesifik ke Google Spreadsheet
   */
  static async pushLandingContent(webAppUrl: string, content: LandingPageContent, spreadsheetId?: string): Promise<GasApiResponse> {
    const targetSpreadsheetId = spreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';
    const sheetsPayload = convertLandingContentToSheetsPayload(content);
    const payload = {
      spreadsheetId: targetSpreadsheetId,
      landingContent: content,
      ...sheetsPayload,
    };

    const res = await this.requestGas(webAppUrl, 'SAVE_LANDING_CONTENT', payload, 'POST', 30000);
    if (res && res.success === false) {
      const msg = String(res.message || res.error || '').toLowerCase();
      if (msg.includes('tidak dikenali') || msg.includes('not found') || msg.includes('unknown action')) {
        throw new Error(
          'Web App Apps Script di Google masih versi lama (belum mengenali aksi SAVE_LANDING_CONTENT). Silakan perbarui versi deployment di Apps Script (Deploy > Manage deployments > New version).'
        );
      }
      throw new Error(res.message || 'Gagal menyimpan konten Landing Page ke Google Spreadsheet.');
    }
    return res;
  }

  /**
   * Menginisialisasi pembuatan 4 Sheet Landing Page di Google Spreadsheet
   */
  static async setupLandingSheets(webAppUrl: string, content: LandingPageContent, spreadsheetId?: string): Promise<GasApiResponse> {
    const trimmedUrl = (webAppUrl || '').trim();
    const targetSpreadsheetId = spreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';

    const sheetsPayload = convertLandingContentToSheetsPayload(content);
    const payload = {
      spreadsheetId: targetSpreadsheetId,
      landingContent: content,
      ...sheetsPayload,
    };

    const res = await this.requestGas(trimmedUrl, 'SETUP_LANDING_SHEETS', payload, 'POST', 30000);
    
    // Check if remote Web App rejected the action
    if (!res || res.success === false) {
      const msg = String(res?.message || res?.error || '').toLowerCase();
      if (msg.includes('tidak dikenali') || msg.includes('not found') || msg.includes('unknown action')) {
        const error: any = new Error(
          'Web App Google Apps Script masih berjalan pada versi deployment lama (belum mengenali SETUP_LANDING_SHEETS). Silakan buka spreadsheet Anda -> Ekstensi -> Apps Script, lalu deploy ulang sebagai "Penerapan Baru (New deployment)" dengan akses "Siapa saja (Anyone)", lalu tempelkan URL barunya di sini.'
        );
        error.isOutdatedDeployment = true;
        throw error;
      }
      throw new Error(res?.message || 'Gagal menginisialisasi 4 sheet di Google Spreadsheet.');
    }

    return res;
  }

  /**
   * Menarik data konfigurasi identitas pangkalan dari sheet CONFIG
   */
  static async pullConfig(webAppUrl: string): Promise<Partial<AppConfig>> {
    try {
      // First try GET ?action=GET_CONFIG
      const res = await this.requestGas<any>(webAppUrl, 'GET_CONFIG', undefined, 'GET', 12000);
      if (res && res.success !== false) {
        const rawConfig = res.config || res.data || res;
        const norm = normalizeConfig(rawConfig);
        if (Object.keys(norm).length > 0) return norm;
      }
    } catch {
      // Continue to full pull
    }

    // Pull full database as fallback
    const full = await this.pullFullDatabase(webAppUrl);
    return full.config || {};
  }

  /**
   * Menyimpan entitas spesifik ke Google Spreadsheet secara terarah
   */
  static async pushEntity(webAppUrl: string, action: string, data: unknown, spreadsheetId?: string): Promise<GasApiResponse> {
    const targetSpreadsheetId = spreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';
    let payload = data;
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      payload = { ...(data as object), spreadsheetId: targetSpreadsheetId };
    }
    return await this.requestGas(webAppUrl, action, payload, 'POST');
  }
}
