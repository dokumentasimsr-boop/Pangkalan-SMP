import React, { useState, useRef } from 'react';
import {
  Globe,
  Save,
  RotateCcw,
  Eye,
  Plus,
  Trash2,
  Edit2,
  Image as ImageIcon,
  Upload,
  Sparkles,
  Award,
  Tent,
  Users,
  Building,
  Flag,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  BookOpen,
  Compass,
  Heart,
  Phone,
  Mail,
  X,
  Layers,
  Star,
  RefreshCw,
  CloudUpload,
  FileSpreadsheet,
  Check,
  Copy,
  Code,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react';
import { GasService } from '../services/gasService';
import {
  LandingPageContent,
  LandingKegiatanItem,
  LandingKarakterItem,
  LandingReguItem,
  LandingPembinaItem,
  UserRole,
} from '../types';
import { useToast } from './Toast';
import {
  defaultLandingContent,
  heroCampImg,
  pioneeringImg,
  upacaraImg,
} from '../data/initialLandingData';

interface PengaturanLandingViewProps {
  content: LandingPageContent;
  onSaveContent: (updated: LandingPageContent) => void;
  currentUserRole: UserRole;
  onPreviewLanding: () => void;
  onAddLog?: (modul: string, act: string, id: string, note: string) => void;
  isSyncingSpreadsheet?: boolean;
  onSyncToSpreadsheet?: (updatedContent: LandingPageContent, customUrl?: string) => Promise<boolean>;
  onPullFromSpreadsheet?: () => Promise<boolean>;
  onSetupLandingSheets?: (customUrl?: string) => Promise<boolean>;
  lastSyncTime?: string;
  gasWebAppUrl?: string;
  onUpdateGasWebAppUrl?: (newUrl: string) => void;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
}

export const PengaturanLandingView: React.FC<PengaturanLandingViewProps> = ({
  content,
  onSaveContent,
  currentUserRole,
  onPreviewLanding,
  onAddLog,
  isSyncingSpreadsheet = false,
  onSyncToSpreadsheet,
  onPullFromSpreadsheet,
  onSetupLandingSheets,
  lastSyncTime,
  gasWebAppUrl,
  onUpdateGasWebAppUrl,
  spreadsheetId = '1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4',
  spreadsheetUrl = 'https://docs.google.com/spreadsheets/d/1Y-AWGJ_aQxreJll1U3UykEWX0_E2fxMb3S7GwSGWAM4/edit',
}) => {
  const { showToast } = useToast();
  const [formData, setFormData] = useState<LandingPageContent>(content);
  const [activeSubTab, setActiveSubTab] = useState<'identitas' | 'galeri' | 'karakter' | 'regu-pembina'>('identitas');

  // GAS Web App URL state
  const [inputGasUrl, setInputGasUrl] = useState(gasWebAppUrl || '');
  const [isEditingGasUrl, setIsEditingGasUrl] = useState(false);
  const [isTestingGas, setIsTestingGas] = useState(false);

  // Sync prop changes
  React.useEffect(() => {
    if (gasWebAppUrl) {
      setInputGasUrl(gasWebAppUrl);
    }
  }, [gasWebAppUrl]);

  const isDefaultGasUrl = (inputGasUrl || gasWebAppUrl || '').includes('AKfycby-8H2ZkmqDGumaaYQQmOgdTMdC2n_C0sWmZ22VHHONSy3S0CA-2UCCmzDnPxgrob2f');

  // Modal States for Add/Edit
  const [isKegiatanModalOpen, setIsKegiatanModalOpen] = useState(false);
  const [editingKegiatan, setEditingKegiatan] = useState<LandingKegiatanItem | null>(null);

  const [isKarakterModalOpen, setIsKarakterModalOpen] = useState(false);
  const [editingKarakter, setEditingKarakter] = useState<LandingKarakterItem | null>(null);

  const [isReguModalOpen, setIsReguModalOpen] = useState(false);
  const [editingRegu, setEditingRegu] = useState<LandingReguItem | null>(null);
  const [reguGenderTarget, setReguGenderTarget] = useState<'Pa' | 'Pi'>('Pa');

  const [isPembinaModalOpen, setIsPembinaModalOpen] = useState(false);
  const [editingPembina, setEditingPembina] = useState<LandingPembinaItem | null>(null);

  // Hidden File input ref for uploading custom images
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileTargetCallback, setFileTargetCallback] = useState<((dataUrl: string) => void) | null>(null);

  const handleTriggerUpload = (onLoaded: (dataUrl: string) => void) => {
    setFileTargetCallback(() => onLoaded);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Harap pilih file gambar (JPG, PNG, WebP).', 'warning');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran gambar maksimal 5MB.', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl && fileTargetCallback) {
        fileTargetCallback(dataUrl);
        showToast('Gambar berhasil diunggah!', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const [isSavingAndSyncing, setIsSavingAndSyncing] = useState(false);
  const [isSettingUpSheets, setIsSettingUpSheets] = useState(false);
  const [isSheetGuideModalOpen, setIsSheetGuideModalOpen] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [outdatedNotice, setOutdatedNotice] = useState(false);
  const [sheetPresence, setSheetPresence] = useState<{
    identitas: boolean;
    galeri: boolean;
    karakter: boolean;
    reguPembina: boolean;
    allPresent: boolean;
    missingIdentitasBadges?: boolean;
  } | null>(null);
  const [isCheckingPresence, setIsCheckingPresence] = useState(false);

  // Auto-sync local form data if content prop updates (e.g. from Google Sheets background pull)
  React.useEffect(() => {
    setFormData(content);
  }, [content]);

  const handleCheckPresence = React.useCallback(async (silent = false) => {
    setIsCheckingPresence(true);
    try {
      const res = await GasService.checkLandingSheetsStatus(spreadsheetId);
      setSheetPresence(res);
      if (!silent) {
        if (res.allPresent) {
          showToast('Luar biasa! Seluruh 4 sheet Landing Page sudah aktif di Google Spreadsheet.', 'success');
        } else {
          const missing: string[] = [];
          if (!res.identitas) missing.push('LANDING_IDENTITAS');
          if (!res.galeri) missing.push('LANDING_GALERI');
          if (!res.karakter) missing.push('LANDING_KARAKTER');
          if (!res.reguPembina) missing.push('LANDING_REGU_PEMBINA');
          showToast(`Perhatian: ${missing.length} dari 4 sheet belum ada di spreadsheet (${missing.join(', ')}).`, 'warning');
        }
      }
      return res;
    } catch {
      return null;
    } finally {
      setIsCheckingPresence(false);
    }
  }, [spreadsheetId, showToast]);

  // Initial check on mount
  React.useEffect(() => {
    handleCheckPresence(true);
  }, [handleCheckPresence]);

  const handleTestGasUrl = async (urlOverride?: string) => {
    const target = (urlOverride || inputGasUrl || gasWebAppUrl || '').trim();
    if (!target || !GasService.isValidGasUrl(target)) {
      showToast('Format URL Web App Google Apps Script tidak valid. Masukkan URL berakhiran /exec.', 'warning');
      return false;
    }
    setIsTestingGas(true);
    try {
      const res = await GasService.testConnection(target);
      if (res.success) {
        showToast(res.message, 'success');
      } else {
        showToast(res.message, 'warning');
      }
      return res.success;
    } catch (err: any) {
      showToast(err?.message || 'Gagal terhubung ke Web App Apps Script.', 'error');
      return false;
    } finally {
      setIsTestingGas(false);
    }
  };

  const handleSaveGasUrl = (urlToSave?: string) => {
    const target = (urlToSave || inputGasUrl || '').trim();
    if (!target || !GasService.isValidGasUrl(target)) {
      showToast('Format URL Web App tidak valid (harus diawali https://script.google.com/macros/s/ dan berakhiran /exec).', 'warning');
      return;
    }
    if (onUpdateGasWebAppUrl) {
      onUpdateGasWebAppUrl(target);
    }
    setIsEditingGasUrl(false);
    showToast('URL Web App Google Apps Script berhasil diperbarui!', 'success');
  };

  const handleSetupSheets = async (customUrlOverride?: string) => {
    setIsSettingUpSheets(true);
    setOutdatedNotice(false);
    const targetUrl = (customUrlOverride || inputGasUrl || gasWebAppUrl || '').trim();
    try {
      if (targetUrl && onUpdateGasWebAppUrl && targetUrl !== gasWebAppUrl) {
        onUpdateGasWebAppUrl(targetUrl);
      }

      if (onSetupLandingSheets) {
        await onSetupLandingSheets(targetUrl);
      } else if (onSyncToSpreadsheet) {
        await onSyncToSpreadsheet(formData, targetUrl);
      }

      // Check real presence in the spreadsheet
      const status = await handleCheckPresence(true);
      if (status && (!status.allPresent || status.missingIdentitasBadges)) {
        setOutdatedNotice(true);
        setIsSheetGuideModalOpen(true);
        showToast('Web App Apps Script di Google masih perlu diperbarui agar baris lengkap (termasuk Kegiatan Akbar & Kurikulum SKU) tersinkron. Silakan ikuti panduan.', 'warning');
      } else {
        showToast('4 Sheet Landing Page (LANDING_IDENTITAS, LANDING_GALERI, LANDING_KARAKTER, LANDING_REGU_PEMBINA) berhasil dibuat dan disinkronkan ke Spreadsheet!', 'success');
      }
    } catch (err: any) {
      setOutdatedNotice(true);
      setIsSheetGuideModalOpen(true);
      showToast(err?.message || 'Gagal membuat 4 sheet di Google Spreadsheet.', 'error');
    } finally {
      setIsSettingUpSheets(false);
    }
  };

  const handleSaveAll = async (syncToSheet = false) => {
    onSaveContent(formData);
    if (onAddLog) {
      onAddLog('LandingPage', 'Update Pengaturan Landing', 'LANDING', 'Memperbarui konten landing page');
    }

    if (syncToSheet && onSyncToSpreadsheet) {
      setIsSavingAndSyncing(true);
      try {
        await onSyncToSpreadsheet(formData);
      } finally {
        setIsSavingAndSyncing(false);
      }
    } else {
      showToast('Seluruh perubahan halaman Landing Page berhasil disimpan!', 'success');
    }
  };

  const handleResetToDefault = () => {
    if (window.confirm('Apakah Anda yakin ingin mengembalikan seluruh konten Landing Page ke pengaturan standar SMP IT Albashiroh?')) {
      setFormData(defaultLandingContent);
      onSaveContent(defaultLandingContent);
      showToast('Konten Landing Page berhasil di-reset ke standar Albashiroh.', 'info');
    }
  };

  // Preset photos library for fast picking
  const presetPhotos = [
    { label: 'Perkemahan Mukhoyyam Pine Forest', url: heroCampImg, tag: 'Berkemah' },
    { label: 'Pioneering & Menara Isyarat', url: pioneeringImg, tag: 'Pioneering' },
    { label: 'Upacara Disiplin Pramuka SIT', url: upacaraImg, tag: 'Upacara' },
    { label: 'Tilawah & Ibadah Alam Terbuka', url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80', tag: 'Spiritual' },
    { label: 'Penjelajahan Alam Turen', url: 'https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=800&q=80', tag: 'Penjelajahan' },
    { label: 'Aksi Bakti Sosial Santri', url: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80', tag: 'Bakti Sosial' },
  ];

  return (
    <div className="space-y-6">
      {/* Hidden Global File Input for Images */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Top Header Card */}
      <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-600 to-amber-800 border border-amber-500/30 text-white flex items-center justify-center text-2xl shadow-lg shadow-amber-950/40">
              🌐
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  MANAJEMEN KONTEN PUBLIK
                </span>
                <span className="text-[10px] bg-emerald-950 text-emerald-400 font-semibold px-2 py-0.5 rounded-full border border-emerald-800/60">
                  Live Preview Ready
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Pengaturan Halaman Landing & Portal Pramuka SIT
              </h1>
              <p className="text-stone-400 text-xs sm:text-sm mt-0.5">
                Kelola identitas pangkalan, foto galeri liputan kegiatan, kode kehormatan, hingga data regu & pembina.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onPreviewLanding}
              className="px-4 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 hover:text-white rounded-xl text-xs font-bold border border-stone-700 transition-all flex items-center gap-2 shadow-sm"
              title="Buka tampilan landing page seperti yang dilihat santri dan wali murid"
            >
              <Eye className="w-4 h-4 text-amber-400" />
              <span>Lihat Halaman Landing</span>
            </button>

            <button
              type="button"
              onClick={handleResetToDefault}
              className="px-3.5 py-2.5 bg-stone-800/80 hover:bg-rose-950/50 hover:border-rose-700/60 text-stone-300 hover:text-rose-300 rounded-xl text-xs font-semibold border border-stone-700/80 transition-all flex items-center gap-1.5"
              title="Reset seluruh teks dan gambar ke format awal"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Default</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveAll(true)}
              disabled={isSyncingSpreadsheet || isSavingAndSyncing}
              className="px-5 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-amber-950/40 border border-amber-500/40 transition-all flex items-center gap-2"
              title="Simpan perubahan dan sinkronkan ke Google Spreadsheet"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingAndSyncing || isSyncingSpreadsheet ? 'Menyinkronkan...' : 'Simpan & Sinkronkan'}</span>
            </button>
          </div>
        </div>

        {/* Sub Navigation Tabs */}
        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-stone-800/80 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setActiveSubTab('identitas')}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all shrink-0 ${
              activeSubTab === 'identitas'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-950/50'
                : 'text-stone-400 hover:text-white hover:bg-stone-800/60'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Identitas Pangkalan & Hero</span>
          </button>

          <button
            onClick={() => setActiveSubTab('galeri')}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all shrink-0 ${
              activeSubTab === 'galeri'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-950/50'
                : 'text-stone-400 hover:text-white hover:bg-stone-800/60'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>Galeri & Liputan Kegiatan ({formData.galeriKegiatan.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('karakter')}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all shrink-0 ${
              activeSubTab === 'karakter'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-950/50'
                : 'text-stone-400 hover:text-white hover:bg-stone-800/60'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Kode Kehormatan & Karakter SIT</span>
          </button>

          <button
            onClick={() => setActiveSubTab('regu-pembina')}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all shrink-0 ${
              activeSubTab === 'regu-pembina'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-950/50'
                : 'text-stone-400 hover:text-white hover:bg-stone-800/60'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Data Regu & Pembina</span>
          </button>
        </div>
      </div>

      {/* Google Spreadsheet Two-Way Sync Banner */}
      <div className="bg-gradient-to-r from-emerald-950/70 via-stone-900 to-amber-950/50 border border-emerald-800/40 rounded-3xl p-5 shadow-xl relative overflow-hidden space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 shadow-inner">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  Sinkronisasi Google Spreadsheet (Dua Arah)
                </h3>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-600/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Tersinkronisasi 4 Sheet
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-1 max-w-2xl leading-relaxed">
                Setiap sub-tab pada menu ini <strong>tersinkronisasi secara otomatis</strong> dengan Google Spreadsheet. Apabila ada perubahan data, nama, atau foto langsung di spreadsheet Anda, tampilan halaman Landing Page akan langsung otomatis diperbarui secara real-time di background tanpa perlu menekan tombol manual!
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2.5 text-xs">
                <span className="font-mono text-[11px] text-amber-300 bg-stone-950/90 px-2.5 py-1 rounded-lg border border-amber-800/50 flex items-center gap-1.5 shadow-inner">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-stone-400">ID Sheet:</span>
                  <span className="font-bold tracking-wider">{spreadsheetId}</span>
                </span>

                <a
                  href={spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 text-amber-300 hover:text-white rounded-lg text-[11px] font-semibold border border-stone-700 transition-all flex items-center gap-1.5 shadow-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                  <span>Buka Spreadsheet Google &rarr;</span>
                </a>

                {/* Web App URL Indicator & Edit Toggle */}
                <div className="flex items-center gap-1.5 bg-stone-950/90 px-2.5 py-1 rounded-lg border border-stone-800 text-[11px]">
                  <Globe className="w-3.5 h-3.5 text-sky-400" />
                  <span className="text-stone-400">Web App:</span>
                  <span className={`font-mono truncate max-w-[140px] sm:max-w-[200px] ${isDefaultGasUrl ? 'text-amber-400 font-semibold' : 'text-emerald-300 font-bold'}`}>
                    {inputGasUrl ? inputGasUrl.slice(0, 32) + '...' : 'Belum diisi'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingGasUrl(prev => !prev)}
                    className="text-[10px] text-amber-400 hover:text-amber-300 underline font-semibold ml-1 cursor-pointer"
                  >
                    {isEditingGasUrl ? 'Tutup' : 'Ubah URL'}
                  </button>
                </div>

                {lastSyncTime && (
                  <span className="text-emerald-400 font-medium text-xs flex items-center gap-1 bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-800/40">
                    ⏱️ Terakhir: <span className="font-bold text-white">{lastSyncTime}</span>
                  </span>
                )}
              </div>

              {/* Expandable Web App URL Editor */}
              {isEditingGasUrl && (
                <div className="bg-stone-950/95 border border-stone-700 rounded-2xl p-3.5 space-y-2.5 mt-2 shadow-inner">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Code className="w-4 h-4 text-amber-400" /> URL Web App Google Apps Script:
                    </span>
                    {isDefaultGasUrl ? (
                      <span className="text-[10px] text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded-full border border-amber-800/60 font-semibold">
                        ⚠️ URL Bawaan (Read-Only) — Tempelkan URL deploy Anda sendiri
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800/60 font-semibold">
                        ✅ URL Web App Kustom Aktif
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={inputGasUrl}
                      onChange={(e) => setInputGasUrl(e.target.value)}
                      placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                      className="flex-1 bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white placeholder-stone-500 font-mono focus:outline-none focus:border-amber-500"
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTestGasUrl()}
                        disabled={isTestingGas}
                        className="px-3 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-semibold border border-stone-700 transition-all flex items-center gap-1"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 text-sky-400 ${isTestingGas ? 'animate-spin' : ''}`} />
                        <span>{isTestingGas ? 'Menguji...' : 'Tes URL'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveGasUrl()}
                        className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan URL</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-end md:self-center">
            <button
              type="button"
              onClick={handleSetupSheets}
              disabled={isSettingUpSheets || isSyncingSpreadsheet}
              className="px-3.5 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-950/50 border border-amber-500/40 transition-all flex items-center gap-1.5"
              title="Buat / inisialisasi 4 sheet landing page di Google Spreadsheet Anda secara otomatis"
            >
              <Sparkles className={`w-3.5 h-3.5 text-amber-200 ${isSettingUpSheets ? 'animate-spin' : ''}`} />
              <span>{isSettingUpSheets ? 'Membuat 4 Sheet...' : 'Buat 4 Sheet di Spreadsheet'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSheetGuideModalOpen(true)}
              className="px-3 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 hover:text-white rounded-xl text-xs font-semibold border border-stone-700 transition-all flex items-center gap-1.5 shadow-xs"
              title="Buka panduan cepat dan skrip generator sheet"
            >
              <Code className="w-3.5 h-3.5 text-amber-400" />
              <span>Panduan Sheet</span>
            </button>

            {onPullFromSpreadsheet && (
              <button
                type="button"
                onClick={async () => {
                  if (onPullFromSpreadsheet) {
                    await onPullFromSpreadsheet();
                  }
                }}
                disabled={isSyncingSpreadsheet || isSettingUpSheets}
                className="px-3.5 py-2.5 bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-stone-200 hover:text-white rounded-xl text-xs font-semibold border border-stone-700 transition-all flex items-center gap-1.5 shadow-sm"
                title="Tarik data terbaru dari Google Spreadsheet ke halaman ini"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isSyncingSpreadsheet ? 'animate-spin' : ''}`} />
                <span>{isSyncingSpreadsheet ? 'Menarik...' : 'Tarik dari Sheets'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSaveAll(true)}
              disabled={isSyncingSpreadsheet || isSavingAndSyncing || isSettingUpSheets}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-950/50 border border-emerald-500/40 transition-all flex items-center gap-1.5"
              title="Simpan perubahan ini dan sinkronkan langsung ke Google Spreadsheet"
            >
              <CloudUpload className={`w-3.5 h-3.5 ${isSavingAndSyncing || isSyncingSpreadsheet ? 'animate-bounce' : ''}`} />
              <span>{isSavingAndSyncing || isSyncingSpreadsheet ? 'Menyimpan...' : 'Simpan & Kirim'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSheetGuideModalOpen(true)}
              className="px-3 py-2.5 bg-stone-800/90 hover:bg-stone-700 text-stone-300 hover:text-white rounded-xl text-xs font-semibold border border-stone-700 transition-all flex items-center gap-1"
              title="Lihat struktur nama 4 sheet dan cara menjalankannya di Google Apps Script"
            >
              <HelpCircle className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Panduan Sheet</span>
            </button>
          </div>
        </div>

        {/* 4 Dedicated Sheets Pills with Real-Time Presence Indicator */}
        <div className="pt-3 border-t border-emerald-800/25 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-emerald-300/90 flex items-center gap-1 shrink-0">
              <Layers className="w-3.5 h-3.5 text-emerald-400" /> 4 Sheet Landing Page:
            </span>
            <button
              type="button"
              onClick={() => setActiveSubTab('identitas')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all border ${
                activeSubTab === 'identitas'
                  ? 'bg-amber-600/30 text-amber-200 border-amber-500/50 font-bold'
                  : 'bg-stone-900/80 text-stone-300 border-stone-800 hover:border-amber-700/60'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${sheetPresence?.identitas ? 'bg-emerald-400' : 'bg-rose-500'}`} />
              <span>LANDING_IDENTITAS</span>
              <span className="text-[10px] text-stone-400 font-sans">
                {sheetPresence ? (sheetPresence.identitas ? '(Tersedia)' : '(Belum Ada)') : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('galeri')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all border ${
                activeSubTab === 'galeri'
                  ? 'bg-amber-600/30 text-amber-200 border-amber-500/50 font-bold'
                  : 'bg-stone-900/80 text-stone-300 border-stone-800 hover:border-amber-700/60'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${sheetPresence?.galeri ? 'bg-emerald-400' : 'bg-rose-500'}`} />
              <span>LANDING_GALERI</span>
              <span className="text-[10px] text-stone-400 font-sans">
                {sheetPresence ? (sheetPresence.galeri ? '(Tersedia)' : '(Belum Ada)') : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('karakter')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all border ${
                activeSubTab === 'karakter'
                  ? 'bg-amber-600/30 text-amber-200 border-amber-500/50 font-bold'
                  : 'bg-stone-900/80 text-stone-300 border-stone-800 hover:border-amber-700/60'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${sheetPresence?.karakter ? 'bg-emerald-400' : 'bg-rose-500'}`} />
              <span>LANDING_KARAKTER</span>
              <span className="text-[10px] text-stone-400 font-sans">
                {sheetPresence ? (sheetPresence.karakter ? '(Tersedia)' : '(Belum Ada)') : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('regu-pembina')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all border ${
                activeSubTab === 'regu-pembina'
                  ? 'bg-amber-600/30 text-amber-200 border-amber-500/50 font-bold'
                  : 'bg-stone-900/80 text-stone-300 border-stone-800 hover:border-amber-700/60'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${sheetPresence?.reguPembina ? 'bg-emerald-400' : 'bg-rose-500'}`} />
              <span>LANDING_REGU_PEMBINA</span>
              <span className="text-[10px] text-stone-400 font-sans">
                {sheetPresence ? (sheetPresence.reguPembina ? '(Tersedia)' : '(Belum Ada)') : ''}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleCheckPresence(false)}
            disabled={isCheckingPresence}
            className="px-2.5 py-1 bg-stone-900 hover:bg-stone-800 text-stone-300 hover:text-white rounded-lg text-[11px] font-medium border border-stone-800 flex items-center gap-1.5 shrink-0 transition-all"
            title="Periksa keberadaan 4 sheet langsung di Spreadsheet Google Anda"
          >
            <RefreshCw className={`w-3 h-3 text-amber-400 ${isCheckingPresence ? 'animate-spin' : ''}`} />
            <span>{isCheckingPresence ? 'Memeriksa...' : 'Periksa Status Lembar'}</span>
          </button>
        </div>

        {/* Warning Callout when 4 sheets are missing or LANDING_IDENTITAS is missing Kegiatan Akbar / Kurikulum SKU rows */}
        {sheetPresence && (!sheetPresence.allPresent || sheetPresence.missingIdentitasBadges) && (
          <div className="bg-amber-950/60 border border-amber-600/50 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-amber-200">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                {!sheetPresence.allPresent ? (
                  <>
                    <span className="font-bold text-white">4 Sheet Landing Page belum dibuat di Google Spreadsheet target:</span>{' '}
                    <span className="text-amber-300">
                      Spreadsheet Anda belum memiliki lembar LANDING_IDENTITAS, LANDING_GALERI, LANDING_KARAKTER, dan LANDING_REGU_PEMBINA.
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-bold text-white">Baris Kegiatan Akbar & Kurikulum SKU belum ada di sheet LANDING_IDENTITAS:</span>{' '}
                    <span className="text-amber-300">
                      Parameter <code>BADGE_AKBAR_TITLE</code>, <code>BADGE_AKBAR_SUB</code>, <code>BADGE_SKU_TITLE</code>, dan <code>BADGE_SKU_SUB</code> belum masuk pada baris sheet <code>LANDING_IDENTITAS</code>. Jalankan ulang skrip atau perbarui Apps Script untuk melengkapinya otomatis tanpa menghapus data lama.
                    </span>
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOutdatedNotice(true);
                setIsSheetGuideModalOpen(true);
              }}
              className="px-3 py-1.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shrink-0 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{!sheetPresence.allPresent ? 'Buat 4 Sheet Sekarang' : 'Lengkapi Baris LANDING_IDENTITAS'} &rarr;</span>
            </button>
          </div>
        )}
      </div>

      {/* SUB-TAB 1: IDENTITAS PANGKALAN & HERO */}
      {activeSubTab === 'identitas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Form (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Pangkalan Info Card */}
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-5">
              <div className="flex items-center gap-3 pb-3 border-b border-stone-800">
                <div className="w-9 h-9 rounded-xl bg-amber-600/20 text-amber-400 flex items-center justify-center font-bold">
                  🏛️
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Identitas Resmi Gugus Depan</h2>
                  <p className="text-xs text-stone-400">Informasi nama pangkalan, nomor gudep, dan lokasi wilayah</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Nama Pangkalan Resmi
                  </label>
                  <input
                    type="text"
                    value={formData.identitas.namaPangkalan}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        identitas: { ...formData.identitas, namaPangkalan: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                    placeholder="Contoh: PANGKALAN SMP IT ALBASHIROH TUREN"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Nama Sekolah
                  </label>
                  <input
                    type="text"
                    value={formData.identitas.namaSekolah}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        identitas: { ...formData.identitas, namaSekolah: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                    placeholder="SMP IT ALBASHIROH TUREN"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-stone-300 mb-1.5">
                      No Gudep Putra
                    </label>
                    <input
                      type="text"
                      value={formData.identitas.nomorGudepPutra}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          identitas: { ...formData.identitas, nomorGudepPutra: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-mono text-center font-bold text-amber-400"
                      placeholder="14.213"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-300 mb-1.5">
                      No Gudep Putri
                    </label>
                    <input
                      type="text"
                      value={formData.identitas.nomorGudepPutri}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          identitas: { ...formData.identitas, nomorGudepPutri: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-mono text-center font-bold text-emerald-400"
                      placeholder="14.214"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Kwartir Ranting (Kwarran)
                  </label>
                  <input
                    type="text"
                    value={formData.identitas.kwarran}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        identitas: { ...formData.identitas, kwarran: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="Turen"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Kwartir Cabang (Kwarcab) & Kwarda
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={formData.identitas.kwarcab}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          identitas: { ...formData.identitas, kwarcab: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                      placeholder="Malang"
                    />
                    <input
                      type="text"
                      value={formData.identitas.kwarda}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          identitas: { ...formData.identitas, kwarda: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                      placeholder="Jawa Timur"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Alamat Lengkap Pangkalan / Sanggar
                  </label>
                  <input
                    type="text"
                    value={formData.identitas.alamat}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        identitas: { ...formData.identitas, alamat: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="Jl. Raya Turen No. 45, Sedayu, Kec. Turen, Kab. Malang, Jawa Timur"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Kontak WhatsApp / Telepon Pembina
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formData.identitas.telepon}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          identitas: { ...formData.identitas, telepon: e.target.value },
                        })
                      }
                      className="w-full pl-9 pr-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                      placeholder="085731436595"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Email Resmi
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={formData.identitas.email}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          identitas: { ...formData.identitas, email: e.target.value },
                        })
                      }
                      className="w-full pl-9 pr-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                      placeholder="yaqin446@gmail.com"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Section Content & Headline */}
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-5">
              <div className="flex items-center gap-3 pb-3 border-b border-stone-800">
                <div className="w-9 h-9 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center font-bold">
                  ✨
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Slogan & Konten Hero Banner</h2>
                  <p className="text-xs text-stone-400">Kalimat penyemangat, visi, dan sambutan yang memikat pengunjung</p>
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Pita Tagline Atas (Badge Sako SIT)
                  </label>
                  <input
                    type="text"
                    value={formData.identitas.hero.tagline}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        identitas: {
                          ...formData.identitas,
                          hero: { ...formData.identitas.hero, tagline: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="Satuan Komunitas Pramuka Sekolah Islam Terpadu (SIT)"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Judul Utama Hero (Headline)
                  </label>
                  <input
                    type="text"
                    value={formData.identitas.hero.title}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        identitas: {
                          ...formData.identitas,
                          hero: { ...formData.identitas.hero, title: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-bold text-sm"
                    placeholder="Mencetak Pandu Penggalang Tangguh, Mandiri & Berakhlak Qur'ani"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1.5">
                    Deskripsi Ringkas / Kata Sambutan Portal
                  </label>
                  <textarea
                    rows={3}
                    value={formData.identitas.hero.description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        identitas: {
                          ...formData.identitas,
                          hero: { ...formData.identitas.hero, description: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium leading-relaxed"
                    placeholder="Selamat datang di Portal Resmi Administrasi dan Informasi Kegiatan Kepramukaan..."
                  />
                </div>

                {/* Badges on Hero */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-3.5 rounded-2xl bg-stone-950/60 border border-stone-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-amber-400 text-[11px] block">
                        Badge 1: Kegiatan Akbar
                      </span>
                      <span className="text-[10px] font-mono text-stone-500">BADGE_AKBAR_*</span>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-stone-400 block">Label Atas (Sub-Judul)</label>
                      <input
                        type="text"
                        value={formData.identitas.hero.badgeAkbarSub}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            identitas: {
                              ...formData.identitas,
                              hero: { ...formData.identitas.hero, badgeAkbarSub: e.target.value },
                            },
                          })
                        }
                        className="w-full px-3 py-1.5 bg-stone-900 border border-stone-700 rounded-lg text-stone-200 text-xs"
                        placeholder="Kegiatan Akbar"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-stone-400 block">Judul Kegiatan Akbar</label>
                      <input
                        type="text"
                        value={formData.identitas.hero.badgeAkbarTitle}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            identitas: {
                              ...formData.identitas,
                              hero: { ...formData.identitas.hero, badgeAkbarTitle: e.target.value },
                            },
                          })
                        }
                        className="w-full px-3 py-1.5 bg-stone-900 border border-stone-700 rounded-lg text-white font-medium"
                        placeholder="PERKASA Mukhoyyam"
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-stone-950/60 border border-stone-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-emerald-400 text-[11px] block">
                        Badge 2: Kurikulum SKU
                      </span>
                      <span className="text-[10px] font-mono text-stone-500">BADGE_SKU_*</span>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-stone-400 block">Label Atas (Sub-Judul)</label>
                      <input
                        type="text"
                        value={formData.identitas.hero.badgeSkuSub}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            identitas: {
                              ...formData.identitas,
                              hero: { ...formData.identitas.hero, badgeSkuSub: e.target.value },
                            },
                          })
                        }
                        className="w-full px-3 py-1.5 bg-stone-900 border border-stone-700 rounded-lg text-stone-200 text-xs"
                        placeholder="SKU & SKK"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-stone-400 block">Judul Kurikulum SKU</label>
                      <input
                        type="text"
                        value={formData.identitas.hero.badgeSkuTitle}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            identitas: {
                              ...formData.identitas,
                              hero: { ...formData.identitas.hero, badgeSkuTitle: e.target.value },
                            },
                          })
                        }
                        className="w-full px-3 py-1.5 bg-stone-900 border border-stone-700 rounded-lg text-white font-medium"
                        placeholder="Ramu, Rakit, Terap"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Side Column: Gambar Hero & Preset Visual (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-stone-800">
                <ImageIcon className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-white text-sm">Gambar Banner Utama (Hero)</h3>
              </div>

              {/* Current Preview */}
              <div className="relative rounded-2xl overflow-hidden border border-stone-700 h-44 bg-stone-950 group">
                {formData.identitas.hero.heroImageUrl ? (
                  <img
                    src={formData.identitas.hero.heroImageUrl}
                    alt="Preview Hero Banner"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-stone-500 text-xs">
                    <ImageIcon className="w-8 h-8 mb-1" />
                    <span>Belum ada gambar</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-transparent flex items-end p-3">
                  <span className="text-[10px] font-bold text-amber-300 bg-stone-900/90 px-2 py-0.5 rounded-md border border-stone-700">
                    Banner Aktif
                  </span>
                </div>
              </div>

              {/* Upload or Link Input */}
              <div className="space-y-2 text-xs">
                <label className="block font-semibold text-stone-300">
                  URL Gambar Banner
                </label>
                <input
                  type="text"
                  value={formData.identitas.hero.heroImageUrl}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      identitas: {
                        ...formData.identitas,
                        hero: { ...formData.identitas.hero, heroImageUrl: e.target.value },
                      },
                    })
                  }
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-mono text-[11px]"
                  placeholder="https://... atau tempel URL gambar"
                />

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleTriggerUpload((dataUrl) => {
                        setFormData({
                          ...formData,
                          identitas: {
                            ...formData.identitas,
                            hero: { ...formData.identitas.hero, heroImageUrl: dataUrl },
                          },
                        });
                      })
                    }
                    className="flex-1 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 hover:text-white rounded-xl font-semibold border border-stone-700 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    <span>Upload Foto Lokal</span>
                  </button>
                </div>
              </div>

              {/* Preset Visuals Quick Select */}
              <div className="pt-3 border-t border-stone-800 space-y-2.5">
                <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
                  Pilih Preset Foto Pramuka:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {presetPhotos.slice(0, 4).map((p, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          identitas: {
                            ...formData.identitas,
                            hero: { ...formData.identitas.hero, heroImageUrl: p.url },
                          },
                        })
                      }
                      className="group text-left p-1.5 rounded-xl bg-stone-950 border border-stone-800 hover:border-amber-500/60 transition-all"
                    >
                      <div className="h-16 rounded-lg overflow-hidden mb-1 relative">
                        <img
                          src={p.url}
                          alt={p.label}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                        />
                        <span className="absolute bottom-1 right-1 bg-stone-900/90 text-[9px] font-bold text-amber-400 px-1 py-0.2 rounded">
                          {p.tag}
                        </span>
                      </div>
                      <div className="text-[10px] font-medium text-stone-300 truncate">
                        {p.label}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: GALERI & LIPUTAN KEGIATAN */}
      {activeSubTab === 'galeri' && (
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  GALERI & LIPUTAN
                </span>
                <span className="text-[10px] bg-amber-950 text-amber-400 font-semibold px-2 py-0.5 rounded-full border border-amber-800/60">
                  {formData.galeriKegiatan.length} Kegiatan Terpasang
                </span>
              </div>
              <h2 className="text-lg font-bold text-white mt-1">
                Kelola Kartu Liputan Kegiatan Kepramukaan
              </h2>
              <p className="text-stone-400 text-xs mt-0.5">
                Tambahkan foto kegiatan, nama liputan, sasaran, jadwal, dan uraian seru kegiatan santri.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingKegiatan({
                  id: `KEG-${Date.now().toString().slice(-4)}`,
                  judul: 'KEGIATAN BARU',
                  kategori: 'Kegiatan Kepanduan',
                  namaKegiatan: 'Nama Liputan Kegiatan',
                  deskripsi: 'Deskripsi lengkap kegiatan santri...',
                  imageUrl: heroCampImg,
                  sasaran: 'Seluruh Penggalang',
                  frekuensi: '1x Setahun',
                  tagWarna: 'amber',
                  poinHighlights: ['Poin Utama 1', 'Poin Utama 2'],
                });
                setIsKegiatanModalOpen(true);
              }}
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-950/40 transition-all flex items-center gap-2 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Liputan Baru</span>
            </button>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {formData.galeriKegiatan.map((item, index) => (
              <div
                key={item.id || index}
                className="bg-stone-950 rounded-3xl border border-stone-800 overflow-hidden shadow-xl hover:border-stone-700 transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Image with action overlays */}
                  <div className="relative h-48 overflow-hidden bg-stone-900">
                    <img
                      src={item.imageUrl || heroCampImg}
                      alt={item.namaKegiatan}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/20 to-transparent" />

                    <div className="absolute top-3 left-3">
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-stone-900/90 text-amber-400 border border-stone-700 uppercase tracking-wider">
                        {item.kategori}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingKegiatan({ ...item });
                          setIsKegiatanModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg bg-stone-900/90 hover:bg-amber-600 text-stone-200 hover:text-white transition-colors"
                        title="Edit Liputan Kegiatan"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus liputan kegiatan "${item.namaKegiatan}"?`)) {
                            const filtered = formData.galeriKegiatan.filter((k) => k.id !== item.id);
                            setFormData({ ...formData, galeriKegiatan: filtered });
                            showToast('Liputan kegiatan berhasil dihapus.', 'info');
                          }
                        }}
                        className="p-1.5 rounded-lg bg-stone-900/90 hover:bg-rose-600 text-stone-200 hover:text-white transition-colors"
                        title="Hapus Liputan Kegiatan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-2.5">
                    <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                      {item.judul}
                    </div>
                    <h3 className="text-base font-bold text-white leading-snug">
                      {item.namaKegiatan}
                    </h3>
                    <p className="text-stone-400 text-xs leading-relaxed line-clamp-3">
                      {item.deskripsi}
                    </p>

                    {item.poinHighlights && item.poinHighlights.length > 0 && (
                      <div className="space-y-1 pt-2">
                        {item.poinHighlights.slice(0, 3).map((p, pIdx) => (
                          <div key={pIdx} className="flex items-center gap-2 text-[11px] text-stone-300">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate">{p}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Metadata */}
                <div className="p-4 bg-stone-900/60 border-t border-stone-800/80 flex items-center justify-between text-[11px] text-stone-400">
                  <span>Sasaran: <strong className="text-stone-300 font-semibold">{item.sasaran}</strong></span>
                  <span className="text-amber-400 font-bold">{item.frekuensi}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: KODE KEHORMATAN & KARAKTER PRAMUKA SIT */}
      {activeSubTab === 'karakter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Tri Satya & Dasa Darma (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Tri Satya */}
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-600/20 text-amber-400 flex items-center justify-center font-bold">
                    ⚜️
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Tri Satya Penggalang</h3>
                    <p className="text-xs text-stone-400">Janji Kehormatan Pandu</p>
                  </div>
                </div>
                <span className="text-[10px] bg-amber-950 text-amber-300 px-2 py-0.5 rounded-full border border-amber-800">
                  3 Butir
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Judul Janji
                  </label>
                  <input
                    type="text"
                    value={formData.kodeKehormatan.triSatyaTitle}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        kodeKehormatan: {
                          ...formData.kodeKehormatan,
                          triSatyaTitle: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Kalimat Pengantar Janji
                  </label>
                  <input
                    type="text"
                    value={formData.kodeKehormatan.triSatyaIntro}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        kodeKehormatan: {
                          ...formData.kodeKehormatan,
                          triSatyaIntro: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium italic"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <label className="block font-semibold text-stone-300">
                    Isi 3 Butir Tri Satya:
                  </label>
                  {formData.kodeKehormatan.triSatyaPoin.map((poin, pIdx) => (
                    <div key={pIdx} className="flex items-start gap-2">
                      <span className="w-6 h-6 rounded-lg bg-stone-800 text-amber-400 flex items-center justify-center font-bold shrink-0 text-xs mt-1">
                        {pIdx + 1}
                      </span>
                      <textarea
                        rows={2}
                        value={poin}
                        onChange={(e) => {
                          const updated = [...formData.kodeKehormatan.triSatyaPoin];
                          updated[pIdx] = e.target.value;
                          setFormData({
                            ...formData,
                            kodeKehormatan: {
                              ...formData.kodeKehormatan,
                              triSatyaPoin: updated,
                            },
                          });
                        }}
                        className="w-full px-3 py-1.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Dasa Darma (10 Butir) */}
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center font-bold">
                    ⭐
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Dasa Darma Pramuka</h3>
                    <p className="text-xs text-stone-400">10 Ketentuan Moral Pandu Indonesia</p>
                  </div>
                </div>
                <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-800">
                  10 Butir
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                {formData.kodeKehormatan.dasaDarmaItems.map((darma, dIdx) => (
                  <div key={dIdx} className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-stone-950 border border-stone-800 text-stone-300 font-mono flex items-center justify-center font-bold shrink-0 text-xs">
                      {dIdx + 1}
                    </span>
                    <input
                      type="text"
                      value={darma}
                      onChange={(e) => {
                        const updated = [...formData.kodeKehormatan.dasaDarmaItems];
                        updated[dIdx] = e.target.value;
                        setFormData({
                          ...formData,
                          kodeKehormatan: {
                            ...formData.kodeKehormatan,
                            dasaDarmaItems: updated,
                          },
                        });
                      }}
                      className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 10 Karakter Muwashafat SIT (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-gradient-to-br from-stone-900 via-stone-900 to-amber-950/30 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                    🕌
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">10 Karakter Pandu SIT</h3>
                    <p className="text-xs text-emerald-400 font-medium">Muwashafat Kepanduan Islam Terpadu</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingKarakter({
                      id: `K-${Date.now().toString().slice(-4)}`,
                      nomor: formData.kodeKehormatan.karakterSITItems.length + 1,
                      istilahArab: 'Karakter Baru',
                      arti: 'Arti Karakter Mulia',
                      keterangan: 'Penjelasan implementasi dalam kegiatan kepanduan...',
                    });
                    setIsKarakterModalOpen(true);
                  }}
                  className="p-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition-colors"
                  title="Tambah Karakter Baru"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
                {formData.kodeKehormatan.karakterSITItems.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-3 rounded-2xl bg-stone-950/80 border border-stone-800/80 space-y-1.5 hover:border-amber-600/50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-emerald-950 text-emerald-400 font-mono text-[10px] flex items-center justify-center font-bold">
                          {item.nomor || idx + 1}
                        </span>
                        <span className="font-bold text-white text-xs">{item.istilahArab}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKarakter({ ...item });
                            setIsKarakterModalOpen(true);
                          }}
                          className="p-1 text-stone-400 hover:text-amber-400"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Hapus karakter "${item.istilahArab}"?`)) {
                              const updated = formData.kodeKehormatan.karakterSITItems.filter((k) => k.id !== item.id);
                              setFormData({
                                ...formData,
                                kodeKehormatan: {
                                  ...formData.kodeKehormatan,
                                  karakterSITItems: updated,
                                },
                              });
                            }
                          }}
                          className="p-1 text-stone-400 hover:text-rose-400"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-[11px] font-semibold text-emerald-400">
                      {item.arti}
                    </div>
                    {item.keterangan && (
                      <div className="text-[10px] text-stone-400 leading-normal">
                        {item.keterangan}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Reset to 10 JSIT Default */}
              <div className="pt-2 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      ...formData,
                      kodeKehormatan: {
                        ...formData.kodeKehormatan,
                        karakterSITItems: defaultLandingContent.kodeKehormatan.karakterSITItems,
                      },
                    });
                    showToast('10 Karakter Muwashafat JSIT dikembalikan ke standar resmi.', 'info');
                  }}
                  className="w-full py-2 bg-stone-950 hover:bg-stone-800 text-stone-300 hover:text-white rounded-xl text-xs font-semibold border border-stone-800 transition-colors flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset ke 10 Standar Muwashafat JSIT</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: DATA REGU & PEMBINA */}
      {activeSubTab === 'regu-pembina' && (
        <div className="space-y-6">
          {/* Regu Penggalang Putra & Putri Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pasukan Putra */}
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-600/20 text-amber-400 flex items-center justify-center text-xl font-bold">
                    🦅
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Pasukan Penggalang Putra</h3>
                    <p className="text-xs text-amber-400 font-semibold">Gudep {formData.reguDanPembina.noGudepPutra || '14.213'}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setReguGenderTarget('Pa');
                    setEditingRegu({
                      id: `RP-${Date.now().toString().slice(-4)}`,
                      nama: 'Regu Baru Putra',
                      gender: 'Pa',
                      semboyan: 'Semboyan Regu Putra...',
                      pinru: 'Nama Pinru',
                      jumlahAnggota: 8,
                      iconEmoji: '🦅',
                      lambangUrl: '',
                    });
                    setIsReguModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Regu</span>
                </button>
              </div>

              {/* List Regu Putra */}
              <div className="space-y-2.5">
                {formData.reguDanPembina.reguPutra.map((regu, rIdx) => (
                  <div
                    key={regu.id || rIdx}
                    className="p-3.5 rounded-2xl bg-stone-950 border border-stone-800 flex items-center justify-between group hover:border-amber-600/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-stone-900 border border-stone-700 flex items-center justify-center text-lg overflow-hidden shrink-0">
                        {regu.lambangUrl ? (
                          <img src={regu.lambangUrl} alt={regu.nama} className="w-full h-full object-cover" />
                        ) : (
                          <span>{regu.iconEmoji || '🦅'}</span>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-white text-xs flex items-center gap-1.5">
                          <span>{regu.nama}</span>
                          <span className="text-[10px] text-stone-400 font-normal">({regu.jumlahAnggota || 8} Anggota)</span>
                        </div>
                        <div className="text-[11px] text-stone-400 italic">
                          "{regu.semboyan || 'Semboyan Regu'}"
                        </div>
                        {regu.pinru && (
                          <div className="text-[10px] text-amber-400 font-medium mt-0.5">
                            Pinru: {regu.pinru}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => {
                          setReguGenderTarget('Pa');
                          setEditingRegu({ ...regu });
                          setIsReguModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg bg-stone-900 hover:bg-amber-600 text-stone-300 hover:text-white transition-colors"
                        title="Edit Regu"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus regu "${regu.nama}"?`)) {
                            const updated = formData.reguDanPembina.reguPutra.filter((r) => r.id !== regu.id);
                            setFormData({
                              ...formData,
                              reguDanPembina: { ...formData.reguDanPembina, reguPutra: updated },
                            });
                          }
                        }}
                        className="p-1.5 rounded-lg bg-stone-900 hover:bg-rose-600 text-stone-300 hover:text-white transition-colors"
                        title="Hapus Regu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pasukan Putri */}
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center text-xl font-bold">
                    🌸
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Pasukan Penggalang Putri</h3>
                    <p className="text-xs text-emerald-400 font-semibold">Gudep {formData.reguDanPembina.noGudepPutri || '14.214'}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setReguGenderTarget('Pi');
                    setEditingRegu({
                      id: `RPI-${Date.now().toString().slice(-4)}`,
                      nama: 'Regu Baru Putri',
                      gender: 'Pi',
                      semboyan: 'Semboyan Regu Putri...',
                      pinru: 'Nama Pinru Putri',
                      jumlahAnggota: 8,
                      iconEmoji: '🌸',
                      lambangUrl: '',
                    });
                    setIsReguModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Regu</span>
                </button>
              </div>

              {/* List Regu Putri */}
              <div className="space-y-2.5">
                {formData.reguDanPembina.reguPutri.map((regu, rIdx) => (
                  <div
                    key={regu.id || rIdx}
                    className="p-3.5 rounded-2xl bg-stone-950 border border-stone-800 flex items-center justify-between group hover:border-emerald-600/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-stone-900 border border-stone-700 flex items-center justify-center text-lg overflow-hidden shrink-0">
                        {regu.lambangUrl ? (
                          <img src={regu.lambangUrl} alt={regu.nama} className="w-full h-full object-cover" />
                        ) : (
                          <span>{regu.iconEmoji || '🌸'}</span>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-white text-xs flex items-center gap-1.5">
                          <span>{regu.nama}</span>
                          <span className="text-[10px] text-stone-400 font-normal">({regu.jumlahAnggota || 8} Anggota)</span>
                        </div>
                        <div className="text-[11px] text-stone-400 italic">
                          "{regu.semboyan || 'Semboyan Regu'}"
                        </div>
                        {regu.pinru && (
                          <div className="text-[10px] text-emerald-400 font-medium mt-0.5">
                            Pinru: {regu.pinru}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => {
                          setReguGenderTarget('Pi');
                          setEditingRegu({ ...regu });
                          setIsReguModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg bg-stone-900 hover:bg-emerald-600 text-stone-300 hover:text-white transition-colors"
                        title="Edit Regu"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus regu "${regu.nama}"?`)) {
                            const updated = formData.reguDanPembina.reguPutri.filter((r) => r.id !== regu.id);
                            setFormData({
                              ...formData,
                              reguDanPembina: { ...formData.reguDanPembina, reguPutri: updated },
                            });
                          }
                        }}
                        className="p-1.5 rounded-lg bg-stone-900 hover:bg-rose-600 text-stone-300 hover:text-white transition-colors"
                        title="Hapus Regu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Profil Pembina & Pelatih Gudep */}
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-600/20 text-sky-400 flex items-center justify-center text-xl font-bold">
                  🎖️
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Profil Pembina & Pelatih Pangkalan</h3>
                  <p className="text-xs text-stone-400">Ditampilkan pada halaman profil publik & kontak kepanduan</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingPembina({
                    id: `PEM-L${Date.now().toString().slice(-4)}`,
                    nama: 'Nama Pembina',
                    gelar: 'KMD / KML',
                    jabatan: 'Pembina Satuan',
                    gender: 'Pa',
                    kontak: '0857...',
                    email: 'pembina@gmail.com',
                    fotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
                    pesanMotivasi: 'Pesan kepanduan untuk para santri...',
                  });
                  setIsPembinaModalOpen(true);
                }}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Pembina</span>
              </button>
            </div>

            {/* List Pembina Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {formData.reguDanPembina.pembinaList.map((pem, pIdx) => (
                <div
                  key={pem.id || pIdx}
                  className="p-4 rounded-2xl bg-stone-950 border border-stone-800 space-y-3 relative group hover:border-amber-600/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden border border-stone-700 bg-stone-900 shrink-0">
                      {pem.fotoUrl ? (
                        <img src={pem.fotoUrl} alt={pem.nama} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-500 font-bold text-lg">
                          👤
                        </div>
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-xs">{pem.nama}</h4>
                      <div className="text-[11px] text-amber-400 font-semibold">{pem.jabatan}</div>
                      <div className="text-[10px] text-stone-400">{pem.gelar}</div>
                    </div>
                  </div>

                  {pem.pesanMotivasi && (
                    <div className="text-[11px] text-stone-300 italic p-2 rounded-xl bg-stone-900/80 border border-stone-800/80 leading-relaxed">
                      "{pem.pesanMotivasi}"
                    </div>
                  )}

                  <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between text-[11px] text-stone-400">
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-emerald-400" />
                      <span>{pem.kontak || '-'}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPembina({ ...pem });
                          setIsPembinaModalOpen(true);
                        }}
                        className="p-1 rounded-md bg-stone-800 hover:bg-amber-600 text-stone-300 hover:text-white transition-colors"
                        title="Edit Profil Pembina"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus pembina "${pem.nama}" dari landing page?`)) {
                            const updated = formData.reguDanPembina.pembinaList.filter((p) => p.id !== pem.id);
                            setFormData({
                              ...formData,
                              reguDanPembina: { ...formData.reguDanPembina, pembinaList: updated },
                            });
                          }
                        }}
                        className="p-1 rounded-md bg-stone-800 hover:bg-rose-600 text-stone-300 hover:text-white transition-colors"
                        title="Hapus Pembina"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: EDIT / TAMBAH KEGIATAN */}
      {isKegiatanModalOpen && editingKegiatan && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-7 max-w-2xl w-full shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-600/20 text-amber-400 flex items-center justify-center font-bold">
                  📸
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {formData.galeriKegiatan.some((k) => k.id === editingKegiatan.id)
                      ? 'Edit Liputan Kegiatan'
                      : 'Tambah Liputan Kegiatan Baru'}
                  </h3>
                  <p className="text-xs text-stone-400">Atur judul, gambar, kategori, dan deskripsi kegiatan</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsKegiatanModalOpen(false)}
                className="p-2 text-stone-400 hover:text-white rounded-xl hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Label Kategori (Contoh: Perkemahan Akbar)
                  </label>
                  <input
                    type="text"
                    value={editingKegiatan.kategori}
                    onChange={(e) => setEditingKegiatan({ ...editingKegiatan, kategori: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="Perkemahan Akbar"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Kode / Judul Ringkas (Contoh: MUKHOYYAM PERKASA)
                  </label>
                  <input
                    type="text"
                    value={editingKegiatan.judul}
                    onChange={(e) => setEditingKegiatan({ ...editingKegiatan, judul: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="MUKHOYYAM PERKASA"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Nama Lengkap Liputan Kegiatan
                </label>
                <input
                  type="text"
                  value={editingKegiatan.namaKegiatan}
                  onChange={(e) => setEditingKegiatan({ ...editingKegiatan, namaKegiatan: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-bold text-sm"
                  placeholder="Perkemahan Akbar Santri Albashiroh"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Deskripsi Lengkap Kegiatan
                </label>
                <textarea
                  rows={3}
                  value={editingKegiatan.deskripsi}
                  onChange={(e) => setEditingKegiatan({ ...editingKegiatan, deskripsi: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium leading-relaxed"
                  placeholder="Ceritakan pengalaman seru santri, lokasi, dan manfaat kegiatan..."
                />
              </div>

              {/* Image Picker Section */}
              <div className="p-4 rounded-2xl bg-stone-950 border border-stone-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-200">Foto Kegiatan</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleTriggerUpload((dataUrl) => {
                        setEditingKegiatan({ ...editingKegiatan, imageUrl: dataUrl });
                      })
                    }
                    className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Foto Lokal</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-center">
                  <div className="w-full sm:w-40 h-28 rounded-xl overflow-hidden border border-stone-700 bg-stone-900 shrink-0">
                    <img
                      src={editingKegiatan.imageUrl || heroCampImg}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-1.5">
                    <label className="block text-[11px] text-stone-400">Atau masukkan URL Foto Gambar:</label>
                    <input
                      type="text"
                      value={editingKegiatan.imageUrl}
                      onChange={(e) => setEditingKegiatan({ ...editingKegiatan, imageUrl: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-900 border border-stone-700 rounded-xl text-white font-mono text-[11px]"
                      placeholder="https://... URL gambar"
                    />
                    <div className="flex flex-wrap gap-1 pt-1">
                      {presetPhotos.map((p, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setEditingKegiatan({ ...editingKegiatan, imageUrl: p.url })}
                          className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 text-[10px]"
                        >
                          {p.tag}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Sasaran Peserta
                  </label>
                  <input
                    type="text"
                    value={editingKegiatan.sasaran}
                    onChange={(e) => setEditingKegiatan({ ...editingKegiatan, sasaran: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="Seluruh Penggalang / Ramu Rakit"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Waktu / Frekuensi
                  </label>
                  <input
                    type="text"
                    value={editingKegiatan.frekuensi}
                    onChange={(e) => setEditingKegiatan({ ...editingKegiatan, frekuensi: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="1x Setahun / Setiap Pekan"
                  />
                </div>
              </div>

              {/* Highlights */}
              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Poin Capaian / Highlight (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={(editingKegiatan.poinHighlights || []).join(', ')}
                  onChange={(e) =>
                    setEditingKegiatan({
                      ...editingKegiatan,
                      poinHighlights: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                  placeholder="Qiyamul Lail, Halang Rintang, Api Unggun"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-800">
              <button
                type="button"
                onClick={() => setIsKegiatanModalOpen(false)}
                className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const existingIdx = formData.galeriKegiatan.findIndex((k) => k.id === editingKegiatan.id);
                  let updatedList = [...formData.galeriKegiatan];
                  if (existingIdx >= 0) {
                    updatedList[existingIdx] = editingKegiatan;
                  } else {
                    updatedList.push(editingKegiatan);
                  }
                  setFormData({ ...formData, galeriKegiatan: updatedList });
                  setIsKegiatanModalOpen(false);
                  showToast('Liputan kegiatan berhasil disimpan ke daftar!', 'success');
                }}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-950/40"
              >
                Simpan Liputan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT / TAMBAH KARAKTER SIT */}
      {isKarakterModalOpen && editingKarakter && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="text-base font-bold text-white">Kelola Karakter Pandu SIT</h3>
              <button
                type="button"
                onClick={() => setIsKarakterModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Nomor Urut
                </label>
                <input
                  type="number"
                  value={editingKarakter.nomor}
                  onChange={(e) => setEditingKarakter({ ...editingKarakter, nomor: parseInt(e.target.value) || 1 })}
                  className="w-24 px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Istilah Karakter (Bahasa Arab / Nilai)
                </label>
                <input
                  type="text"
                  value={editingKarakter.istilahArab}
                  onChange={(e) => setEditingKarakter({ ...editingKarakter, istilahArab: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-bold"
                  placeholder="Contoh: Salimul Aqidah"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Arti / Terjemahan Karakter
                </label>
                <input
                  type="text"
                  value={editingKarakter.arti}
                  onChange={(e) => setEditingKarakter({ ...editingKarakter, arti: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                  placeholder="Aqidah yang Bersih & Lurus"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Keterangan / Implementasi Lapangan
                </label>
                <textarea
                  rows={3}
                  value={editingKarakter.keterangan || ''}
                  onChange={(e) => setEditingKarakter({ ...editingKarakter, keterangan: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium leading-relaxed"
                  placeholder="Penjelasan pembiasaan ibadah dan akhlak..."
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-800">
              <button
                type="button"
                onClick={() => setIsKarakterModalOpen(false)}
                className="px-4 py-2 bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const existingIdx = formData.kodeKehormatan.karakterSITItems.findIndex((k) => k.id === editingKarakter.id);
                  let updatedList = [...formData.kodeKehormatan.karakterSITItems];
                  if (existingIdx >= 0) {
                    updatedList[existingIdx] = editingKarakter;
                  } else {
                    updatedList.push(editingKarakter);
                  }
                  setFormData({
                    ...formData,
                    kodeKehormatan: {
                      ...formData.kodeKehormatan,
                      karakterSITItems: updatedList,
                    },
                  });
                  setIsKarakterModalOpen(false);
                  showToast('Karakter SIT berhasil diperbarui!', 'success');
                }}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold"
              >
                Simpan Karakter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EDIT / TAMBAH REGU */}
      {isReguModalOpen && editingRegu && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="text-base font-bold text-white">
                Kelola Regu Penggalang {reguGenderTarget === 'Pa' ? 'Putra' : 'Putri'}
              </h3>
              <button
                type="button"
                onClick={() => setIsReguModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Nama Regu
                </label>
                <input
                  type="text"
                  value={editingRegu.nama}
                  onChange={(e) => setEditingRegu({ ...editingRegu, nama: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-bold"
                  placeholder={reguGenderTarget === 'Pa' ? 'Regu Garuda' : 'Regu Melati'}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Ikon Emoji Regu
                  </label>
                  <input
                    type="text"
                    value={editingRegu.iconEmoji || ''}
                    onChange={(e) => setEditingRegu({ ...editingRegu, iconEmoji: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white text-center text-lg font-medium"
                    placeholder="🦅 / 🌸"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Jumlah Anggota
                  </label>
                  <input
                    type="number"
                    value={editingRegu.jumlahAnggota || 8}
                    onChange={(e) => setEditingRegu({ ...editingRegu, jumlahAnggota: parseInt(e.target.value) || 8 })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white text-center font-medium"
                    placeholder="8"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Nama Pemimpin Regu (Pinru)
                </label>
                <input
                  type="text"
                  value={editingRegu.pinru || ''}
                  onChange={(e) => setEditingRegu({ ...editingRegu, pinru: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                  placeholder="Nama Lengkap Pinru"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Semboyan / Yel-yel Regu
                </label>
                <input
                  type="text"
                  value={editingRegu.semboyan || ''}
                  onChange={(e) => setEditingRegu({ ...editingRegu, semboyan: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium italic"
                  placeholder="Semboyan regu yang membakar semangat..."
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-stone-300">
                    Gambar Lambang Regu (Opsional)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      handleTriggerUpload((dataUrl) => {
                        setEditingRegu({ ...editingRegu, lambangUrl: dataUrl });
                      })
                    }
                    className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Upload Logo</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={editingRegu.lambangUrl || ''}
                  onChange={(e) => setEditingRegu({ ...editingRegu, lambangUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-mono text-[11px]"
                  placeholder="https://... URL gambar logo regu"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-800">
              <button
                type="button"
                onClick={() => setIsReguModalOpen(false)}
                className="px-4 py-2 bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetArray = reguGenderTarget === 'Pa' ? formData.reguDanPembina.reguPutra : formData.reguDanPembina.reguPutri;
                  const existingIdx = targetArray.findIndex((r) => r.id === editingRegu.id);
                  let updated = [...targetArray];
                  if (existingIdx >= 0) {
                    updated[existingIdx] = editingRegu;
                  } else {
                    updated.push(editingRegu);
                  }

                  if (reguGenderTarget === 'Pa') {
                    setFormData({
                      ...formData,
                      reguDanPembina: { ...formData.reguDanPembina, reguPutra: updated },
                    });
                  } else {
                    setFormData({
                      ...formData,
                      reguDanPembina: { ...formData.reguDanPembina, reguPutri: updated },
                    });
                  }
                  setIsReguModalOpen(false);
                  showToast('Data regu berhasil diperbarui!', 'success');
                }}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold"
              >
                Simpan Regu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: EDIT / TAMBAH PEMBINA */}
      {isPembinaModalOpen && editingPembina && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="text-base font-bold text-white">Kelola Profil Pembina</h3>
              <button
                type="button"
                onClick={() => setIsPembinaModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Nama Lengkap Pembina / Pelatih
                </label>
                <input
                  type="text"
                  value={editingPembina.nama}
                  onChange={(e) => setEditingPembina({ ...editingPembina, nama: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-bold"
                  placeholder="Kak Ainul Yaqin, S.S."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Gelar Kepramukaan / Kursus
                  </label>
                  <input
                    type="text"
                    value={editingPembina.gelar}
                    onChange={(e) => setEditingPembina({ ...editingPembina, gelar: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="KML / KMD"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Jabatan di Gugus Depan
                  </label>
                  <input
                    type="text"
                    value={editingPembina.jabatan}
                    onChange={(e) => setEditingPembina({ ...editingPembina, jabatan: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="Pembina Satuan Putra / Ka Gudep"
                  />
                </div>
              </div>

              {/* Photo Input & Upload */}
              <div className="p-3.5 rounded-2xl bg-stone-950 border border-stone-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-200">Foto Avatar Pembina</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleTriggerUpload((dataUrl) => {
                        setEditingPembina({ ...editingPembina, fotoUrl: dataUrl });
                      })
                    }
                    className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Foto</span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-stone-700 bg-stone-900 shrink-0">
                    {editingPembina.fotoUrl ? (
                      <img src={editingPembina.fotoUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-500">
                        👤
                      </div>
                    )}
                  </div>
                  <input
                    type="text"
                    value={editingPembina.fotoUrl || ''}
                    onChange={(e) => setEditingPembina({ ...editingPembina, fotoUrl: e.target.value })}
                    className="flex-1 px-3 py-2 bg-stone-900 border border-stone-700 rounded-xl text-white font-mono text-[11px]"
                    placeholder="https://... URL foto"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    No WhatsApp / HP
                  </label>
                  <input
                    type="text"
                    value={editingPembina.kontak || ''}
                    onChange={(e) => setEditingPembina({ ...editingPembina, kontak: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="085731436595"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={editingPembina.email || ''}
                    onChange={(e) => setEditingPembina({ ...editingPembina, email: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium"
                    placeholder="yaqin446@gmail.com"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-300 mb-1">
                  Pesan Motivasi Kepanduan
                </label>
                <textarea
                  rows={2}
                  value={editingPembina.pesanMotivasi || ''}
                  onChange={(e) => setEditingPembina({ ...editingPembina, pesanMotivasi: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-medium leading-relaxed italic"
                  placeholder="Ikhlas Bakti Bina Bangsa, Berbudi Bawa Laksana..."
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-800">
              <button
                type="button"
                onClick={() => setIsPembinaModalOpen(false)}
                className="px-4 py-2 bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const existingIdx = formData.reguDanPembina.pembinaList.findIndex((p) => p.id === editingPembina.id);
                  let updated = [...formData.reguDanPembina.pembinaList];
                  if (existingIdx >= 0) {
                    updated[existingIdx] = editingPembina;
                  } else {
                    updated.push(editingPembina);
                  }
                  setFormData({
                    ...formData,
                    reguDanPembina: { ...formData.reguDanPembina, pembinaList: updated },
                  });
                  setIsPembinaModalOpen(false);
                  showToast('Profil pembina berhasil disimpan!', 'success');
                }}
                className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold"
              >
                Simpan Pembina
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Actions Bar */}
      <div className="sticky bottom-4 z-30 bg-stone-900/95 backdrop-blur-md border border-stone-800 rounded-2xl p-3 sm:p-4 shadow-2xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-stone-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-medium">Perubahan tersinkronisasi otomatis dengan Google Spreadsheet</span>
          {lastSyncTime && (
            <span className="hidden md:inline text-stone-500">| Sinkron terakhir: {lastSyncTime}</span>
          )}
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          {onPullFromSpreadsheet && (
            <button
              type="button"
              onClick={async () => {
                if (onPullFromSpreadsheet) {
                  await onPullFromSpreadsheet();
                }
              }}
              disabled={isSyncingSpreadsheet}
              className="px-3.5 py-2 bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-stone-200 rounded-xl text-xs font-semibold border border-stone-700 transition-all flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isSyncingSpreadsheet ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Tarik dari Sheets</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSetupSheets}
            disabled={isSettingUpSheets || isSyncingSpreadsheet}
            className="px-3.5 py-2 bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-amber-300 rounded-xl text-xs font-semibold border border-amber-800/60 transition-all flex items-center gap-1.5"
            title="Inisialisasi 4 sheet landing page di Google Spreadsheet"
          >
            <Sparkles className={`w-3.5 h-3.5 text-amber-400 ${isSettingUpSheets ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{isSettingUpSheets ? 'Membuat...' : 'Buat 4 Sheet'}</span>
          </button>

          <button
            type="button"
            onClick={onPreviewLanding}
            className="px-3.5 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-semibold border border-stone-700 transition-all flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5 text-amber-400" />
            <span>Lihat Landing</span>
          </button>

          <button
            type="button"
            onClick={() => handleSaveAll(true)}
            disabled={isSyncingSpreadsheet || isSavingAndSyncing || isSettingUpSheets}
            className="px-5 py-2 bg-gradient-to-r from-emerald-600 via-amber-600 to-amber-700 hover:from-emerald-500 hover:to-amber-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-amber-950/40 border border-amber-500/40 transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{isSavingAndSyncing || isSyncingSpreadsheet ? 'Menyinkronkan...' : 'Simpan & Sinkronkan ke Spreadsheet'}</span>
          </button>
        </div>
      </div>

      {/* Modal Panduan Struktur 4 Sheet Landing Page */}
      {isSheetGuideModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl max-w-3xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-stone-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-600/20 text-amber-400 flex items-center justify-center text-xl">
                  📑
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    Struktur 4 Sheet Landing Page di Google Spreadsheet
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5">
                    Empat lembar kerja (sheet) khusus ini disinkronkan secara dua arah dengan website.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSheetGuideModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white flex items-center justify-center transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
              <div className="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-amber-300 text-sm">1. LANDING_IDENTITAS</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800/50">Sub-Tab 1</span>
                </div>
                <p className="text-stone-300 leading-relaxed text-[11px]">
                  Menyimpan identitas resmi pangkalan, nomor gudep pa/pi, alamat, kontak, logo, teks motto, judul banner hero, serta badge <strong>Kegiatan Akbar</strong> (<code>BADGE_AKBAR_*</code>) dan <strong>Kurikulum SKU</strong> (<code>BADGE_SKU_*</code>).
                </p>
                <div className="font-mono text-[10px] text-stone-400 bg-stone-900 p-2 rounded-lg border border-stone-800/80">
                  Kolom: Parameter | Nilai | Kategori | Keterangan
                </div>
              </div>

              <div className="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-amber-300 text-sm">2. LANDING_GALERI</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800/50">Sub-Tab 2</span>
                </div>
                <p className="text-stone-300 leading-relaxed text-[11px]">
                  Menyimpan galeri foto liputan kegiatan, URL foto (Google Drive/web), judul, deskripsi, tanggal, kategori, dan sorotan kegiatan.
                </p>
                <div className="font-mono text-[10px] text-stone-400 bg-stone-900 p-2 rounded-lg border border-stone-800/80">
                  Kolom: ID_Galeri | Judul_Liputan | Kategori | Nama_Kegiatan | Deskripsi | URL_Foto | Sorotan_Highlights
                </div>
              </div>

              <div className="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-amber-300 text-sm">3. LANDING_KARAKTER</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800/50">Sub-Tab 3</span>
                </div>
                <p className="text-stone-300 leading-relaxed text-[11px]">
                  Menyimpan butir Tri Satya Pramuka, 10 Dasa Darma, serta 7 Karakter Utama Pramuka SIT (Salimul Aqidah, Shahihul Ibadah, dll.).
                </p>
                <div className="font-mono text-[10px] text-stone-400 bg-stone-900 p-2 rounded-lg border border-stone-800/80">
                  Kolom: Kategori_Kode | Nomor_Urut | Istilah_Atau_Judul | Arti_Terjemahan | Penjelasan_Deskripsi | Ikon
                </div>
              </div>

              <div className="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-amber-300 text-sm">4. LANDING_REGU_PEMBINA</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800/50">Sub-Tab 4</span>
                </div>
                <p className="text-stone-300 leading-relaxed text-[11px]">
                  Menyimpan regu penggalang putra & putri (nama, pinru, jumlah anggota, semboyan, emoji) serta profil pembina (gelar KMD/KML, kontak, foto, pesan motivasi).
                </p>
                <div className="font-mono text-[10px] text-stone-400 bg-stone-900 p-2 rounded-lg border border-stone-800/80">
                  Kolom: Tipe_Data | ID | Nama_Lengkap_Atau_Regu | Gender | Gelar_Atau_Pinru | Kontak_Atau_Slogan | URL_Foto
                </div>
              </div>
            </div>

            {/* Info Box Target Spreadsheet */}
            <div className="bg-stone-900 border border-amber-800/50 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                  <span className="font-bold text-white text-xs">Spreadsheet Target Terhubung:</span>
                  <span className="font-mono text-xs text-amber-300 font-bold bg-stone-950 px-2 py-0.5 rounded border border-amber-800/50">
                    {spreadsheetId}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCheckPresence(false)}
                    disabled={isCheckingPresence}
                    className="px-2.5 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border border-stone-700"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isCheckingPresence ? 'animate-spin' : ''}`} />
                    <span>{isCheckingPresence ? 'Memeriksa...' : 'Cek Status Lembar'}</span>
                  </button>
                  <a
                    href={spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-amber-700 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka Spreadsheet Google &rarr;</span>
                  </a>
                </div>
              </div>

              {/* Status Real-Time 4 Sheet */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-stone-800 text-[11px]">
                <div className={`p-2 rounded-xl border flex items-center gap-2 ${sheetPresence?.identitas ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300' : 'bg-stone-950 border-stone-800 text-stone-400'}`}>
                  <span className={`w-2 h-2 rounded-full ${sheetPresence?.identitas ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                  <span className="font-mono font-medium truncate">LANDING_IDENTITAS</span>
                </div>
                <div className={`p-2 rounded-xl border flex items-center gap-2 ${sheetPresence?.galeri ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300' : 'bg-stone-950 border-stone-800 text-stone-400'}`}>
                  <span className={`w-2 h-2 rounded-full ${sheetPresence?.galeri ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                  <span className="font-mono font-medium truncate">LANDING_GALERI</span>
                </div>
                <div className={`p-2 rounded-xl border flex items-center gap-2 ${sheetPresence?.karakter ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300' : 'bg-stone-950 border-stone-800 text-stone-400'}`}>
                  <span className={`w-2 h-2 rounded-full ${sheetPresence?.karakter ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                  <span className="font-mono font-medium truncate">LANDING_KARAKTER</span>
                </div>
                <div className={`p-2 rounded-xl border flex items-center gap-2 ${sheetPresence?.reguPembina ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300' : 'bg-stone-950 border-stone-800 text-stone-400'}`}>
                  <span className={`w-2 h-2 rounded-full ${sheetPresence?.reguPembina ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                  <span className="font-mono font-medium truncate">LANDING_REGU_PEMBINA</span>
                </div>
              </div>
            </div>

            {/* Penjelasan Mengapa Tombol 1-Klik dari Web App Belum Menghasilkan Sheet */}
            <div className="bg-amber-950/50 border border-amber-700/60 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Mengapa Tombol 1-Klik dari Aplikasi Web Belum Memunculkan Sheet?
                </h4>
              </div>
              <p className="text-[11px] text-stone-200 leading-relaxed">
                Google Apps Script Web App yang sedang terpasang di Google masih menjalankan versi awal yang belum memiliki fungsi khusus pembuat 4 sheet landing page (server Google merespon: <em>&ldquo;Aksi tidak dikenali: SETUP_LANDING_SHEETS&rdquo;</em>).
              </p>
              <p className="text-[11px] text-amber-200/90 leading-relaxed">
                Kebijakan Google Spreadsheet mewajibkan pemilik spreadsheet untuk menjalankan skrip pembuat lembar kerja secara langsung atau membuat <strong>&ldquo;Penerapan Baru (New Version)&rdquo;</strong> agar kode baru aktif di server Google.
              </p>
            </div>

            {/* Solusi 1: Jalankan 1-Klik Langsung di Apps Script Spreadsheet (Direkomendasikan - 3 Detik Pasti Berhasil) */}
            <div className="bg-gradient-to-br from-amber-950/60 via-stone-950 to-stone-900 border border-amber-500/50 rounded-2xl p-4 space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Solusi 1 (Tercepat & 100% Berhasil): Jalankan 1-Klik di Apps Script Spreadsheet</span>
                </h4>
                <span className="text-[10px] bg-emerald-950 text-emerald-300 font-bold px-2.5 py-0.5 rounded-full border border-emerald-800/60">
                  Hanya 3 Detik
                </span>
              </div>
              <p className="text-[11px] text-stone-300 leading-relaxed">
                Cara ini langsung membuat 4 sheet di Spreadsheet Anda seketika tanpa perlu konfigurasi perizinan web app:
              </p>
              <ol className="list-decimal list-inside text-[11px] text-stone-200 space-y-2 pl-1 leading-relaxed">
                <li>
                  Buka Spreadsheet Anda (<a href={spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`} target="_blank" rel="noreferrer" className="text-amber-400 underline font-semibold">klik di sini untuk membuka</a>) &rarr; klik menu <strong>Ekstensi &gt; Apps Script</strong>.
                </li>
                <li>
                  Klik tombol <strong>&ldquo;Salin Kode Skrip 1-Klik&rdquo;</strong> di bawah ini, lalu tempelkan (paste) ke editor Apps Script.
                </li>
                <li>
                  Pada dropdown fungsi di atas editor (di sebelah tombol Jalankan), pilih fungsi <strong>setupLandingPageSheets</strong>.
                </li>
                <li>
                  Klik tombol <strong>▷ Jalankan (Run)</strong>.
                </li>
                <li>
                  <strong>Selesai!</strong> Buka kembali tab Google Spreadsheet Anda, ke-4 sheet (<code>LANDING_IDENTITAS</code>, <code>LANDING_GALERI</code>, <code>LANDING_KARAKTER</code>, <code>LANDING_REGU_PEMBINA</code>) langsung terbentuk dan terisi data lengkap!
                </li>
              </ol>

              <div className="pt-2 border-t border-stone-800/80 flex flex-wrap items-center justify-between gap-2">
                <span className="text-stone-400 text-[11px]">
                  Fungsi eksekusi: <code className="text-amber-300 font-bold">setupLandingPageSheets()</code>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const snippet = `/**
 * SISTEM ADMINISTRASI PRAMUKA PENGGALANG
 * Pangkalan SMP IT Albashiroh Turen
 * Skrip Pembuat 4 Sheet Landing Page di Google Spreadsheet
 * ID Target: ${spreadsheetId}
 */

function setupLandingPageSheets() {
  var spreadsheetId = '${spreadsheetId}';
  var ss;
  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {}
  if (!ss) {
    try {
      ss = SpreadsheetApp.openById(spreadsheetId);
    } catch (e) {
      Logger.log('Error openById: ' + e.message);
    }
  }
  if (!ss) {
    throw new Error('Spreadsheet dengan ID ' + spreadsheetId + ' tidak ditemukan!');
  }

  var landingDefs = [
    {
      name: 'LANDING_IDENTITAS',
      headers: ['Parameter', 'Nilai', 'Kategori', 'Keterangan'],
      rows: [
        ['NAMA_PANGKALAN', 'Pangkalan SMP IT Albashiroh Turen', 'Identitas', 'Nama pangkalan resmi Gugus Depan'],
        ['NAMA_SEKOLAH', 'SMP IT Albashiroh', 'Identitas', 'Nama lembaga sekolah induk'],
        ['NOMOR_GUDEP_PA', '14.213', 'Gugus Depan', 'Nomor Gudep Satuan Putra'],
        ['NOMOR_GUDEP_PI', '14.214', 'Gugus Depan', 'Nomor Gudep Satuan Putri'],
        ['KWARRAN', 'Turen', 'Kwartir', 'Kwartir Ranting'],
        ['KWARCAB', 'Kabupaten Malang', 'Kwartir', 'Kwartir Cabang'],
        ['KWARDA', 'Jawa Timur', 'Kwartir', 'Kwartir Daerah'],
        ['ALAMAT', 'Jl. Panglima Sudirman No. 45, Turen, Kabupaten Malang, Jawa Timur', 'Kontak', 'Alamat lengkap pangkalan'],
        ['TELEPON', '(0341) 824555', 'Kontak', 'Nomor telepon pangkalan'],
        ['EMAIL', 'pramuka.albashiroh@gmail.com', 'Kontak', 'Email resmi pangkalan'],
        ['WEBSITE', 'https://smpitalbashiroh.sch.id', 'Kontak', 'Website portal resmi'],
        ['LOGO_PANGKALAN_URL', '', 'Media', 'URL logo pangkalan / gugus depan'],
        ['HERO_TAGLINE', 'GERAKAN PRAMUKA SIT • GUGUS DEPAN KAB. MALANG', 'Hero Banner', 'Sub-judul motto'],
        ['HERO_TITLE', 'Pramuka Penggalang SMP IT Albashiroh Turen', 'Hero Banner', 'Judul utama landing page'],
        ['HERO_DESCRIPTION', 'Membina generasi muslim tangguh, mandiri, disiplin, berakhlak mulia, dan siap memimpin masa depan bangsa.', 'Hero Banner', 'Deskripsi pengantar pangkalan'],
        ['HERO_IMAGE_URL', 'https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=1200&q=80', 'Hero Banner', 'URL gambar latar hero banner'],
        ['BADGE_AKBAR_TITLE', 'PERKASA Mukhoyyam', 'Kegiatan Akbar', 'Judul Kegiatan Akbar pada hero banner'],
        ['BADGE_AKBAR_SUB', 'Kegiatan Akbar', 'Kegiatan Akbar', 'Label sub-judul Kegiatan Akbar pada hero banner'],
        ['BADGE_SKU_TITLE', 'Ramu, Rakit, Terap', 'Kurikulum SKU', 'Judul Kurikulum SKU pada hero banner'],
        ['BADGE_SKU_SUB', 'SKU & SKK', 'Kurikulum SKU', 'Label sub-judul Kurikulum SKU pada hero banner'],
        ['KWARDA_TEXT', 'Jawa Timur', 'Hero Banner', 'Teks info Kwarda / Kwarcab di hero banner']
      ]
    },
    {
      name: 'LANDING_GALERI',
      headers: ['ID_Galeri', 'Judul_Liputan', 'Kategori', 'Nama_Kegiatan', 'Deskripsi', 'URL_Foto', 'Sasaran', 'Frekuensi', 'Tag_Warna', 'Sorotan_Highlights'],
      rows: [
        ['KEG-01', 'KEMAH BAKTI PENGGALANG SIT', 'Perkemahan', 'Kemah Bakti Penggalang', 'Perkemahan tahunan di Coban Rondo mengasah kemandirian, ibadah berjamaah, tali-temali, dan survival santri.', 'https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=800&q=80', 'Seluruh Santri', 'Tahunan', 'amber', 'Lokasi: Coban Rondo | Peserta: 180 Santri | Pendamping: 12 Pembina'],
        ['KEG-02', 'PENJELAJAHAN & SURVIVAL ISLAMI', 'Jelajah Alam', 'Wide Game & Tracking', 'Uji keterampilan navigasi kompas, semapur, morse, dan tadabbur alam menyusuri lembah dan bukit Turen.', 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=800&q=80', 'Penggalang Rakit & Terap', 'Semesteran', 'emerald', 'Rute: 8 KM | Pos SKU: 6 Pos Uji | Nilai: Ukhuwah & Ketangkasan'],
        ['KEG-03', 'PELANTIKAN TINGKAT RAMU & RAKIT', 'Pelantikan SKU', 'Upacara Pelantikan Kenaikan Tingkat', 'Prosesi khidmat penyematan tanda tingkat Ramu, Rakit, dan Terap di hadapan Majelis Pembimbing Gugus Depan.', 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=800&q=80', 'Santri Lulus Ujian SKU', 'Tiap Triwulan', 'blue', 'Penyemat: Ka Mabigus | Lulusan: 45 Penggalang | Target: 100% SKU']
      ]
    },
    {
      name: 'LANDING_KARAKTER',
      headers: ['Kategori_Kode', 'Nomor_Urut', 'Istilah_Atau_Judul', 'Arti_Terjemahan', 'Penjelasan_Deskripsi', 'Ikon'],
      rows: [
        ['TRISATYA', '1', 'Kewajiban kepada Tuhan & NKRI', 'Menjalankan kewajibanku terhadap Tuhan Yang Maha Esa, Negara Kesatuan Republik Indonesia dan mengamalkan Pancasila', 'Dasar pengabdian spiritual dan cinta tanah air.', 'Award'],
        ['TRISATYA', '2', 'Menolong Sesama & Membangun Bangsa', 'Menolong sesama hidup dan ikut serta membangun masyarakat', 'Kepedulian sosial kemasyarakatan.', 'Award'],
        ['TRISATYA', '3', 'Menepati Dasa Darma', 'Menepati Dasa Darma', 'Komitmen mematuhi 10 kebajikan utama pramuka.', 'Award'],
        ['DASADARMA', '1', 'Taqwa', 'Taqwa kepada Tuhan Yang Maha Esa', 'Menjalankan perintah dan menjauhi larangan-Nya.', 'Star'],
        ['DASADARMA', '2', 'Cinta Alam', 'Cinta alam dan kasih sayang sesama manusia', 'Menjaga kelestarian lingkungan dan berempati.', 'Star'],
        ['DASADARMA', '3', 'Patriot Santun', 'Patriot yang sopan dan kesatria', 'Berjiwa kesatria, membela kebenaran, tutur kata santun.', 'Star'],
        ['KARAKTER_SIT', '1', 'Salimul Aqidah', 'Aqidah yang Bersih', 'Memiliki keyakinan tauhid yang murni, terbebas dari syirik.', 'Shield'],
        ['KARAKTER_SIT', '2', 'Shahihul Ibadah', 'Ibadah yang Benar', 'Menjalankan ibadah sesuai sunnah Rasulullah SAW.', 'HeartHandshake'],
        ['KARAKTER_SIT', '3', 'Matinul Khuluq', 'Akhlak yang Kokoh', 'Berakhlak mulia, berbakti kepada orang tua dan guru.', 'Sparkles']
      ]
    },
    {
      name: 'LANDING_REGU_PEMBINA',
      headers: ['Tipe_Data', 'ID', 'Nama_Lengkap_Atau_Regu', 'Gender', 'Gelar_Atau_Pinru', 'Jabatan_Atau_Anggota', 'Kontak_Atau_Slogan', 'Email_Atau_Emoji', 'URL_Foto_Atau_Lambang', 'Pesan_Motivasi'],
      rows: [
        ['PEMBINA', 'PEM-01', 'Kak Ainul Yaqin, S.Pd, LG', 'Pa', 'Pembina Mahir Penggalang (KML)', 'Ketua Gugus Depan Putra', '0812-3456-7890', 'ainul.yaqin@pramuka.sch.id', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80', 'Pramuka SIT mencetak generasi rabbani yang tangguh dan mandiri.'],
        ['PEMBINA', 'PEM-02', 'Kak Itsna Nuril Aini, S.Pd', 'Pi', 'Pembina Mahir Penggalang (KMD)', 'Ketua Gugus Depan Putri', '0813-9876-5432', 'itsna.nuril@pramuka.sch.id', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80', 'Keanggunan akhlak dan ketangguhan kepanduan mahkota pramuka putri.'],
        ['REGU_PA', 'REG-01', 'Regu Elang', 'Pa', 'Ahmad Fauzi', '8', 'Terbang Tinggi Pantang Menyerah', '🦅', '', ''],
        ['REGU_PI', 'REG-02', 'Regu Melati', 'Pi', 'Fathimah Azzahra', '8', 'Harum Berakhlak Mulia', '🌸', '', '']
      ]
    }
  ];

  landingDefs.forEach(function(def) {
    var sheet = ss.getSheetByName(def.name);
    if (!sheet) {
      sheet = ss.insertSheet(def.name);
    }
    sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]);
    sheet.getRange(1, 1, 1, def.headers.length).setBackground('#78350f').setFontColor('#ffffff').setFontWeight('bold');
    sheet.setFrozenRows(1);
    if (def.rows && def.rows.length > 0 && sheet.getLastRow() === 1) {
      sheet.getRange(2, 1, def.rows.length, def.headers.length).setValues(def.rows);
    } else if (def.name === 'LANDING_IDENTITAS' && def.rows && sheet.getLastRow() > 1) {
      var existingParams = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().map(function(r) {
        return String(r[0] || '').trim().toUpperCase();
      });
      var missingRows = def.rows.filter(function(r) {
        return existingParams.indexOf(String(r[0] || '').trim().toUpperCase()) === -1;
      });
      if (missingRows.length > 0) {
        sheet.getRange(sheet.getLastRow() + 1, 1, missingRows.length, def.headers.length).setValues(missingRows);
      }
    }
    sheet.autoResizeColumns(1, def.headers.length);
  });

  try {
    SpreadsheetApp.getUi().alert('Selamat! 4 Sheet Landing Page (LANDING_IDENTITAS lengkap dengan Kegiatan Akbar & Kurikulum SKU, LANDING_GALERI, LANDING_KARAKTER, LANDING_REGU_PEMBINA) berhasil dibuat/dilengkapi!');
  } catch (e) {}
  Logger.log('Sukses membuat/melengkapi 4 sheet landing page!');
}`;
                    navigator.clipboard.writeText(snippet);
                    setCopiedScript(true);
                    showToast('Kode setupLandingPageSheets() disalin ke clipboard!', 'success');
                    setTimeout(() => setCopiedScript(false), 2500);
                  }}
                  className="px-4 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-amber-950/40"
                >
                  {copiedScript ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4 text-amber-200" />}
                  <span>{copiedScript ? 'Kode Skrip Berhasil Disalin!' : 'Salin Kode Skrip 1-Klik'}</span>
                </button>
              </div>
            </div>

            {/* Solusi 2: Sambungkan Web App Pribadi Anda (Agar Tombol di Web Bisa Terus Dipakai) */}
            <div className="bg-stone-950 border border-emerald-700/60 rounded-2xl p-4 space-y-3.5 shadow-lg">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Solusi 2: Hubungkan Web App Pribadi (Agar Tombol di Web Berfungsi Otomatis)</span>
                </h4>
                <span className="text-[10px] bg-emerald-950 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-800/60">
                  Tombol 1-Klik Aktif
                </span>
              </div>
              <p className="text-[11px] text-stone-300 leading-relaxed">
                <strong className="text-amber-300">PENTING:</strong> Tombol 1-klik di aplikasi web hanya bisa menulis ke spreadsheet Anda jika diarahkan ke URL Web App hasil deploy dari akun Google Anda sendiri. Ikuti 4 langkah mudah berikut:
              </p>
              
              <ol className="list-decimal list-inside text-[11px] text-stone-200 space-y-2 pl-1 leading-relaxed bg-stone-900/70 p-3 rounded-xl border border-stone-800">
                <li>
                  Buka editor Apps Script dari Spreadsheet Anda (<a href={spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`} target="_blank" rel="noreferrer" className="text-amber-400 underline font-semibold">klik di sini</a>).
                </li>
                <li>
                  Pastikan kode skrip generator sudah ditempelkan di editor Apps Script (gunakan tombol <em>&ldquo;Salin Kode Skrip 1-Klik&rdquo;</em> di atas).
                </li>
                <li>
                  Klik tombol biru <strong>Terapkan (Deploy)</strong> di pojok kanan atas:
                  <ul className="list-disc list-inside pl-4 text-stone-300 text-[10.5px] mt-1 space-y-1">
                    <li>Pilih <strong>Penerapan baru (New deployment)</strong>.</li>
                    <li>Klik ikon roda gigi ⚙️ di samping kiri &rarr; pilih <strong>Aplikasi Web (Web app)</strong>.</li>
                    <li>Isi Deskripsi: <code className="text-amber-300">Pramuka Albashiroh</code>.</li>
                    <li><em>Jalankan sebagai</em>: <strong>Saya (email Anda)</strong>.</li>
                    <li><em>Yang memiliki akses</em>: <strong className="text-emerald-300">Siapa saja (Anyone)</strong>.</li>
                    <li>Klik tombol <strong>Terapkan (Deploy)</strong>.</li>
                  </ul>
                </li>
                <li>
                  Google akan menampilkan <strong>URL Aplikasi Web</strong> (berakhiran <code className="text-amber-300">/exec</code>). <strong>Salin URL tersebut</strong>, lalu tempelkan ke kolom input di bawah ini:
                </li>
              </ol>

              {/* Input URL Web App Baru & Tombol Eksekusi Langsung */}
              <div className="bg-stone-900 border border-emerald-800/60 rounded-xl p-3 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <label className="text-[11px] font-bold text-white flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-400" /> Tempelkan URL Web App Baru Anda:
                  </label>
                  {isDefaultGasUrl ? (
                    <span className="text-[10px] text-amber-400 font-semibold bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800/60">
                      ⚠️ Saat ini masih URL bawaan (Read-only)
                    </span>
                  ) : (
                    <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/60">
                      ✅ URL Kustom Terdeteksi
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={inputGasUrl}
                    onChange={(e) => setInputGasUrl(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="flex-1 bg-stone-950 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white placeholder-stone-500 font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleTestGasUrl(inputGasUrl)}
                    disabled={isTestingGas || !inputGasUrl.trim()}
                    className="px-3 py-2 bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-stone-200 rounded-xl text-xs font-semibold border border-stone-700 transition-all flex items-center justify-center gap-1 shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-sky-400 ${isTestingGas ? 'animate-spin' : ''}`} />
                    <span>{isTestingGas ? 'Menguji...' : 'Tes URL'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-800">
                  <span className="text-[10px] text-stone-400">
                    Klik tombol di samping untuk menyimpan URL sekaligus membuat 4 sheet secara otomatis &rarr;
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!inputGasUrl.trim() || !GasService.isValidGasUrl(inputGasUrl.trim())) {
                        showToast('Tempelkan URL Web App resmi berakhiran /exec terlebih dahulu.', 'warning');
                        return;
                      }
                      if (onUpdateGasWebAppUrl) {
                        onUpdateGasWebAppUrl(inputGasUrl.trim());
                      }
                      await handleSetupSheets(inputGasUrl.trim());
                    }}
                    disabled={isSettingUpSheets || isDefaultGasUrl}
                    className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2"
                  >
                    <Sparkles className={`w-4 h-4 text-emerald-200 ${isSettingUpSheets ? 'animate-spin' : ''}`} />
                    <span>{isSettingUpSheets ? 'Sedang Membuat 4 Sheet...' : 'Simpan URL & Buat 4 Sheet Sekarang'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-stone-800">
              <span className="text-stone-400 text-xs">
                Setelah menjalankan Solusi 1, klik <strong>&ldquo;Cek Status Lembar&rdquo;</strong> di atas untuk memverifikasi.
              </span>
              <button
                type="button"
                onClick={() => setIsSheetGuideModalOpen(false)}
                className="px-5 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-bold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
