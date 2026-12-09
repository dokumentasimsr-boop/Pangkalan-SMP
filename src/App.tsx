import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ToastProvider, useToast } from './components/Toast';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { PembinaView } from './components/PembinaView';
import { AnggotaView } from './components/AnggotaView';
import { ReguView } from './components/ReguView';
import { ProgramKerjaView } from './components/ProgramKerjaView';
import { JadwalLatihanView } from './components/JadwalLatihanView';
import { MateriLatihanView } from './components/MateriLatihanView';
import { PresensiView } from './components/PresensiView';
import { SKUView } from './components/SKUView';
import { SKKView } from './components/SKKView';
import { KegiatanView } from './components/KegiatanView';
import { InventarisView } from './components/InventarisView';
import { KeuanganView } from './components/KeuanganView';
import { PrestasiView } from './components/PrestasiView';
import { DokumentasiView } from './components/DokumentasiView';
import { SuratMenyuratView } from './components/SuratMenyuratView';
import { LaporanView } from './components/LaporanView';
import { GasDeploymentGuideView } from './components/GasDeploymentGuideView';
import { PengaturanView } from './components/PengaturanView';
import { ManajemenUserView } from './components/ManajemenUserView';
import { LogAktivitasView } from './components/LogAktivitasView';
import { PengaturanLandingView } from './components/PengaturanLandingView';
import { LoginModal } from './components/LoginModal';
import { LandingAndLoginPortal } from './components/LandingAndLoginPortal';
import { GasService, FullDatabasePayload, DEFAULT_GAS_URL } from './services/gasService';

import {
  ActiveTab,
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
  UserRole,
  LandingPageContent,
  LandingKegiatanItem,
} from './types';
import { defaultLandingContent, heroCampImg } from './data/initialLandingData';

import {
  initialConfig,
  initialUsers,
  initialPembina,
  initialAnggota,
  initialRegu,
  initialProgramKerja,
  initialJadwalLatihan,
  initialMateriLatihan,
  initialPresensi,
  initialSKUItems,
  initialPencapaianSKU,
  initialSKKItems,
  initialPencapaianSKK,
  initialKegiatan,
  initialInventaris,
  initialKeuangan,
  initialPrestasi,
  initialDokumentasi,
  initialSurat,
  initialLogs,
} from './data/initialData';

// Pembersihan Data Dummy Lama & Integrasi URL Google Apps Script:
// Memastikan data dummy lama dibersihkan dan URL GAS resmi langsung terpasang
function purgeLegacyDummyData() {
  if (typeof window === 'undefined') return;
  const purgeKey = 'pramuka_gas_integrated_v5';
  if (localStorage.getItem(purgeKey) === 'true') return;

  try {
    const rawAnggota = localStorage.getItem('pramuka_anggota');
    const rawConfig = localStorage.getItem('pramuka_config');
    const isDummyAnggota = rawAnggota && (rawAnggota.includes('Muhammad Fatih') || rawAnggota.includes('AGT-0001') || rawAnggota.includes('Abdullah Azzam'));
    const isDummyConfig = rawConfig && (rawConfig.includes('SMP IT ALBASHIROH') || rawConfig.includes('Abdullah S.Pd.I'));

    let preservedGasUrl = DEFAULT_GAS_URL;
    let preservedSheetId = '';
    let preservedSyncOnStart = true;
    if (rawConfig) {
      try {
        const parsed = JSON.parse(rawConfig);
        if (parsed.gasWebAppUrl && GasService.isValidGasUrl(parsed.gasWebAppUrl) && !parsed.gasWebAppUrl.includes('AKfycbx...')) {
          preservedGasUrl = parsed.gasWebAppUrl;
        }
        preservedSheetId = parsed.googleSpreadsheetId || parsed.spreadsheetUrl || '';
        if (parsed.autoSyncOnStart !== undefined) preservedSyncOnStart = parsed.autoSyncOnStart;
      } catch {}
    }

    const storageKeysToClean = [
      'pramuka_anggota',
      'pramuka_pembina',
      'pramuka_regu',
      'pramuka_proker',
      'pramuka_jadwal',
      'pramuka_materi',
      'pramuka_presensi',
      'pramuka_sku_pencapaian',
      'pramuka_skk_pencapaian',
      'pramuka_kegiatan',
      'pramuka_inventaris',
      'pramuka_keuangan',
      'pramuka_prestasi',
      'pramuka_dokumentasi',
      'pramuka_surat',
      'pramuka_logs',
    ];

    if (isDummyAnggota || isDummyConfig) {
      storageKeysToClean.forEach(k => localStorage.removeItem(k));
    }

    // Pastikan URL Google Apps Script resmi selalu terisi
    if (rawConfig) {
      try {
        const parsed = JSON.parse(rawConfig);
        if (!parsed.googleSpreadsheetId) {
          parsed.googleSpreadsheetId = '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';
          parsed.spreadsheetUrl = 'https://docs.google.com/spreadsheets/d/1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4/edit';
        }
        if (!parsed.gasWebAppUrl || !parsed.gasWebAppUrl.trim() || parsed.gasWebAppUrl.includes('AKfycbx...')) {
          parsed.gasWebAppUrl = DEFAULT_GAS_URL;
          parsed.googleSheetWebAppUrl = DEFAULT_GAS_URL;
        }
        localStorage.setItem('pramuka_config', JSON.stringify(parsed));
      } catch {}
    } else {
      localStorage.setItem('pramuka_config', JSON.stringify(initialConfig));
    }
  } catch (err) {
    console.warn('Dummy cleanup warning:', err);
  } finally {
    localStorage.setItem(purgeKey, 'true');
  }
}
purgeLegacyDummyData();

function MainApp() {
  const { showToast } = useToast();

  // Navigation State
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [selectedJadwalForPresensi, setSelectedJadwalForPresensi] = useState<JadwalLatihan | null>(null);

  // Sync State
  const [isSyncingGas, setIsSyncingGas] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [isLiveSyncingGas, setIsLiveSyncingGas] = useState(false);
  const [lastLiveSyncTime, setLastLiveSyncTime] = useState<string>(() => {
    return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  });
  const hasAutoPulled = useRef(false);
  const autoSyncLock = useRef(false);
  const dirtySlicesRef = useRef<Set<string>>(new Set());
  const isPushingRef = useRef(false);
  const lastPushCompleteAtRef = useRef(0);
  const [pushRevision, setPushRevision] = useState(0);

  // Landing Page & Login Portal View State:
  // Menjadikan Landing Page (halaman publik) sebagai halaman utama yang selalu pertama kali muncul saat mengakses website ini.
  const [isViewingLanding, setIsViewingLanding] = useState<boolean>(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const viewParam = searchParams.get('view');
      // Hanya jika URL secara khusus meminta view dashboard (?view=dashboard atau ?view=admin)
      if (viewParam === 'dashboard' || viewParam === 'admin') {
        return false;
      }
    } catch {}
    // Default utama: SELALU tampilkan Landing Page (Halaman Publik) pertama kali saat membuka website
    return true;
  });

  // Authentication State: wajib memasukkan username & kata sandi untuk mengakses Halaman Admin
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  const [currentUser, setCurrentUser] = useState<User>(() => {
    const saved = localStorage.getItem('pramuka_current_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as User;
        if (parsed && parsed.id !== 'USR-GUEST' && parsed.username !== 'tamu') {
          return parsed;
        }
      } catch {}
    }
    localStorage.removeItem('pramuka_current_user');
    localStorage.removeItem('pramuka_logged_in');
    return initialUsers[0];
  });

  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('pramuka_users');
    return saved ? JSON.parse(saved) : initialUsers;
  });

  // Master Data States (with local persistence)
  const [config, setConfig] = useState<AppConfig>(() => {
    const saved = localStorage.getItem('pramuka_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed.googleSpreadsheetId) {
          parsed.googleSpreadsheetId = '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';
          parsed.spreadsheetUrl = 'https://docs.google.com/spreadsheets/d/1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4/edit';
        }
        if (!parsed.gasWebAppUrl || !parsed.gasWebAppUrl.trim() || parsed.gasWebAppUrl.includes('AKfycbx...')) {
          parsed.gasWebAppUrl = DEFAULT_GAS_URL;
          parsed.googleSheetWebAppUrl = DEFAULT_GAS_URL;
        }
        const stalePa = !parsed.nomorGudepPutra || ['24.081', '15.089'].includes(parsed.nomorGudepPutra);
        const stalePi = !parsed.nomorGudepPutri || ['24.082', '15.090'].includes(parsed.nomorGudepPutri);
        if (stalePa || ['24.081', '15.089'].includes(parsed.nomorGudepPa)) {
          parsed.nomorGudepPutra = '14.213';
          parsed.nomorGudepPa = '14.213';
        }
        if (stalePi || ['24.082', '15.090'].includes(parsed.nomorGudepPi)) {
          parsed.nomorGudepPutri = '14.214';
          parsed.nomorGudepPi = '14.214';
        }
        if (parsed.autoSyncOnStart === undefined) parsed.autoSyncOnStart = true;
        if (parsed.autoSyncOnChange === undefined) parsed.autoSyncOnChange = true;
        localStorage.setItem('pramuka_config', JSON.stringify(parsed));
        return parsed;
      } catch {}
    }
    return initialConfig;
  });

  const [pembinaList, setPembinaList] = useState<Pembina[]>(() => {
    const saved = localStorage.getItem('pramuka_pembina');
    return saved ? JSON.parse(saved) : initialPembina;
  });

  const [anggotaList, setAnggotaList] = useState<Anggota[]>(() => {
    const saved = localStorage.getItem('pramuka_anggota');
    return saved ? JSON.parse(saved) : initialAnggota;
  });

  const [reguList, setReguList] = useState<Regu[]>(() => {
    const saved = localStorage.getItem('pramuka_regu');
    return saved ? JSON.parse(saved) : initialRegu;
  });

  const [programList, setProgramList] = useState<ProgramKerja[]>(() => {
    const saved = localStorage.getItem('pramuka_proker');
    return saved ? JSON.parse(saved) : initialProgramKerja;
  });

  const [jadwalList, setJadwalList] = useState<JadwalLatihan[]>(() => {
    const saved = localStorage.getItem('pramuka_jadwal');
    return saved ? JSON.parse(saved) : initialJadwalLatihan;
  });

  const [materiList, setMateriList] = useState<MateriLatihan[]>(() => {
    const saved = localStorage.getItem('pramuka_materi');
    return saved ? JSON.parse(saved) : initialMateriLatihan;
  });

  const [presensiList, setPresensiList] = useState<PresensiRecord[]>(() => {
    const saved = localStorage.getItem('pramuka_presensi');
    return saved ? JSON.parse(saved) : initialPresensi;
  });

  const [skuItems] = useState<SKUItem[]>(initialSKUItems);
  const [pencapaianSKUList, setPencapaianSKUList] = useState<PencapaianSKU[]>(() => {
    const saved = localStorage.getItem('pramuka_sku_pencapaian');
    return saved ? JSON.parse(saved) : initialPencapaianSKU;
  });

  const [skkItems] = useState<SKKItem[]>(initialSKKItems);
  const [pencapaianSKKList, setPencapaianSKKList] = useState<PencapaianSKK[]>(() => {
    const saved = localStorage.getItem('pramuka_skk_pencapaian');
    return saved ? JSON.parse(saved) : initialPencapaianSKK;
  });

  const [kegiatanList, setKegiatanList] = useState<Kegiatan[]>(() => {
    const saved = localStorage.getItem('pramuka_kegiatan');
    return saved ? JSON.parse(saved) : initialKegiatan;
  });

  const [inventarisList, setInventarisList] = useState<Inventaris[]>(() => {
    const saved = localStorage.getItem('pramuka_inventaris');
    return saved ? JSON.parse(saved) : initialInventaris;
  });

  const [keuanganList, setKeuanganList] = useState<KeuanganRecord[]>(() => {
    const saved = localStorage.getItem('pramuka_keuangan');
    return saved ? JSON.parse(saved) : initialKeuangan;
  });

  const [prestasiList, setPrestasiList] = useState<Prestasi[]>(() => {
    const saved = localStorage.getItem('pramuka_prestasi');
    return saved ? JSON.parse(saved) : initialPrestasi;
  });

  const [dokumentasiList, setDokumentasiList] = useState<Dokumentasi[]>(() => {
    const saved = localStorage.getItem('pramuka_dokumentasi');
    return saved ? JSON.parse(saved) : initialDokumentasi;
  });

  const [suratList, setSuratList] = useState<SuratRecord[]>(() => {
    const saved = localStorage.getItem('pramuka_surat');
    return saved ? JSON.parse(saved) : initialSurat;
  });

  const [logs, setLogs] = useState<LogAktivitas[]>(() => {
    const saved = localStorage.getItem('pramuka_logs');
    return saved ? JSON.parse(saved) : initialLogs;
  });

  // Landing Page Customized Content State
  const [landingContent, setLandingContent] = useState<LandingPageContent>(() => {
    const saved = localStorage.getItem('pramuka_landing_content');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as LandingPageContent;
        const legacyDefaults = ['24.081', '24.082', '15.089', '15.090', ''];
        if (parsed.identitas) {
          if (legacyDefaults.includes(parsed.identitas.nomorGudepPutra || '')) {
            parsed.identitas.nomorGudepPutra = '14.213';
          }
          if (legacyDefaults.includes(parsed.identitas.nomorGudepPutri || '')) {
            parsed.identitas.nomorGudepPutri = '14.214';
          }
        }
        if (parsed.reguDanPembina) {
          if (legacyDefaults.includes(parsed.reguDanPembina.noGudepPutra || '')) {
            parsed.reguDanPembina.noGudepPutra = '14.213';
          }
          if (legacyDefaults.includes(parsed.reguDanPembina.noGudepPutri || '')) {
            parsed.reguDanPembina.noGudepPutri = '14.214';
          }
          if (Array.isArray(parsed.reguDanPembina.pembinaList)) {
            parsed.reguDanPembina.pembinaList = parsed.reguDanPembina.pembinaList.map((p) => ({
              ...p,
              jabatan: (p.jabatan || '').replace(/24\.081|15\.089/g, '14.213').replace(/24\.082|15\.090/g, '14.214'),
            }));
          }
        }
        return parsed;
      } catch {}
    }
    return defaultLandingContent;
  });

  useEffect(() => {
    localStorage.setItem('pramuka_landing_content', JSON.stringify(landingContent));
  }, [landingContent]);

  // Ref snapshot terbaru untuk keperluan auto-push/auto-pull tanpa race condition
  const latestDataRef = useRef({
    config,
    users,
    pembinaList,
    anggotaList,
    reguList,
    programList,
    jadwalList,
    materiList,
    presensiList,
    pencapaianSKUList,
    pencapaianSKKList,
    kegiatanList,
    inventarisList,
    keuanganList,
    prestasiList,
    dokumentasiList,
    suratList,
    logs,
    landingContent,
  });
  latestDataRef.current = {
    config,
    users,
    pembinaList,
    anggotaList,
    reguList,
    programList,
    jadwalList,
    materiList,
    presensiList,
    pencapaianSKUList,
    pencapaianSKKList,
    kegiatanList,
    inventarisList,
    keuanganList,
    prestasiList,
    dokumentasiList,
    suratList,
    logs,
    landingContent,
  };

  const markDirty = useCallback((...keys: string[]) => {
    keys.forEach(k => dirtySlicesRef.current.add(k));
    setPushRevision(r => r + 1);
  }, []);

  const handleSavePembinaList = useCallback((next: Pembina[]) => {
    setPembinaList(next);
    markDirty('pembina');
  }, [markDirty]);

  const handleSaveAnggotaList = useCallback((next: Anggota[]) => {
    setAnggotaList(next);
    markDirty('anggota');
  }, [markDirty]);

  const handleSaveReguList = useCallback((next: Regu[]) => {
    setReguList(next);
    markDirty('regu');
  }, [markDirty]);

  const handleSaveProgramList = useCallback((next: ProgramKerja[]) => {
    setProgramList(next);
    markDirty('programKerja');
  }, [markDirty]);

  const handleSaveJadwalList = useCallback((next: JadwalLatihan[]) => {
    setJadwalList(next);
    markDirty('jadwalLatihan');
  }, [markDirty]);

  const handleSaveMateriList = useCallback((next: MateriLatihan[]) => {
    setMateriList(next);
    markDirty('materiLatihan');
  }, [markDirty]);

  const handleSavePresensiList = useCallback((next: PresensiRecord[]) => {
    setPresensiList(next);
    markDirty('presensi');
  }, [markDirty]);

  const handleSavePencapaianSKUList = useCallback((next: PencapaianSKU[]) => {
    setPencapaianSKUList(next);
    markDirty('pencapaianSKU');
  }, [markDirty]);

  const handleSavePencapaianSKKList = useCallback((next: PencapaianSKK[]) => {
    setPencapaianSKKList(next);
    markDirty('pencapaianSKK');
  }, [markDirty]);

  const handleSaveKegiatanList = useCallback((next: Kegiatan[]) => {
    setKegiatanList(next);
    markDirty('kegiatan');
  }, [markDirty]);

  const handleSaveInventarisList = useCallback((next: Inventaris[]) => {
    setInventarisList(next);
    markDirty('inventaris');
  }, [markDirty]);

  const handleSaveKeuanganList = useCallback((next: KeuanganRecord[]) => {
    setKeuanganList(next);
    markDirty('keuangan');
  }, [markDirty]);

  const handleSavePrestasiList = useCallback((next: Prestasi[]) => {
    setPrestasiList(next);
    markDirty('prestasi');
  }, [markDirty]);

  const handleSaveDokumentasiList = useCallback((next: Dokumentasi[]) => {
    setDokumentasiList(next);
    markDirty('dokumentasi');
  }, [markDirty]);

  const handleSaveSuratList = useCallback((next: SuratRecord[]) => {
    setSuratList(next);
    markDirty('suratMenyurat');
  }, [markDirty]);

  const handleSaveUsers = useCallback((next: User[]) => {
    setUsers(next);
    markDirty('users');
  }, [markDirty]);

  const handleSaveConfig = useCallback((next: AppConfig) => {
    setConfig(next);
    markDirty('config');
  }, [markDirty]);

  const handleSaveLandingContent = useCallback((updated: LandingPageContent) => {
    setLandingContent(updated);
    localStorage.setItem('pramuka_landing_content', JSON.stringify(updated));
    // Keep pangkalan config synchronized with identical properties
    setConfig((prev) => {
      const merged = {
        ...prev,
        namaPangkalan: updated.identitas.namaPangkalan || prev.namaPangkalan,
        namaSekolah: updated.identitas.namaSekolah || prev.namaSekolah,
        nomorGudepPutra: updated.identitas.nomorGudepPutra || prev.nomorGudepPutra,
        nomorGudepPutri: updated.identitas.nomorGudepPutri || prev.nomorGudepPutri,
        nomorGudepPa: updated.identitas.nomorGudepPutra || prev.nomorGudepPa,
        nomorGudepPi: updated.identitas.nomorGudepPutri || prev.nomorGudepPi,
        kwarran: updated.identitas.kwarran || prev.kwarran,
        kwarcab: updated.identitas.kwarcab || prev.kwarcab,
        kwarda: updated.identitas.kwarda || prev.kwarda,
        alamat: updated.identitas.alamat || prev.alamat,
        telepon: updated.identitas.telepon || prev.telepon,
        email: updated.identitas.email || prev.email,
      };
      localStorage.setItem('pramuka_config', JSON.stringify(merged));
      return merged;
    });
    markDirty('landingContent', 'config');
  }, [markDirty]);

  // Save to LocalStorage effects
  useEffect(() => {
    localStorage.setItem('pramuka_current_user', JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('pramuka_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('pramuka_config', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem('pramuka_pembina', JSON.stringify(pembinaList));
  }, [pembinaList]);

  useEffect(() => {
    localStorage.setItem('pramuka_anggota', JSON.stringify(anggotaList));
  }, [anggotaList]);

  useEffect(() => {
    localStorage.setItem('pramuka_regu', JSON.stringify(reguList));
  }, [reguList]);

  useEffect(() => {
    localStorage.setItem('pramuka_proker', JSON.stringify(programList));
  }, [programList]);

  useEffect(() => {
    localStorage.setItem('pramuka_jadwal', JSON.stringify(jadwalList));
  }, [jadwalList]);

  useEffect(() => {
    localStorage.setItem('pramuka_materi', JSON.stringify(materiList));
  }, [materiList]);

  useEffect(() => {
    localStorage.setItem('pramuka_presensi', JSON.stringify(presensiList));
  }, [presensiList]);

  useEffect(() => {
    localStorage.setItem('pramuka_sku_pencapaian', JSON.stringify(pencapaianSKUList));
  }, [pencapaianSKUList]);

  useEffect(() => {
    localStorage.setItem('pramuka_skk_pencapaian', JSON.stringify(pencapaianSKKList));
  }, [pencapaianSKKList]);

  useEffect(() => {
    localStorage.setItem('pramuka_kegiatan', JSON.stringify(kegiatanList));
  }, [kegiatanList]);

  useEffect(() => {
    localStorage.setItem('pramuka_inventaris', JSON.stringify(inventarisList));
  }, [inventarisList]);

  useEffect(() => {
    localStorage.setItem('pramuka_keuangan', JSON.stringify(keuanganList));
  }, [keuanganList]);

  useEffect(() => {
    localStorage.setItem('pramuka_prestasi', JSON.stringify(prestasiList));
  }, [prestasiList]);

  useEffect(() => {
    localStorage.setItem('pramuka_dokumentasi', JSON.stringify(dokumentasiList));
  }, [dokumentasiList]);

  useEffect(() => {
    localStorage.setItem('pramuka_surat', JSON.stringify(suratList));
  }, [suratList]);

  useEffect(() => {
    localStorage.setItem('pramuka_logs', JSON.stringify(logs));
  }, [logs]);

  // Helper to add activity log
  const handleAddLog = useCallback((modul: string, aktivitas: string, idData: string, keterangan: string) => {
    const timeStr = new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const newLog: LogAktivitas = {
      id: `LOG-${Date.now()}`,
      waktu: timeStr,
      timestamp: timeStr,
      user: currentUser?.nama || 'Sistem',
      role: currentUser?.role || 'ADMIN',
      modul,
      aktivitas,
      idData,
      targetId: idData,
      keterangan,
    };
    setLogs(prev => [newLog, ...prev]);
  }, [currentUser]);

  // Bidirectional Synchronization Handler: PULL from Google Sheets (Database Spreadsheet sebagai sumber acuan utama)
  const handlePullFromGas = useCallback(async (arg1?: boolean | string, arg2?: string | boolean) => {
    let isSilent = false;
    let urlOverride: string | undefined;

    if (typeof arg1 === 'boolean') {
      isSilent = arg1;
      if (typeof arg2 === 'string') urlOverride = arg2;
    } else if (typeof arg1 === 'string') {
      urlOverride = arg1;
      if (typeof arg2 === 'boolean') isSilent = arg2;
    }

    const currentSnap = latestDataRef.current;
    const url = (urlOverride || currentSnap.config.gasWebAppUrl || DEFAULT_GAS_URL || '').trim();
    const targetSpreadsheetId = currentSnap.config.googleSpreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';

    // Jangan menimpa perubahan lokal yang sedang dalam antrean kirim otomatis
    if (isSilent) {
      if (autoSyncLock.current) {
        return { success: true, message: 'Sinkronisasi sedang berjalan' };
      }
      if (
        isPushingRef.current ||
        dirtySlicesRef.current.size > 0 ||
        Date.now() - lastPushCompleteAtRef.current < 6000
      ) {
        return { success: true, message: 'Menunggu penyimpanan otomatis selesai' };
      }
    }

    if (urlOverride && urlOverride !== currentSnap.config.gasWebAppUrl) {
      setConfig(prev => ({ ...prev, gasWebAppUrl: urlOverride, googleSheetWebAppUrl: urlOverride }));
    }

    autoSyncLock.current = true;
    setIsLiveSyncingGas(true);
    if (!isSilent) {
      setIsSyncingGas(true);
    }

    try {
      const pulled = await GasService.pullFullDatabase(url, targetSpreadsheetId);

      // Cek ulang setelah await agar tidak menimpa edit baru yang muncul saat request berjalan
      if (
        isSilent &&
        (isPushingRef.current ||
          dirtySlicesRef.current.size > 0 ||
          Date.now() - lastPushCompleteAtRef.current < 6000)
      ) {
        return { success: true, message: 'Dilewati karena ada perubahan lokal yang belum terkirim' };
      }

      const snap = latestDataRef.current;
      let updatedCount = 0;
      let hasOperationalChanges = false;

      if (pulled.anggota !== undefined) {
        updatedCount += pulled.anggota.length;
        if (JSON.stringify(pulled.anggota) !== JSON.stringify(snap.anggotaList)) {
          setAnggotaList(pulled.anggota);
          hasOperationalChanges = true;
        }
      }
      if (pulled.pembina !== undefined) {
        updatedCount += pulled.pembina.length;
        if (JSON.stringify(pulled.pembina) !== JSON.stringify(snap.pembinaList)) {
          setPembinaList(pulled.pembina);
          hasOperationalChanges = true;
        }
      }
      if (pulled.regu !== undefined) {
        updatedCount += pulled.regu.length;
        if (JSON.stringify(pulled.regu) !== JSON.stringify(snap.reguList)) {
          setReguList(pulled.regu);
          hasOperationalChanges = true;
        }
      }
      if (pulled.programKerja !== undefined) {
        updatedCount += pulled.programKerja.length;
        if (JSON.stringify(pulled.programKerja) !== JSON.stringify(snap.programList)) {
          setProgramList(pulled.programKerja);
          hasOperationalChanges = true;
        }
      }
      if (pulled.jadwalLatihan !== undefined) {
        updatedCount += pulled.jadwalLatihan.length;
        if (JSON.stringify(pulled.jadwalLatihan) !== JSON.stringify(snap.jadwalList)) {
          setJadwalList(pulled.jadwalLatihan);
          hasOperationalChanges = true;
        }
      }
      if (pulled.materiLatihan !== undefined) {
        updatedCount += pulled.materiLatihan.length;
        if (JSON.stringify(pulled.materiLatihan) !== JSON.stringify(snap.materiList)) {
          setMateriList(pulled.materiLatihan);
          hasOperationalChanges = true;
        }
      }
      if (pulled.presensi !== undefined) {
        updatedCount += pulled.presensi.length;
        if (JSON.stringify(pulled.presensi) !== JSON.stringify(snap.presensiList)) {
          setPresensiList(pulled.presensi);
          hasOperationalChanges = true;
        }
      }
      if (pulled.pencapaianSKU !== undefined) {
        updatedCount += pulled.pencapaianSKU.length;
        if (JSON.stringify(pulled.pencapaianSKU) !== JSON.stringify(snap.pencapaianSKUList)) {
          setPencapaianSKUList(pulled.pencapaianSKU);
          hasOperationalChanges = true;
        }
      }
      if (pulled.pencapaianSKK !== undefined) {
        updatedCount += pulled.pencapaianSKK.length;
        if (JSON.stringify(pulled.pencapaianSKK) !== JSON.stringify(snap.pencapaianSKKList)) {
          setPencapaianSKKList(pulled.pencapaianSKK);
          hasOperationalChanges = true;
        }
      }
      if (pulled.kegiatan !== undefined) {
        updatedCount += pulled.kegiatan.length;
        if (JSON.stringify(pulled.kegiatan) !== JSON.stringify(snap.kegiatanList)) {
          setKegiatanList(pulled.kegiatan);
          hasOperationalChanges = true;
        }
      }
      if (pulled.inventaris !== undefined) {
        updatedCount += pulled.inventaris.length;
        if (JSON.stringify(pulled.inventaris) !== JSON.stringify(snap.inventarisList)) {
          setInventarisList(pulled.inventaris);
          hasOperationalChanges = true;
        }
      }
      if (pulled.keuangan !== undefined) {
        updatedCount += pulled.keuangan.length;
        if (JSON.stringify(pulled.keuangan) !== JSON.stringify(snap.keuanganList)) {
          setKeuanganList(pulled.keuangan);
          hasOperationalChanges = true;
        }
      }
      if (pulled.prestasi !== undefined) {
        updatedCount += pulled.prestasi.length;
        if (JSON.stringify(pulled.prestasi) !== JSON.stringify(snap.prestasiList)) {
          setPrestasiList(pulled.prestasi);
          hasOperationalChanges = true;
        }
      }
      if (pulled.dokumentasi !== undefined) {
        updatedCount += pulled.dokumentasi.length;
        if (JSON.stringify(pulled.dokumentasi) !== JSON.stringify(snap.dokumentasiList)) {
          setDokumentasiList(pulled.dokumentasi);
          hasOperationalChanges = true;
        }
      }
      if (pulled.suratMenyurat !== undefined) {
        updatedCount += pulled.suratMenyurat.length;
        if (JSON.stringify(pulled.suratMenyurat) !== JSON.stringify(snap.suratList)) {
          setSuratList(pulled.suratMenyurat);
          hasOperationalChanges = true;
        }
      }
      if (pulled.users !== undefined && pulled.users.length > 0) {
        if (JSON.stringify(pulled.users) !== JSON.stringify(snap.users)) {
          setUsers(pulled.users);
          hasOperationalChanges = true;
        }
      }

      const syncTimestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastLiveSyncTime(syncTimestamp);

      if (pulled.config && Object.keys(pulled.config).length > 0) {
        const { lastSyncTime: _ignoredSync, ...pulledCfgWithoutTime } = pulled.config;
        const nextConfigCandidate: AppConfig = {
          ...snap.config,
          ...pulledCfgWithoutTime,
          gasWebAppUrl: urlOverride || pulledCfgWithoutTime.gasWebAppUrl || snap.config.gasWebAppUrl || DEFAULT_GAS_URL,
          googleSheetWebAppUrl: urlOverride || pulledCfgWithoutTime.googleSheetWebAppUrl || snap.config.googleSheetWebAppUrl || DEFAULT_GAS_URL,
          googleSpreadsheetId: targetSpreadsheetId,
        };
        const { lastSyncTime: _curSync, ...curCfgComparable } = snap.config;
        const { lastSyncTime: _nxtSync, ...nxtCfgComparable } = nextConfigCandidate;
        if (JSON.stringify(curCfgComparable) !== JSON.stringify(nxtCfgComparable)) {
          hasOperationalChanges = true;
        }
        const finalConfig = { ...nextConfigCandidate, lastSyncTime: syncTimestamp };
        localStorage.setItem('pramuka_config', JSON.stringify(finalConfig));
        setConfig(finalConfig);
      } else {
        setConfig(prev => {
          const nextConfig = { ...prev, lastSyncTime: syncTimestamp };
          localStorage.setItem('pramuka_config', JSON.stringify(nextConfig));
          return nextConfig;
        });
      }

      // Synchronize pulled spreadsheet data to Landing Page without overwriting dedicated LANDING_* sheets
      const prevLanding = snap.landingContent;
      const pulledLc = pulled.landingContent;

      const nextIdentitas = {
        ...prevLanding.identitas,
        ...(pulledLc?.identitas || {}),
        hero: {
          ...prevLanding.identitas.hero,
          ...(pulledLc?.identitas?.hero || {}),
        },
        ...(pulled.config ? {
          namaPangkalan: pulled.config.namaPangkalan || pulledLc?.identitas?.namaPangkalan || prevLanding.identitas.namaPangkalan,
          namaSekolah: pulled.config.namaSekolah || pulledLc?.identitas?.namaSekolah || prevLanding.identitas.namaSekolah,
          nomorGudepPutra: pulled.config.nomorGudepPa || pulled.config.nomorGudepPutra || pulledLc?.identitas?.nomorGudepPutra || prevLanding.identitas.nomorGudepPutra,
          nomorGudepPutri: pulled.config.nomorGudepPi || pulled.config.nomorGudepPutri || pulledLc?.identitas?.nomorGudepPutri || prevLanding.identitas.nomorGudepPutri,
          kwarran: pulled.config.kwarran || pulledLc?.identitas?.kwarran || prevLanding.identitas.kwarran,
          kwarcab: pulled.config.kwarcab || pulledLc?.identitas?.kwarcab || prevLanding.identitas.kwarcab,
          kwarda: pulled.config.kwarda || pulledLc?.identitas?.kwarda || prevLanding.identitas.kwarda,
          alamat: pulled.config.alamat || pulledLc?.identitas?.alamat || prevLanding.identitas.alamat,
          telepon: pulled.config.telepon || pulledLc?.identitas?.telepon || prevLanding.identitas.telepon,
          email: pulled.config.email || pulledLc?.identitas?.email || prevLanding.identitas.email,
          website: pulled.config.website || pulledLc?.identitas?.website || prevLanding.identitas.website,
        } : {}),
      };

      const hasDedicatedLandingReguPembina = Boolean(
        pulledLc?.reguDanPembina &&
        ((pulledLc.reguDanPembina.pembinaList && pulledLc.reguDanPembina.pembinaList.length > 0) ||
          (pulledLc.reguDanPembina.reguPutra && pulledLc.reguDanPembina.reguPutra.length > 0) ||
          (pulledLc.reguDanPembina.reguPutri && pulledLc.reguDanPembina.reguPutri.length > 0))
      );

      let nextPembinaList = hasDedicatedLandingReguPembina
        ? pulledLc!.reguDanPembina.pembinaList
        : prevLanding.reguDanPembina.pembinaList;
      if (!hasDedicatedLandingReguPembina && pulled.pembina && pulled.pembina.length > 0) {
        nextPembinaList = pulled.pembina.map((p, idx) => {
          const existing = prevLanding.reguDanPembina.pembinaList.find(
            x => x.id === p.id || x.nama.toLowerCase().includes(p.nama.toLowerCase())
          );
          return {
            id: p.id || `PEM-${idx + 1}`,
            nama: `${p.nama}`,
            gelar: p.gelar || existing?.gelar || 'KMD',
            jabatan: p.jabatan || existing?.jabatan || 'Pembina Penggalang',
            gender: (p.jenisKelamin === 'P' ? 'Pi' : 'Pa') as 'Pa' | 'Pi',
            kontak: p.noHp || existing?.kontak || '',
            email: p.email || existing?.email || '',
            fotoUrl: existing?.fotoUrl || '',
            pesanMotivasi: p.keterangan || existing?.pesanMotivasi || 'Ikhlas Bakti Bina Bangsa Berbudi Bawa Laksana',
          };
        });
      }

      let nextReguPutra = hasDedicatedLandingReguPembina
        ? pulledLc!.reguDanPembina.reguPutra
        : prevLanding.reguDanPembina.reguPutra;
      let nextReguPutri = hasDedicatedLandingReguPembina
        ? pulledLc!.reguDanPembina.reguPutri
        : prevLanding.reguDanPembina.reguPutri;

      if (!hasDedicatedLandingReguPembina && pulled.regu && pulled.regu.length > 0) {
        const paRegus = pulled.regu.filter(r => r.kategori === 'Putra');
        const piRegus = pulled.regu.filter(r => r.kategori === 'Putri');

        if (paRegus.length > 0) {
          nextReguPutra = paRegus.map((r, idx) => {
            const existing = prevLanding.reguDanPembina.reguPutra.find(
              x => x.id === r.id || x.nama.toLowerCase() === r.namaRegu.toLowerCase()
            );
            return {
              id: r.id || `REG-PA-${idx + 1}`,
              nama: r.namaRegu.startsWith('Regu') ? r.namaRegu : `Regu ${r.namaRegu}`,
              gender: 'Pa' as const,
              pinru: r.pinru || existing?.pinru || 'Pemimpin Regu',
              jumlahAnggota: r.jumlahAnggota || existing?.jumlahAnggota || 8,
              semboyan: r.slogan || existing?.semboyan || 'Tangkas, Cerdas, Berakhlak Mulia',
              iconEmoji: existing?.iconEmoji || '🦅',
              lambangUrl: existing?.lambangUrl || '',
            };
          });
        }

        if (piRegus.length > 0) {
          nextReguPutri = piRegus.map((r, idx) => {
            const existing = prevLanding.reguDanPembina.reguPutri.find(
              x => x.id === r.id || x.nama.toLowerCase() === r.namaRegu.toLowerCase()
            );
            return {
              id: r.id || `REG-PI-${idx + 1}`,
              nama: r.namaRegu.startsWith('Regu') ? r.namaRegu : `Regu ${r.namaRegu}`,
              gender: 'Pi' as const,
              pinru: r.pinru || existing?.pinru || 'Pemimpin Regu',
              jumlahAnggota: r.jumlahAnggota || existing?.jumlahAnggota || 8,
              semboyan: r.slogan || existing?.semboyan || 'Anggun, Santun, Tangguh Berprestasi',
              iconEmoji: existing?.iconEmoji || '🌸',
              lambangUrl: existing?.lambangUrl || '',
            };
          });
        }
      }

      const nextReguDanPembina = {
        ...prevLanding.reguDanPembina,
        ...(pulledLc?.reguDanPembina || {}),
        noGudepPutra: pulled.config?.nomorGudepPa || pulled.config?.nomorGudepPutra || nextIdentitas.nomorGudepPutra || '14.213',
        noGudepPutri: pulled.config?.nomorGudepPi || pulled.config?.nomorGudepPutri || nextIdentitas.nomorGudepPutri || '14.214',
        reguPutra: nextReguPutra,
        reguPutri: nextReguPutri,
        pembinaList: nextPembinaList,
      };

      const hasDedicatedLandingGaleri = Boolean(pulledLc?.galeriKegiatan && pulledLc.galeriKegiatan.length > 0);
      let nextGaleriKegiatan = hasDedicatedLandingGaleri
        ? pulledLc!.galeriKegiatan
        : prevLanding.galeriKegiatan;
      if (!hasDedicatedLandingGaleri && pulled.kegiatan && pulled.kegiatan.length > 0) {
        const currentList = [...prevLanding.galeriKegiatan];
        pulled.kegiatan.forEach(k => {
          const idx = currentList.findIndex(x => x.id === k.id || x.namaKegiatan.toLowerCase() === k.namaKegiatan.toLowerCase());
          const item: LandingKegiatanItem = {
            id: k.id || `KEG-${Date.now()}`,
            judul: k.namaKegiatan.toUpperCase(),
            kategori: k.jenis || 'Kegiatan Kepramukaan',
            namaKegiatan: k.namaKegiatan,
            deskripsi: k.keterangan || `Kegiatan ${k.namaKegiatan} di ${k.tempat || 'Pangkalan Albashiroh'} diikuti ${k.jumlahPeserta} penggalang.`,
            imageUrl: idx >= 0 ? currentList[idx].imageUrl : heroCampImg,
            sasaran: 'Seluruh Penggalang',
            frekuensi: k.tanggalMulai ? `Mulai ${k.tanggalMulai}` : 'Tahunan',
            tagWarna: 'amber',
            icon: 'Tent',
            poinHighlights: [
              `Lokasi: ${k.tempat || 'Coban Rondo, Malang'}`,
              `Peserta: ${k.jumlahPeserta || 90}+ Santri`,
              `Penanggung Jawab: ${k.penanggungJawab || 'Pembina'}`
            ],
          };
          if (idx >= 0) {
            currentList[idx] = { ...currentList[idx], ...item };
          } else {
            currentList.unshift(item);
          }
        });
        nextGaleriKegiatan = currentList;
      }

      const nextKodeKehormatan = {
        ...prevLanding.kodeKehormatan,
        ...(pulledLc?.kodeKehormatan || {}),
      };

      const nextLandingContent: LandingPageContent = {
        identitas: nextIdentitas,
        galeriKegiatan: nextGaleriKegiatan,
        kodeKehormatan: nextKodeKehormatan,
        reguDanPembina: nextReguDanPembina,
      };

      const hasLandingChanges = JSON.stringify(nextLandingContent) !== JSON.stringify(prevLanding);
      if (hasLandingChanges) {
        setLandingContent(nextLandingContent);
        localStorage.setItem('pramuka_landing_content', JSON.stringify(nextLandingContent));
      }

      const msg = `Berhasil menyinkronkan ${updatedCount} baris data terbaru dari Google Spreadsheet!`;
      if (!isSilent) {
        showToast(msg, 'success');
      } else if (hasAutoPulled.current && (hasOperationalChanges || hasLandingChanges)) {
        showToast('Data terbaru otomatis diperbarui dari Google Spreadsheet.', 'success');
      }
      hasAutoPulled.current = true;
      return { success: true, message: msg };
    } catch (err: any) {
      const errMsg = err?.message || 'Gagal menarik data dari Google Spreadsheet.';
      if (!isSilent) {
        showToast(errMsg, 'error');
      }
      return { success: false, message: errMsg };
    } finally {
      autoSyncLock.current = false;
      setIsLiveSyncingGas(false);
      if (!isSilent) {
        setIsSyncingGas(false);
      }
    }
  }, [showToast]);

  // Bidirectional Synchronization Handler: PUSH to Google Sheets
  const handlePushToGas = useCallback(async (arg1?: boolean | string, arg2?: string | boolean) => {
    let isSilent = false;
    let urlOverride: string | undefined;

    if (typeof arg1 === 'boolean') {
      isSilent = arg1;
      if (typeof arg2 === 'string') urlOverride = arg2;
    } else if (typeof arg1 === 'string') {
      urlOverride = arg1;
      if (typeof arg2 === 'boolean') isSilent = arg2;
    }

    const url = (urlOverride || config.gasWebAppUrl || '').trim();
    if (!url || !GasService.isValidGasUrl(url)) {
      if (!isSilent) {
        showToast('URL Web App Google Apps Script belum dikonfigurasikan atau formatnya tidak sesuai.', 'warning');
      }
      return { success: false, message: 'URL belum dikonfigurasi' };
    }

    if (urlOverride && urlOverride !== config.gasWebAppUrl) {
      setConfig(prev => ({ ...prev, gasWebAppUrl: urlOverride }));
    }

    isPushingRef.current = true;
    setIsSyncingGas(true);
    try {
      const payload: FullDatabasePayload = {
        spreadsheetId: config.googleSpreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4',
        config: { ...config, ...(urlOverride ? { gasWebAppUrl: urlOverride } : {}) },
        users,
        pembina: pembinaList,
        anggota: anggotaList,
        regu: reguList,
        programKerja: programList,
        jadwalLatihan: jadwalList,
        materiLatihan: materiList,
        presensi: presensiList,
        pencapaianSKU: pencapaianSKUList,
        pencapaianSKK: pencapaianSKKList,
        kegiatan: kegiatanList,
        inventaris: inventarisList,
        keuangan: keuanganList,
        prestasi: prestasiList,
        dokumentasi: dokumentasiList,
        suratMenyurat: suratList,
        logAktivitas: logs,
        landingContent: landingContent,
      };

      const res = await GasService.pushFullDatabase(url, payload);
      dirtySlicesRef.current.clear();
      lastPushCompleteAtRef.current = Date.now();
      const syncTimestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastLiveSyncTime(syncTimestamp);
      setConfig(prev => {
        const updated = { ...prev, lastSyncTime: syncTimestamp };
        localStorage.setItem('pramuka_config', JSON.stringify(updated));
        return updated;
      });

      const msg = res?.message || 'Seluruh data berhasil disinkronkan & disimpan ke Google Spreadsheet!';
      if (!isSilent) {
        showToast(msg, 'success');
      }
      return { success: true, message: msg };
    } catch (err: any) {
      const errMsg = err?.message || 'Gagal mengirim data ke Google Spreadsheet.';
      if (!isSilent) {
        showToast(errMsg, 'error');
      }
      return { success: false, message: errMsg };
    } finally {
      isPushingRef.current = false;
      setIsSyncingGas(false);
    }
  }, [
    config,
    users,
    pembinaList,
    anggotaList,
    reguList,
    programList,
    jadwalList,
    materiList,
    presensiList,
    pencapaianSKUList,
    pencapaianSKKList,
    kegiatanList,
    inventarisList,
    keuanganList,
    prestasiList,
    dokumentasiList,
    suratList,
    logs,
    landingContent,
    showToast,
  ]);

  // Handler specifically for saving and syncing Landing Page settings to Google Spreadsheet
  const handleSyncLandingToGas = useCallback(async (updated?: LandingPageContent): Promise<boolean> => {
    const targetContent = updated || landingContent;
    const url = (config.gasWebAppUrl || DEFAULT_GAS_URL || '').trim();
    if (!url || !GasService.isValidGasUrl(url)) {
      showToast('URL Google Apps Script belum valid. Periksa di Pengaturan Gudep.', 'warning');
      return false;
    }

    isPushingRef.current = true;
    setIsSyncingGas(true);
    try {
      setLandingContent(targetContent);
      localStorage.setItem('pramuka_landing_content', JSON.stringify(targetContent));

      const targetConfig: AppConfig = {
        ...config,
        namaPangkalan: targetContent.identitas.namaPangkalan || config.namaPangkalan,
        namaSekolah: targetContent.identitas.namaSekolah || config.namaSekolah,
        nomorGudepPutra: targetContent.identitas.nomorGudepPutra || config.nomorGudepPutra,
        nomorGudepPutri: targetContent.identitas.nomorGudepPutri || config.nomorGudepPutri,
        nomorGudepPa: targetContent.identitas.nomorGudepPutra || config.nomorGudepPa,
        nomorGudepPi: targetContent.identitas.nomorGudepPutri || config.nomorGudepPi,
        kwarran: targetContent.identitas.kwarran || config.kwarran,
        kwarcab: targetContent.identitas.kwarcab || config.kwarcab,
        kwarda: targetContent.identitas.kwarda || config.kwarda,
        alamat: targetContent.identitas.alamat || config.alamat,
        telepon: targetContent.identitas.telepon || config.telepon,
        email: targetContent.identitas.email || config.email,
        website: targetContent.identitas.website || config.website,
        kaMabigus: targetContent.identitas.kaMabigus || config.kaMabigus,
        namaMabigus: targetContent.identitas.kaMabigus || config.namaMabigus,
        kaGudepPa: targetContent.identitas.kaGudepPa || config.kaGudepPa,
        kaGudepPi: targetContent.identitas.kaGudepPi || config.kaGudepPi,
        namaPembinaPutra: targetContent.identitas.namaPembinaPutra || config.namaPembinaPutra,
        namaPembinaPutri: targetContent.identitas.namaPembinaPutri || config.namaPembinaPutri,
        tahunPelajaran: targetContent.identitas.tahunPelajaran || config.tahunPelajaran,
      };

      const payload: FullDatabasePayload = {
        spreadsheetId: config.googleSpreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4',
        config: targetConfig,
        users,
        pembina: pembinaList,
        anggota: anggotaList,
        regu: reguList,
        programKerja: programList,
        jadwalLatihan: jadwalList,
        materiLatihan: materiList,
        presensi: presensiList,
        pencapaianSKU: pencapaianSKUList,
        pencapaianSKK: pencapaianSKKList,
        kegiatan: kegiatanList,
        inventaris: inventarisList,
        keuangan: keuanganList,
        prestasi: prestasiList,
        dokumentasi: dokumentasiList,
        suratMenyurat: suratList,
        logAktivitas: logs,
        landingContent: targetContent,
      };

      const res = await GasService.pushFullDatabase(url, payload);
      dirtySlicesRef.current.delete('landingContent');
      dirtySlicesRef.current.delete('config');
      lastPushCompleteAtRef.current = Date.now();
      const syncTimestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastLiveSyncTime(syncTimestamp);
      setConfig(prev => {
        const nextCfg = { ...prev, ...targetConfig, lastSyncTime: syncTimestamp };
        localStorage.setItem('pramuka_config', JSON.stringify(nextCfg));
        return nextCfg;
      });
      handleAddLog('LandingPage', 'Sync ke Spreadsheet', 'GAS_SYNC', 'Menyimpan & menyinkronkan seluruh konten landing page ke Google Spreadsheet');
      showToast(res?.message || 'Konten Landing Page berhasil disimpan & disinkronkan ke Google Spreadsheet!', 'success');
      return true;
    } catch (err: any) {
      const errMsg = err?.message || 'Gagal menyinkronkan ke Google Spreadsheet.';
      showToast(errMsg, 'error');
      return false;
    } finally {
      isPushingRef.current = false;
      setIsSyncingGas(false);
    }
  }, [
    config,
    landingContent,
    users,
    pembinaList,
    anggotaList,
    reguList,
    programList,
    jadwalList,
    materiList,
    presensiList,
    pencapaianSKUList,
    pencapaianSKKList,
    kegiatanList,
    inventarisList,
    keuanganList,
    prestasiList,
    dokumentasiList,
    suratList,
    logs,
    handleAddLog,
    showToast,
  ]);

  // Handler to update GAS Web App URL from any view
  const handleUpdateGasWebAppUrl = useCallback((newUrl: string) => {
    const trimmed = (newUrl || '').trim();
    setConfig(prev => {
      const next = { ...prev, gasWebAppUrl: trimmed, googleSheetWebAppUrl: trimmed };
      localStorage.setItem('pramuka_config', JSON.stringify(next));
      return next;
    });
    markDirty('config');
    handleAddLog('Pengaturan', 'Update URL Web App GAS', 'CONFIG', `Memperbarui URL Web App GAS ke: ${trimmed}`);
    showToast('URL Google Apps Script berhasil diperbarui & disimpan!', 'success');
  }, [handleAddLog, markDirty, showToast]);

  // Handler to explicitly trigger creation of 4 Landing Page Sheets in Google Spreadsheet
  const handleSetupLandingSheets = useCallback(async (customUrl?: string): Promise<boolean> => {
    const url = (customUrl || config.gasWebAppUrl || '').trim();
    if (!url || !GasService.isValidGasUrl(url)) {
      showToast('URL Google Apps Script belum valid. Masukkan URL Web App resmi berakhiran /exec.', 'warning');
      return false;
    }

    if (customUrl && customUrl !== config.gasWebAppUrl) {
      handleUpdateGasWebAppUrl(customUrl);
    }

    setIsSyncingGas(true);
    try {
      const res = await GasService.setupLandingSheets(
        url,
        landingContent,
        config.googleSpreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4'
      );
      const syncTimestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setConfig(prev => ({ ...prev, lastSyncTime: syncTimestamp }));
      handleAddLog('LandingPage', 'Inisialisasi 4 Sheet Landing', 'GAS_SETUP', 'Membuat/memperbarui 4 Sheet Landing Page (LANDING_IDENTITAS, LANDING_GALERI, LANDING_KARAKTER, LANDING_REGU_PEMBINA) di Google Spreadsheet');
      showToast(res?.message || '4 Sheet Landing Page (LANDING_IDENTITAS, LANDING_GALERI, LANDING_KARAKTER, LANDING_REGU_PEMBINA) berhasil dibuat dan disinkronkan ke Google Spreadsheet!', 'success');
      return true;
    } catch (err: any) {
      const errMsg = err?.message || 'Gagal membuat 4 sheet di Google Spreadsheet.';
      showToast(errMsg, 'error');
      throw err;
    } finally {
      setIsSyncingGas(false);
    }
  }, [config.gasWebAppUrl, config.googleSpreadsheetId, landingContent, handleAddLog, handleUpdateGasWebAppUrl, showToast]);

  // Debounced Auto-Push: Setiap perubahan/pengisian data oleh Admin/Pembina/Petugas otomatis disimpan ke Google Spreadsheet
  useEffect(() => {
    if (pushRevision === 0) return;

    const timer = setTimeout(async () => {
      if (isPushingRef.current) return;
      const batchKeys = Array.from(dirtySlicesRef.current) as string[];
      if (batchKeys.length === 0) return;

      const snap = latestDataRef.current;
      const url = (snap.config.gasWebAppUrl || DEFAULT_GAS_URL || '').trim();
      if (!url || !GasService.isValidGasUrl(url)) return;

      dirtySlicesRef.current.clear();
      isPushingRef.current = true;
      setIsAutoSaving(true);

      try {
        const payload: FullDatabasePayload = {
          spreadsheetId: snap.config.googleSpreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4',
          config: snap.config,
          users: snap.users,
          pembina: snap.pembinaList,
          anggota: snap.anggotaList,
          regu: snap.reguList,
          programKerja: snap.programList,
          jadwalLatihan: snap.jadwalList,
          materiLatihan: snap.materiList,
          presensi: snap.presensiList,
          pencapaianSKU: snap.pencapaianSKUList,
          pencapaianSKK: snap.pencapaianSKKList,
          kegiatan: snap.kegiatanList,
          inventaris: snap.inventarisList,
          keuangan: snap.keuanganList,
          prestasi: snap.prestasiList,
          dokumentasi: snap.dokumentasiList,
          suratMenyurat: snap.suratList,
          logAktivitas: snap.logs,
          landingContent: snap.landingContent,
        };

        const res = await GasService.pushChanges(url, batchKeys, payload);
        const syncTimestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        lastPushCompleteAtRef.current = Date.now();
        setLastLiveSyncTime(syncTimestamp);
        setConfig(prev => {
          const updated = { ...prev, lastSyncTime: syncTimestamp };
          localStorage.setItem('pramuka_config', JSON.stringify(updated));
          return updated;
        });

        if (res.warning) {
          showToast(res.warning, 'warning');
        } else {
          showToast('Perubahan otomatis tersimpan ke Google Spreadsheet.', 'success');
        }
      } catch (err: any) {
        // Kembalikan key yang gagal ke antrean agar tidak hilang
        batchKeys.forEach(k => dirtySlicesRef.current.add(k));
        showToast(err?.message || 'Gagal menyimpan otomatis ke Google Spreadsheet.', 'error');
      } finally {
        isPushingRef.current = false;
        setIsAutoSaving(false);
        lastPushCompleteAtRef.current = Date.now();
        if (dirtySlicesRef.current.size > 0) {
          setPushRevision(r => r + 1);
        }
      }
    }, 1100);

    return () => clearTimeout(timer);
  }, [pushRevision, showToast]);

  // Guard agar pengguna tidak menutup tab saat penyimpanan otomatis ke Spreadsheet sedang berjalan
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isPushingRef.current || dirtySlicesRef.current.size > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Trigger 1: Tarik seluruh data terbaru dari Spreadsheet segera saat aplikasi dibuka
  useEffect(() => {
    handlePullFromGas(true).catch(() => {});
  }, [handlePullFromGas]);

  // Trigger 2: Sinkronisasi otomatis berkala setiap 15 detik saat halaman aktif agar perubahan Spreadsheet langsung tampil
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        handlePullFromGas(true).catch(() => {});
      }
    }, 15000);

    return () => clearInterval(timer);
  }, [handlePullFromGas]);

  // Trigger 3: Sinkronisasi instan saat berpindah kembali ke tab/jendela aplikasi (misalnya setelah mengedit Google Spreadsheet)
  useEffect(() => {
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        handlePullFromGas(true).catch(() => {});
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [handlePullFromGas]);

  // Role Switcher for easy testing
  const handleSwitchRole = (newRole: UserRole) => {
    const matchingUser = users.find(u => u.role === newRole) || {
      id: `USR-${Date.now()}`,
      username: newRole.toLowerCase(),
      nama: `Kak ${newRole} (Simulasi)`,
      role: newRole,
      status: 'Aktif',
      terakhirLogin: 'Baru saja',
    };
    setCurrentUser(matchingUser);
    showToast(`Beralih ke peran: ${newRole}`, 'info');
  };

  const handleLogout = () => {
    localStorage.removeItem('pramuka_logged_in');
    setIsAuthenticated(false);
    setIsViewingLanding(true);
    showToast('Anda telah keluar dari sesi administrasi.', 'info');
  };

  const handleNavigateToPresensi = (jadwal: JadwalLatihan) => {
    setSelectedJadwalForPresensi(jadwal);
    setActiveTab('presensi');
  };

  const currentRole = currentUser?.role || 'ADMIN';

  const dataStats = {
    anggota: anggotaList.length,
    pembina: pembinaList.length,
    regu: reguList.length,
    proker: programList.length,
    jadwal: jadwalList.length,
    materi: materiList.length,
    presensi: presensiList.length,
    sku: pencapaianSKUList.length,
    skk: pencapaianSKKList.length,
    kegiatan: kegiatanList.length,
    inventaris: inventarisList.length,
    keuangan: keuanganList.length,
    prestasi: prestasiList.length,
    dokumentasi: dokumentasiList.length,
    surat: suratList.length,
    users: users.length,
  };

  if (isViewingLanding || !isAuthenticated) {
    return (
      <LandingAndLoginPortal
        config={config}
        landingContent={landingContent}
        users={users}
        isAuthenticated={isAuthenticated}
        onLoginSuccess={(loggedInUser) => {
          setCurrentUser(loggedInUser);
          setIsAuthenticated(true);
          localStorage.setItem('pramuka_logged_in', 'true');
          setIsViewingLanding(false);
          handlePullFromGas(true).catch(() => {});
          showToast(`Selamat datang kembali, ${loggedInUser.nama}! (${loggedInUser.role})`, 'success');
        }}
        onContinueToDashboard={() => {
          if (!isAuthenticated) return;
          setIsViewingLanding(false);
          handlePullFromGas(true).catch(() => {});
        }}
        isSyncingGas={isSyncingGas}
        isLiveSyncingGas={isLiveSyncingGas}
        lastLiveSyncTime={lastLiveSyncTime}
        onRefreshLiveSync={() => handlePullFromGas(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        config={config}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        onLogout={handleLogout}
        onOpenLandingPage={() => setIsViewingLanding(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-72">
        {/* Top Header */}
        <Header
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          activeTab={activeTab}
          currentUser={currentUser}
          config={config}
          onSwitchRole={handleSwitchRole}
          onQuickNavigate={setActiveTab}
          onSyncGas={() => handlePullFromGas(false)}
          isSyncingGas={isSyncingGas || isAutoSaving}
          isAutoSaving={isAutoSaving}
          onOpenLandingPage={() => setIsViewingLanding(true)}
        />

        {/* Dynamic View Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              config={config}
              anggota={anggotaList}
              regu={reguList}
              pembina={pembinaList}
              presensi={presensiList}
              kegiatan={kegiatanList}
              inventaris={inventarisList}
              keuangan={keuanganList}
              prestasi={prestasiList}
              pencapaianSKU={pencapaianSKUList}
              pencapaianSKK={pencapaianSKKList}
              jadwalLatihan={jadwalList}
              logs={logs}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'pengaturan-landing' && (
            <PengaturanLandingView
              content={landingContent}
              onSaveContent={handleSaveLandingContent}
              onSyncToSpreadsheet={handleSyncLandingToGas}
              onPullFromSpreadsheet={() => handlePullFromGas(false)}
              onSetupLandingSheets={handleSetupLandingSheets}
              isSyncingSpreadsheet={isSyncingGas}
              gasWebAppUrl={config.gasWebAppUrl}
              onUpdateGasWebAppUrl={handleUpdateGasWebAppUrl}
              spreadsheetId={config.googleSpreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4'}
              spreadsheetUrl={config.spreadsheetUrl || 'https://docs.google.com/spreadsheets/d/1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4/edit'}
              lastSyncTime={config.lastSyncTime}
              currentUserRole={currentRole}
              onPreviewLanding={() => setIsViewingLanding(true)}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'pembina' && (
            <PembinaView
              pembinaList={pembinaList}
              onSave={handleSavePembinaList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'anggota' && (
            <AnggotaView
              anggotaList={anggotaList}
              reguList={reguList}
              config={config}
              onSave={handleSaveAnggotaList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'regu' && (
            <ReguView
              reguList={reguList}
              anggotaList={anggotaList}
              onSaveRegu={handleSaveReguList}
              onSaveAnggota={handleSaveAnggotaList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'program-kerja' && (
            <ProgramKerjaView
              programList={programList}
              onSave={handleSaveProgramList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'jadwal-latihan' && (
            <JadwalLatihanView
              jadwalList={jadwalList}
              pembinaList={pembinaList}
              onSave={handleSaveJadwalList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
              onNavigateToPresensi={handleNavigateToPresensi}
            />
          )}

          {activeTab === 'materi-latihan' && (
            <MateriLatihanView
              materiList={materiList}
              onSave={handleSaveMateriList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'presensi' && (
            <PresensiView
              presensiList={presensiList}
              anggotaList={anggotaList}
              jadwalList={jadwalList}
              reguList={reguList}
              onSavePresensi={handleSavePresensiList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
              selectedJadwal={selectedJadwalForPresensi}
            />
          )}

          {activeTab === 'sku' && (
            <SKUView
              skuItems={skuItems}
              pencapaianList={pencapaianSKUList}
              anggotaList={anggotaList}
              pembinaList={pembinaList}
              onSavePencapaian={handleSavePencapaianSKUList}
              onSaveAnggota={handleSaveAnggotaList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'skk' && (
            <SKKView
              skkItems={skkItems}
              pencapaianList={pencapaianSKKList}
              anggotaList={anggotaList}
              pembinaList={pembinaList}
              onSavePencapaian={handleSavePencapaianSKKList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'kegiatan' && (
            <KegiatanView
              kegiatanList={kegiatanList}
              onSave={handleSaveKegiatanList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'inventaris' && (
            <InventarisView
              inventarisList={inventarisList}
              onSave={handleSaveInventarisList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'keuangan' && (
            <KeuanganView
              keuanganList={keuanganList}
              onSave={handleSaveKeuanganList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'prestasi' && (
            <PrestasiView
              prestasiList={prestasiList}
              onSave={handleSavePrestasiList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'dokumentasi' && (
            <DokumentasiView
              dokumentasiList={dokumentasiList}
              onSave={handleSaveDokumentasiList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'surat-menyurat' && (
            <SuratMenyuratView
              suratList={suratList}
              pembinaList={pembinaList}
              anggotaList={anggotaList}
              config={config}
              onSave={handleSaveSuratList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'laporan' && (
            <LaporanView
              config={config}
              anggotaList={anggotaList}
              pembinaList={pembinaList}
              reguList={reguList}
              prokerList={programList}
              jadwalList={jadwalList}
              presensiList={presensiList}
              pencapaianSKU={pencapaianSKUList}
              pencapaianSKK={pencapaianSKKList}
              kegiatanList={kegiatanList}
              inventarisList={inventarisList}
              keuanganList={keuanganList}
              prestasiList={prestasiList}
            />
          )}

          {activeTab === 'gas-guide' && <GasDeploymentGuideView />}

          {activeTab === 'pengaturan' && (
            <PengaturanView
              config={config}
              onSaveConfig={handleSaveConfig}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
              onPullFromGas={(url) => handlePullFromGas(url || false)}
              onPushToGas={(url) => handlePushToGas(url || false)}
              isSyncingGas={isSyncingGas || isAutoSaving}
              dataStats={dataStats}
              onNavigateToTab={setActiveTab}
            />
          )}

          {activeTab === 'manajemen-user' && (
            <ManajemenUserView
              users={users}
              onSaveUsers={handleSaveUsers}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'log-aktivitas' && (
            <LogAktivitasView
              logs={logs}
              onClearLogs={() => setLogs([])}
              currentUserRole={currentRole}
            />
          )}
        </main>
      </div>

      {/* Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={setCurrentUser}
        users={users}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <MainApp />
    </ToastProvider>
  );
}
