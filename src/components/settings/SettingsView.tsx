import { useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  FileText,
  Lock,
  LogIn,
  LogOut,
  Palette,
  RotateCcw,
  Save,
  Sliders,
  Smartphone,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  OFFICIAL_TEST_AD_UNITS,
  isOfficialTestId,
  validateAdUnitId,
  validateAppId,
} from '../../ads/adConfig';
import type { CloudSyncStatus } from '../../store/usePublisherStore';
import { MATERIAL_SKINS } from '../../theme/skins';
import type {
  AdSdkConfig,
  AppSkinId,
  NotificationPreferences,
  UserProfile,
} from '../../types/publisher';
import { exportAndroidStudioProjectZip } from '../../utils/androidProjectExporter';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface SettingsViewProps {
  profile: UserProfile;
  adConfig: AdSdkConfig;
  notifications: NotificationPreferences;
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  authError: string | null;
  isOnline: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  pendingCount: number;
  onLogin: () => void;
  onLogout: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onSelectSkin: (skin: AppSkinId) => void;
  onToggleTheme: () => void;
  onUpdateAdConfig: (patch: Partial<AdSdkConfig>) => void;
  onResetAdDefaults: () => void;
  onUpdateNotifications: (patch: Partial<NotificationPreferences>) => void;
  onResetDemoStats: () => void;
  onOpenApkDeploy: () => void;
}

export function SettingsView({
  profile,
  adConfig,
  notifications,
  firebaseUser,
  authLoading,
  authError,
  isOnline,
  syncStatus,
  lastSyncedAt,
  pendingCount,
  onLogin,
  onLogout,
  onUpdateProfile,
  onSelectSkin,
  onToggleTheme,
  onUpdateAdConfig,
  onResetAdDefaults,
  onUpdateNotifications,
  onResetDemoStats,
  onOpenApkDeploy,
}: SettingsViewProps) {
  const [nameInput, setNameInput] = useState(profile.name);
  const [emailInput, setEmailInput] = useState(profile.email);
  const [pubNameInput, setPubNameInput] = useState(profile.publicationName);
  const [roleInput, setRoleInput] = useState(profile.role);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');
  const [exportingZip, setExportingZip] = useState(false);

  const [appIdInput, setAppIdInput] = useState(adConfig.customUnits.appId);
  const [bannerIdInput, setBannerIdInput] = useState(adConfig.customUnits.bannerUnitId);
  const [rewardedIdInput, setRewardedIdInput] = useState(
    adConfig.customUnits.rewardedUnitId
  );
  const [adConfigMessage, setAdConfigMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [legalTab, setLegalTab] = useState<'privacy' | 'policy'>('privacy');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: nameInput.trim() || profile.name,
      email: emailInput.trim() || profile.email,
      publicationName: pubNameInput.trim() || profile.publicationName,
      role: roleInput.trim() || profile.role,
    });
    setProfileSavedMsg('Profil publisher berhasil diperbarui.');
    window.setTimeout(() => setProfileSavedMsg(''), 3000);
  };

  const handleSaveAdUnits = (e: React.FormEvent) => {
    e.preventDefault();
    const appCheck = validateAppId(appIdInput);
    if (!appCheck.valid) {
      setAdConfigMessage({ type: 'error', text: appCheck.message ?? 'App ID tidak valid.' });
      return;
    }

    const bannerCheck = validateAdUnitId(bannerIdInput);
    if (!bannerCheck.valid) {
      setAdConfigMessage({
        type: 'error',
        text: `Banner ID: ${bannerCheck.message}`,
      });
      return;
    }

    const rewardedCheck = validateAdUnitId(rewardedIdInput);
    if (!rewardedCheck.valid) {
      setAdConfigMessage({
        type: 'error',
        text: `Rewarded ID: ${rewardedCheck.message}`,
      });
      return;
    }

    const hasNonTestId =
      !isOfficialTestId(appIdInput) ||
      !isOfficialTestId(bannerIdInput) ||
      !isOfficialTestId(rewardedIdInput);

    onUpdateAdConfig({
      customUnits: {
        appId: appIdInput.trim(),
        bannerUnitId: bannerIdInput.trim(),
        rewardedUnitId: rewardedIdInput.trim(),
      },
    });

    if (hasNonTestId && adConfig.testMode) {
      setAdConfigMessage({
        type: 'success',
        text: 'ID tersimpan. Karena Test Mode aktif, permintaan iklan tetap memakai ID Uji Coba resmi selama pengembangan.',
      });
    } else {
      setAdConfigMessage({
        type: 'success',
        text: 'Konfigurasi Ad Unit ID berhasil disimpan.',
      });
    }
  };

  const handleResetOfficialTestIds = () => {
    onResetAdDefaults();
    setAppIdInput(OFFICIAL_TEST_AD_UNITS.appId);
    setBannerIdInput(OFFICIAL_TEST_AD_UNITS.bannerUnitId);
    setRewardedIdInput(OFFICIAL_TEST_AD_UNITS.rewardedUnitId);
    setAdConfigMessage({
      type: 'success',
      text: 'Konfigurasi dikembalikan ke Official Google Test Ad Unit IDs dan Test Mode aktif.',
    });
  };

  const handleDownloadAndroidZip = async () => {
    setExportingZip(true);
    try {
      await exportAndroidStudioProjectZip(adConfig, profile);
    } finally {
      setExportingZip(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-1 max-w-2xl">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
          Pengaturan Aplikasi
        </h1>
        <p className="text-sm text-[var(--md-on-surface-variant)]">
          Atur akun Cloud Firestore, desain skin kekinian, ekspor proyek APK Android, konfigurasi Ad Unit ID, notifikasi, privasi, dan kebijakan.
        </p>
      </section>

      {/* Akun & Sinkronisasi Cloud (Firebase Auth + Cloud Firestore) */}
      <section className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {firebaseUser && isOnline ? (
              <Cloud className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
            ) : (
              <CloudOff className="w-5 h-5 text-[var(--md-on-surface-variant)]" aria-hidden="true" />
            )}
            <div>
              <h2 className="text-base font-semibold text-[var(--md-on-surface)]">
                Akun & Sinkronisasi Cloud (Firebase)
              </h2>
              <p className="text-xs text-[var(--md-on-surface-variant)]">
                Simpan statistik tayangan, target, dan pengaturan publisher secara real-time di Cloud Firestore dengan sinkronisasi otomatis saat kembali online.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            {isOnline ? (
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <Wifi className="w-4 h-4" aria-hidden="true" />
                <span>Online</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                <WifiOff className="w-4 h-4" aria-hidden="true" />
                <span>Offline ({pendingCount} antrean)</span>
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--md-outline)] bg-[var(--md-surface)]/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-sm font-semibold text-[var(--md-on-surface)] truncate">
              {firebaseUser
                ? `Masuk sebagai ${firebaseUser.displayName || firebaseUser.email}`
                : 'Belum terhubung ke akun Cloud'}
            </div>
            <div className="text-xs text-[var(--md-on-surface-variant)]">
              {firebaseUser ? (
                <>
                  {firebaseUser.email} · Status:{' '}
                  {!isOnline || syncStatus === 'queued-offline'
                    ? 'Menunggu koneksi untuk sinkronisasi otomatis'
                    : syncStatus === 'syncing'
                      ? 'Menyinkronkan...'
                      : 'Tersinkronisasi Real-time'}
                  {lastSyncedAt
                    ? ` (${new Date(lastSyncedAt).toLocaleTimeString('id-ID')})`
                    : ''}
                </>
              ) : (
                'Saat ini data disimpan aman di perangkat. Masuk dengan Google untuk sinkronisasi lintas perangkat.'
              )}
            </div>
          </div>

          {firebaseUser ? (
            <button
              type="button"
              disabled={authLoading}
              onClick={onLogout}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] text-sm font-semibold text-[var(--md-on-surface)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{authLoading ? 'Memproses...' : 'Keluar Akun'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authLoading || !isOnline}
              onClick={onLogin}
              className="min-h-[44px] px-4 py-2 rounded-xl btn-skin-gradient text-sm font-semibold transition-opacity hover:opacity-95 flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{authLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
            </button>
          )}
        </div>

        {authError && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200">
            {authError}
          </div>
        )}
      </section>

      {/* Skin Kekinian & Paket APK Android */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <section className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Palette className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[var(--md-on-surface)]">
                Desain Skin Kekinian
              </h2>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[36px] px-3 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface-container)] text-xs font-medium text-[var(--md-on-surface)]"
            >
              {profile.theme === 'dark' ? 'Mode Gelap Aktif' : 'Mode Terang Aktif'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {MATERIAL_SKINS.map((skin) => {
              const selected = profile.skin === skin.id;
              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => onSelectSkin(skin.id)}
                  className={`min-h-[68px] p-3.5 rounded-2xl border text-left transition-colors flex items-start gap-3 ${
                    selected
                      ? 'border-[var(--md-primary)] bg-[var(--md-primary-container)]/40'
                      : 'border-[var(--md-outline)] bg-[var(--md-surface)] hover:bg-[var(--md-surface-container)]'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-xl shrink-0 mt-0.5 flex items-center justify-center"
                    style={{ backgroundColor: skin.lightAccentHex }}
                    aria-hidden="true"
                  >
                    {selected && <span className="w-2.5 h-2.5 rounded-full bg-white" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--md-on-surface)]">
                      {skin.name}
                    </div>
                    <p className="text-xs text-[var(--md-on-surface-variant)] line-clamp-2 mt-0.5">
                      {skin.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container)] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[var(--md-on-surface)]">
                Instalasi Android & Ekspor Proyek APK
              </h2>
            </div>
            <p className="text-xs text-[var(--md-on-surface-variant)] leading-relaxed">
              Pasang Smart Publisher langsung ke layar utama Android sebagai aplikasi standalone (WebAPK), atau unduh paket proyek Android Studio (Kotlin + Material 3 + AdMob) untuk kompilasi file <code>app-debug.apk</code> melalui Gradle.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <PWAInstallButton variant="card" />
            <button
              type="button"
              disabled={exportingZip}
              onClick={handleDownloadAndroidZip}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{exportingZip ? 'Menyiapkan...' : 'Unduh Proyek APK (.zip)'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenApkDeploy}
            className="w-full min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[var(--md-primary)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            Buka Panduan Build & Deploy APK (GitHub Actions / TWA)
          </button>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* 1. Profil Pengguna */}
        <section className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--md-on-surface)]">
              Profil Pengguna
            </h2>
          </div>

          <div className="flex items-center gap-4 pb-2">
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl object-cover bg-slate-200 dark:bg-slate-800 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--md-on-surface)] truncate">
                {profile.name}
              </div>
              <div className="text-xs text-[var(--md-on-surface-variant)] truncate">
                {profile.email} · {profile.role}
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-medium text-[var(--md-on-surface-variant)]">
                <span>Nama Lengkap</span>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface)] text-sm text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium text-[var(--md-on-surface-variant)]">
                <span>Email Publisher</span>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface)] text-sm text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-medium text-[var(--md-on-surface-variant)]">
                <span>Nama Publikasi</span>
                <input
                  type="text"
                  value={pubNameInput}
                  onChange={(e) => setPubNameInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface)] text-sm text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium text-[var(--md-on-surface-variant)]">
                <span>Peran</span>
                <input
                  type="text"
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface)] text-sm text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold transition-colors flex items-center gap-2"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Simpan Profil</span>
              </button>

              {profileSavedMsg && (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {profileSavedMsg}
                </span>
              )}
            </div>
          </form>
        </section>

        {/* 2. Konfigurasi Ad Unit ID & Mode Pengujian */}
        <section className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Sliders className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[var(--md-on-surface)]">
                Konfigurasi Ad Unit ID
              </h2>
            </div>

            <button
              type="button"
              onClick={handleResetOfficialTestIds}
              className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[var(--md-primary)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset ID Uji Coba</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[var(--md-surface-container)] p-3.5 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
              <div>
                <div className="text-sm font-medium text-[var(--md-on-surface)]">
                  Test Mode (Wajib Saat Pengembangan)
                </div>
                <div className="text-xs text-[var(--md-on-surface-variant)]">
                  Mengisolasi permintaan iklan agar selalu memakai Test Unit ID resmi.
                </div>
              </div>
              <input
                type="checkbox"
                checked={adConfig.testMode}
                onChange={(e) => onUpdateAdConfig({ testMode: e.target.checked })}
                className="w-5 h-5 accent-[var(--md-primary)] rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px] border-t border-[var(--md-outline)] pt-2.5">
              <div>
                <div className="text-sm font-medium text-[var(--md-on-surface)]">
                  Aktifkan SDK Iklan
                </div>
                <div className="text-xs text-[var(--md-on-surface-variant)]">
                  Matikan untuk menguji seluruh alur konten tanpa SDK iklan aktif.
                </div>
              </div>
              <input
                type="checkbox"
                checked={adConfig.sdkEnabled}
                onChange={(e) => onUpdateAdConfig({ sdkEnabled: e.target.checked })}
                className="w-5 h-5 accent-[var(--md-primary)] rounded cursor-pointer shrink-0"
              />
            </label>
          </div>

          {!adConfig.testMode && (
            <div className="rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/30 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Perhatian: Test Mode dimatikan. Pastikan Anda tidak menggunakan ID iklan produksi selama tahap pengembangan atau pengujian internal.
              </span>
            </div>
          )}

          <form onSubmit={handleSaveAdUnits} className="space-y-3">
            <label className="block space-y-1 text-xs font-medium text-[var(--md-on-surface-variant)]">
              <span>Android App ID</span>
              <input
                type="text"
                value={appIdInput}
                onChange={(e) => setAppIdInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface)] font-mono text-xs text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-[var(--md-on-surface-variant)]">
              <span>Banner Ad Unit ID</span>
              <input
                type="text"
                value={bannerIdInput}
                onChange={(e) => setBannerIdInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface)] font-mono text-xs text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-[var(--md-on-surface-variant)]">
              <span>Rewarded Ad Unit ID</span>
              <input
                type="text"
                value={rewardedIdInput}
                onChange={(e) => setRewardedIdInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface)] font-mono text-xs text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
              />
            </label>

            {adConfigMessage && (
              <div
                className={`text-xs flex items-start gap-2 rounded-xl p-3 ${
                  adConfigMessage.type === 'error'
                    ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                    : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{adConfigMessage.text}</span>
              </div>
            )}

            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold transition-colors flex items-center gap-2"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Simpan Konfigurasi Ad Unit</span>
            </button>
          </form>
        </section>

        {/* 3. Pengaturan Notifikasi */}
        <section className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--md-on-surface)]">
              Pengaturan Notifikasi
            </h2>
          </div>

          <div className="divide-y divide-[var(--md-outline)]">
            <label className="py-3 first:pt-1 flex items-center justify-between gap-3 cursor-pointer min-h-[52px]">
              <div>
                <div className="text-sm font-medium text-[var(--md-on-surface)]">
                  Konten dan Artikel Baru
                </div>
                <div className="text-xs text-[var(--md-on-surface-variant)]">
                  Kirim pengingat saat publikasi editorial baru tersedia.
                </div>
              </div>
              <input
                type="checkbox"
                checked={notifications.newArticles}
                onChange={(e) =>
                  onUpdateNotifications({ newArticles: e.target.checked })
                }
                className="w-5 h-5 accent-[var(--md-primary)] rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="py-3 flex items-center justify-between gap-3 cursor-pointer min-h-[52px]">
              <div>
                <div className="text-sm font-medium text-[var(--md-on-surface)]">
                  Ringkasan Pendapatan Harian
                </div>
                <div className="text-xs text-[var(--md-on-surface-variant)]">
                  Rekap tayangan banner, rewarded, dan estimasi pendapatan.
                </div>
              </div>
              <input
                type="checkbox"
                checked={notifications.dailyRevenueDigest}
                onChange={(e) =>
                  onUpdateNotifications({ dailyRevenueDigest: e.target.checked })
                }
                className="w-5 h-5 accent-[var(--md-primary)] rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="py-3 flex items-center justify-between gap-3 cursor-pointer min-h-[52px]">
              <div>
                <div className="text-sm font-medium text-[var(--md-on-surface)]">
                  Peringatan Kebijakan Jaringan Iklan
                </div>
                <div className="text-xs text-[var(--md-on-surface-variant)]">
                  Notifikasi segera terkait pembaruan kepatuhan publisher.
                </div>
              </div>
              <input
                type="checkbox"
                checked={notifications.adPolicyAlerts}
                onChange={(e) =>
                  onUpdateNotifications({ adPolicyAlerts: e.target.checked })
                }
                className="w-5 h-5 accent-[var(--md-primary)] rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="py-3 last:pb-1 flex items-center justify-between gap-3 cursor-pointer min-h-[52px]">
              <div>
                <div className="text-sm font-medium text-[var(--md-on-surface)]">
                  Notifikasi Target Tayangan Tercapai
                </div>
                <div className="text-xs text-[var(--md-on-surface-variant)]">
                  Tampilkan pemberitahuan saat jumlah tayangan aktual mencapai target aktif.
                </div>
              </div>
              <input
                type="checkbox"
                checked={notifications.impressionTargetReached}
                onChange={(e) =>
                  onUpdateNotifications({ impressionTargetReached: e.target.checked })
                }
                className="w-5 h-5 accent-[var(--md-primary)] rounded cursor-pointer shrink-0"
              />
            </label>
          </div>
        </section>

        {/* 4. Informasi Privasi & Kebijakan Penggunaan Aplikasi */}
        <section className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {legalTab === 'privacy' ? (
                <Lock className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
              ) : (
                <FileText className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
              )}
              <h2 className="text-base font-semibold text-[var(--md-on-surface)]">
                Privasi & Kebijakan
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--md-surface-container)]">
              <button
                type="button"
                onClick={() => setLegalTab('privacy')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors ${
                  legalTab === 'privacy'
                    ? 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] shadow-sm'
                    : 'text-[var(--md-on-surface-variant)]'
                }`}
              >
                Informasi Privasi
              </button>
              <button
                type="button"
                onClick={() => setLegalTab('policy')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors ${
                  legalTab === 'policy'
                    ? 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] shadow-sm'
                    : 'text-[var(--md-on-surface-variant)]'
                }`}
              >
                Kebijakan Aplikasi
              </button>
            </div>
          </div>

          {legalTab === 'privacy' ? (
            <div className="space-y-3 text-xs text-[var(--md-on-surface-variant)] leading-relaxed">
              <label className="rounded-2xl bg-[var(--md-surface-container)] p-3.5 flex items-center justify-between gap-3 cursor-pointer min-h-[48px]">
                <div>
                  <div className="text-sm font-medium text-[var(--md-on-surface)]">
                    Iklan Terpersonalisasi (Opsional)
                  </div>
                  <div className="text-xs text-[var(--md-on-surface-variant)]">
                    Nonaktifkan untuk meminta iklan kontekstual tanpa pelacakan minat pribadi.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={adConfig.personalizedAds}
                  onChange={(e) =>
                    onUpdateAdConfig({ personalizedAds: e.target.checked })
                  }
                  className="w-5 h-5 accent-[var(--md-primary)] rounded cursor-pointer shrink-0"
                />
              </label>

              <p>
                Smart Publisher hanya menyimpan preferensi profil, skin visual, konfigurasi Ad Unit ID, serta riwayat bacaan secara lokal di perangkat Anda. Kami tidak menjual data pribadi pembaca kepada pihak ketiga.
              </p>
              <p>
                Saat SDK iklan resmi aktif, permintaan iklan tunduk pada pilihan persetujuan Anda di atas dan hanya menggunakan pengenal iklan uji coba selama Test Mode aktif.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs text-[var(--md-on-surface-variant)] leading-relaxed">
              <p>
                <strong className="text-[var(--md-on-surface)]">
                  1. Kepatuhan Jaringan Iklan:
                </strong>{' '}
                Publisher dilarang mendorong klik iklan, menyematkan klik otomatis, memanipulasi jumlah tayangan, atau menyembunyikan iklan di balik tombol navigasi.
              </p>
              <p>
                <strong className="text-[var(--md-on-surface)]">
                  2. Transparansi Rewarded Ads:
                </strong>{' '}
                Imbalan hanya diberikan setelah pengguna memilih secara sukarela untuk menonton iklan hingga selesai.
              </p>
              <p>
                <strong className="text-[var(--md-on-surface)]">
                  3. Integritas Pengembangan:
                </strong>{' '}
                ID iklan produksi dilarang digunakan selama pengujian. Gunakan tombol reset statistik di bawah bila ingin mengulang data simulasi.
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onResetDemoStats}
                  className="min-h-[40px] px-3.5 rounded-xl border border-[var(--md-outline)] text-xs font-medium text-[var(--md-on-surface)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  Atur Ulang Statistik Dasbor
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
