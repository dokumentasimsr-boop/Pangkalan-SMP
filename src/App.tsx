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
  const [isLiveSyncingGas, setIsLiveSyncingGas] = useState(false);
  const [lastLiveSyncTime, setLastLiveSyncTime] = useState<string>(() => {
    return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  });
  const hasAutoPulled = useRef(false);
  const autoSyncLock = useRef(false);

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

  const handleSaveLandingContent = (updated: LandingPageContent) => {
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
  };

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

  // Bidirectional Synchronization Handler: PULL from Google Sheets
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

    setIsSyncingGas(true);
    try {
      const pulled = await GasService.pullFullDatabase(url);
      let updatedCount = 0;

      if (pulled.anggota !== undefined) {
        setAnggotaList(pulled.anggota);
        updatedCount += pulled.anggota.length;
      }
      if (pulled.pembina !== undefined) {
        setPembinaList(pulled.pembina);
        updatedCount += pulled.pembina.length;
      }
      if (pulled.regu !== undefined) {
        setReguList(pulled.regu);
        updatedCount += pulled.regu.length;
      }
      if (pulled.programKerja !== undefined) {
        setProgramList(pulled.programKerja);
        updatedCount += pulled.programKerja.length;
      }
      if (pulled.jadwalLatihan !== undefined) {
        setJadwalList(pulled.jadwalLatihan);
        updatedCount += pulled.jadwalLatihan.length;
      }
      if (pulled.materiLatihan !== undefined) {
        setMateriList(pulled.materiLatihan);
        updatedCount += pulled.materiLatihan.length;
      }
      if (pulled.presensi !== undefined) {
        setPresensiList(pulled.presensi);
        updatedCount += pulled.presensi.length;
      }
      if (pulled.pencapaianSKU !== undefined) {
        setPencapaianSKUList(pulled.pencapaianSKU);
        updatedCount += pulled.pencapaianSKU.length;
      }
      if (pulled.pencapaianSKK !== undefined) {
        setPencapaianSKKList(pulled.pencapaianSKK);
        updatedCount += pulled.pencapaianSKK.length;
      }
      if (pulled.kegiatan !== undefined) {
        setKegiatanList(pulled.kegiatan);
        updatedCount += pulled.kegiatan.length;
      }
      if (pulled.inventaris !== undefined) {
        setInventarisList(pulled.inventaris);
        updatedCount += pulled.inventaris.length;
      }
      if (pulled.keuangan !== undefined) {
        setKeuanganList(pulled.keuangan);
        updatedCount += pulled.keuangan.length;
      }
      if (pulled.prestasi !== undefined) {
        setPrestasiList(pulled.prestasi);
        updatedCount += pulled.prestasi.length;
      }
      if (pulled.dokumentasi !== undefined) {
        setDokumentasiList(pulled.dokumentasi);
        updatedCount += pulled.dokumentasi.length;
      }
      if (pulled.suratMenyurat !== undefined) {
        setSuratList(pulled.suratMenyurat);
        updatedCount += pulled.suratMenyurat.length;
      }
      if (pulled.users !== undefined && pulled.users.length > 0) {
        setUsers(pulled.users);
      }

      const syncTimestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      if (pulled.config && Object.keys(pulled.config).length > 0) {
        setConfig(prev => {
          const nextConfig = { ...prev, ...pulled.config, lastSyncTime: syncTimestamp };
          localStorage.setItem('pramuka_config', JSON.stringify(nextConfig));
          return nextConfig;
        });
      } else {
        setConfig(prev => {
          const nextConfig = { ...prev, lastSyncTime: syncTimestamp };
          localStorage.setItem('pramuka_config', JSON.stringify(nextConfig));
          return nextConfig;
        });
      }

      // Synchronize pulled spreadsheet data to Landing Page
      setLandingContent(prev => {
        const nextIdentitas = {
          ...prev.identitas,
          ...(pulled.config ? {
            namaPangkalan: pulled.config.namaPangkalan || prev.identitas.namaPangkalan,
            namaSekolah: pulled.config.namaSekolah || prev.identitas.namaSekolah,
            nomorGudepPutra: pulled.config.nomorGudepPa || pulled.config.nomorGudepPutra || prev.identitas.nomorGudepPutra,
            nomorGudepPutri: pulled.config.nomorGudepPi || pulled.config.nomorGudepPutri || prev.identitas.nomorGudepPutri,
            kwarran: pulled.config.kwarran || prev.identitas.kwarran,
            kwarcab: pulled.config.kwarcab || prev.identitas.kwarcab,
            kwarda: pulled.config.kwarda || prev.identitas.kwarda,
            alamat: pulled.config.alamat || prev.identitas.alamat,
            telepon: pulled.config.telepon || prev.identitas.telepon,
            email: pulled.config.email || prev.identitas.email,
            website: pulled.config.website || prev.identitas.website,
            kaMabigus: pulled.config.kaMabigus || prev.identitas.kaMabigus,
            kaGudepPa: pulled.config.kaGudepPa || prev.identitas.kaGudepPa,
            kaGudepPi: pulled.config.kaGudepPi || prev.identitas.kaGudepPi,
            namaPembinaPutra: pulled.config.namaPembinaPutra || prev.identitas.namaPembinaPutra,
            namaPembinaPutri: pulled.config.namaPembinaPutri || prev.identitas.namaPembinaPutri,
            tahunPelajaran: pulled.config.tahunPelajaran || prev.identitas.tahunPelajaran,
          } : {}),
        };

        // Sync Pembina & Regu from spreadsheet to Landing Page if available
        let nextPembinaList = prev.reguDanPembina.pembinaList;
        if (pulled.pembina && pulled.pembina.length > 0) {
          nextPembinaList = pulled.pembina.map((p, idx) => {
            const existing = prev.reguDanPembina.pembinaList.find(x => x.id === p.id || x.nama.toLowerCase().includes(p.nama.toLowerCase()));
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

        let nextReguPutra = prev.reguDanPembina.reguPutra;
        let nextReguPutri = prev.reguDanPembina.reguPutri;
        if (pulled.regu && pulled.regu.length > 0) {
          const paRegus = pulled.regu.filter(r => r.kategori === 'Putra');
          const piRegus = pulled.regu.filter(r => r.kategori === 'Putri');

          if (paRegus.length > 0) {
            nextReguPutra = paRegus.map((r, idx) => {
              const existing = prev.reguDanPembina.reguPutra.find(x => x.id === r.id || x.nama.toLowerCase() === r.namaRegu.toLowerCase());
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
              const existing = prev.reguDanPembina.reguPutri.find(x => x.id === r.id || x.nama.toLowerCase() === r.namaRegu.toLowerCase());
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
          ...prev.reguDanPembina,
          noGudepPutra: pulled.config?.nomorGudepPa || pulled.config?.nomorGudepPutra || nextIdentitas.nomorGudepPutra || '14.213',
          noGudepPutri: pulled.config?.nomorGudepPi || pulled.config?.nomorGudepPutri || nextIdentitas.nomorGudepPutri || '14.214',
          reguPutra: nextReguPutra,
          reguPutri: nextReguPutri,
          pembinaList: nextPembinaList,
        };

        // Sync Kegiatan from spreadsheet to Galeri & Liputan Kegiatan
        let nextGaleriKegiatan = prev.galeriKegiatan;
        if (pulled.kegiatan && pulled.kegiatan.length > 0) {
          const currentList = [...prev.galeriKegiatan];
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

        const nextContent: LandingPageContent = {
          ...prev,
          ...(pulled.landingContent ? pulled.landingContent : {}),
          identitas: nextIdentitas,
          galeriKegiatan: nextGaleriKegiatan,
          reguDanPembina: nextReguDanPembina,
        };

        localStorage.setItem('pramuka_landing_content', JSON.stringify(nextContent));
        return nextContent;
      });

      const msg = `Berhasil menarik ${updatedCount} baris data dan konfigurasi identitas dari Google Spreadsheet! Halaman Landing otomatis terbarui.`;
      if (!isSilent) {
        showToast(msg, 'success');
      }
      return { success: true, message: msg };
    } catch (err: any) {
      const errMsg = err?.message || 'Gagal menarik data dari Google Spreadsheet.';
      if (!isSilent) {
        showToast(errMsg, 'error');
      }
      return { success: false, message: errMsg };
    } finally {
      setIsSyncingGas(false);
    }
  }, [config.gasWebAppUrl, showToast]);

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
      const syncTimestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setConfig(prev => ({ ...prev, lastSyncTime: syncTimestamp }));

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
    const url = (config.gasWebAppUrl || '').trim();
    if (!url || !GasService.isValidGasUrl(url)) {
      showToast('URL Google Apps Script belum valid. Periksa di Pengaturan Gudep.', 'warning');
      return false;
    }

    setIsSyncingGas(true);
    try {
      handleSaveLandingContent(targetContent);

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
      const syncTimestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setConfig(prev => ({ ...prev, ...targetConfig, lastSyncTime: syncTimestamp }));
      handleAddLog('LandingPage', 'Sync ke Spreadsheet', 'GAS_SYNC', 'Menyimpan & menyinkronkan seluruh konten landing page ke Google Spreadsheet');
      showToast(res?.message || 'Konten Landing Page berhasil disimpan & disinkronkan ke Google Spreadsheet!', 'success');
      return true;
    } catch (err: any) {
      const errMsg = err?.message || 'Gagal menyinkronkan ke Google Spreadsheet.';
      showToast(errMsg, 'error');
      return false;
    } finally {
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
    handleAddLog('Pengaturan', 'Update URL Web App GAS', 'CONFIG', `Memperbarui URL Web App GAS ke: ${trimmed}`);
    showToast('URL Google Apps Script berhasil diperbarui & disimpan!', 'success');
  }, [handleAddLog, showToast]);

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

  // Initial Auto-Sync on App Startup if valid URL configured
  useEffect(() => {
    if (
      !hasAutoPulled.current &&
      config.gasWebAppUrl &&
      GasService.isValidGasUrl(config.gasWebAppUrl) &&
      config.autoSyncOnStart !== false
    ) {
      hasAutoPulled.current = true;
      handlePullFromGas(true).catch(() => {
        // Silently handled on startup
      });
    }
  }, [config.gasWebAppUrl, config.autoSyncOnStart, handlePullFromGas]);

  // Real-Time Background Synchronization: Automatically pulls fresh spreadsheet data for Landing Page
  const performSilentLandingSync = useCallback(async (isManualTrigger = false) => {
    if (autoSyncLock.current) return;
    autoSyncLock.current = true;
    setIsLiveSyncingGas(true);

    try {
      const targetSpreadsheetId = config.googleSpreadsheetId || '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4';
      const result = await GasService.pullLandingDirectFromSheets(targetSpreadsheetId, landingContent);

      if (result.success) {
        setLastLiveSyncTime(result.timestamp);

        if (result.hasChanged) {
          // Spreadsheet content has changed! Update landingContent seamlessly
          setLandingContent(result.landingContent);
          localStorage.setItem('pramuka_landing_content', JSON.stringify(result.landingContent));

          // Also update config if any parameters were modified
          if (result.configUpdates && Object.keys(result.configUpdates).length > 0) {
            setConfig(prev => {
              const updatedConfig = {
                ...prev,
                ...result.configUpdates,
                lastSyncTime: result.timestamp,
              };
              localStorage.setItem('pramuka_config', JSON.stringify(updatedConfig));
              return updatedConfig;
            });
          }

          showToast('✨ Konten Landing Page otomatis diperbarui langsung dari Google Spreadsheet!', 'success');
        } else if (isManualTrigger) {
          showToast('Konten Landing Page sudah yang paling mutakhir sesuai Google Spreadsheet.', 'info');
        }
      }
    } catch (err) {
      // Silent error: do not disrupt the visitor/user
      console.warn('Background auto-sync warning:', err);
    } finally {
      setIsLiveSyncingGas(false);
      autoSyncLock.current = false;
    }
  }, [config.googleSpreadsheetId, landingContent, showToast]);

  // Trigger 1: Initial silent sync on mount
  useEffect(() => {
    performSilentLandingSync();
  }, [performSilentLandingSync]);

  // Trigger 2: Periodic background poller every 20 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        performSilentLandingSync();
      }
    }, 20000);

    return () => clearInterval(timer);
  }, [performSilentLandingSync]);

  // Trigger 3: Instant sync on Tab/Window Focus (e.g. when user switches back from Google Spreadsheet tab)
  useEffect(() => {
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        performSilentLandingSync();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [performSilentLandingSync]);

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
          showToast(`Selamat datang kembali, ${loggedInUser.nama}! (${loggedInUser.role})`, 'success');
        }}
        onContinueToDashboard={() => {
          if (!isAuthenticated) return;
          setIsViewingLanding(false);
        }}
        isSyncingGas={isSyncingGas}
        isLiveSyncingGas={isLiveSyncingGas}
        lastLiveSyncTime={lastLiveSyncTime}
        onRefreshLiveSync={() => performSilentLandingSync(true)}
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
          isSyncingGas={isSyncingGas}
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
              onSave={setPembinaList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'anggota' && (
            <AnggotaView
              anggotaList={anggotaList}
              reguList={reguList}
              config={config}
              onSave={setAnggotaList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'regu' && (
            <ReguView
              reguList={reguList}
              anggotaList={anggotaList}
              onSaveRegu={setReguList}
              onSaveAnggota={setAnggotaList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'program-kerja' && (
            <ProgramKerjaView
              programList={programList}
              onSave={setProgramList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'jadwal-latihan' && (
            <JadwalLatihanView
              jadwalList={jadwalList}
              pembinaList={pembinaList}
              onSave={setJadwalList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
              onNavigateToPresensi={handleNavigateToPresensi}
            />
          )}

          {activeTab === 'materi-latihan' && (
            <MateriLatihanView
              materiList={materiList}
              onSave={setMateriList}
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
              onSavePresensi={setPresensiList}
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
              onSavePencapaian={setPencapaianSKUList}
              onSaveAnggota={setAnggotaList}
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
              onSavePencapaian={setPencapaianSKKList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'kegiatan' && (
            <KegiatanView
              kegiatanList={kegiatanList}
              onSave={setKegiatanList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'inventaris' && (
            <InventarisView
              inventarisList={inventarisList}
              onSave={setInventarisList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'keuangan' && (
            <KeuanganView
              keuanganList={keuanganList}
              onSave={setKeuanganList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'prestasi' && (
            <PrestasiView
              prestasiList={prestasiList}
              onSave={setPrestasiList}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'dokumentasi' && (
            <DokumentasiView
              dokumentasiList={dokumentasiList}
              onSave={setDokumentasiList}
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
              onSave={setSuratList}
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
              onSaveConfig={setConfig}
              currentUserRole={currentRole}
              onAddLog={handleAddLog}
              onPullFromGas={(url) => handlePullFromGas(url || false)}
              onPushToGas={(url) => handlePushToGas(url || false)}
              isSyncingGas={isSyncingGas}
              dataStats={dataStats}
              onNavigateToTab={setActiveTab}
            />
          )}

          {activeTab === 'manajemen-user' && (
            <ManajemenUserView
              users={users}
              onSaveUsers={setUsers}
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
