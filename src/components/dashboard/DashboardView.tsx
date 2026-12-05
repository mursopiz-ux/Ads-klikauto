import { useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  Cloud,
  CloudOff,
  DollarSign,
  Download,
  Eye,
  LogIn,
  Palette,
  PlayCircle,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AD_REVENUE_RATES_USD } from '../../ads/adConfig';
import type { CloudSyncStatus } from '../../store/usePublisherStore';
import { MATERIAL_SKINS } from '../../theme/skins';
import type {
  AdSdkConfig,
  AppSkinId,
  AppTab,
  PublisherMetrics,
  TargetImpressionOption,
  UserProfile,
} from '../../types/publisher';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { TargetImpressionCard } from './TargetImpressionCard';

interface DashboardViewProps {
  metrics: PublisherMetrics;
  adConfig: AdSdkConfig;
  profile: UserProfile;
  isOnline: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  pendingCount: number;
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  onLogin: () => void;
  onNavigate: (tab: AppTab) => void;
  onSelectSkin: (skin: AppSkinId) => void;
  onSelectTarget: (target: TargetImpressionOption) => void;
  onDismissTargetNotification: () => void;
  onTriggerRewardedTest: () => void;
  onOpenApkDeploy: () => void;
}

function formatIdr(usd: number): string {
  const idr = Math.round(usd * AD_REVENUE_RATES_USD.usdToIdrRate);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(idr);
}

export function DashboardView({
  metrics,
  adConfig,
  profile,
  isOnline,
  syncStatus,
  lastSyncedAt,
  pendingCount,
  firebaseUser,
  authLoading,
  onLogin,
  onNavigate,
  onSelectSkin,
  onSelectTarget,
  onDismissTargetNotification,
  onTriggerRewardedTest,
  onOpenApkDeploy,
}: DashboardViewProps) {
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(
    metrics.dailyHistory.length - 1
  );

  const totalImpressions = metrics.bannerImpressions + metrics.rewardedCompletions;
  const dailyImpressions =
    metrics.dailyBannerImpressions + metrics.dailyRewardedCompletions;
  const maxDailyImpressions = Math.max(
    ...metrics.dailyHistory.map((d) => d.bannerImpressions + d.rewardedImpressions),
    1
  );
  const selectedDay =
    metrics.dailyHistory[selectedDayIndex] ??
    metrics.dailyHistory[metrics.dailyHistory.length - 1];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
            {profile.publicationName} · Ringkasan Publisher
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)] text-balance">
            Dasbor Performa dan Monetisasi
          </h1>
          <p className="text-sm text-[var(--md-on-surface-variant)]">
            Pantau keterlibatan pembaca, pencapaian Target Impression, dan tayangan iklan resmi dalam satu tampilan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('content')}
            className="min-h-[44px] px-4 py-2 rounded-2xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Buka Konten</span>
          </button>

          <button
            type="button"
            onClick={onTriggerRewardedTest}
            className="min-h-[44px] px-4 py-2 rounded-2xl btn-skin-gradient text-sm font-semibold transition-opacity hover:opacity-95 flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm"
          >
            <PlayCircle className="w-4 h-4" aria-hidden="true" />
            <span>Tonton Iklan Rewarded</span>
          </button>
        </div>
      </section>

      {/* Modern Skin & Android Quick Bar */}
      <section
        aria-label="Skin tampilan dan paket Android"
        className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--md-on-surface)]">
            <Palette className="w-4 h-4 text-[var(--md-primary)]" aria-hidden="true" />
            <span>Skin Kekinian:</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {MATERIAL_SKINS.map((skin) => {
              const active = profile.skin === skin.id;
              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => onSelectSkin(skin.id)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] border border-[var(--md-primary)]'
                      : 'bg-transparent text-[var(--md-on-surface-variant)] hover:bg-black/5 dark:hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                    style={{ backgroundColor: skin.lightAccentHex }}
                    aria-hidden="true"
                  />
                  <span>{skin.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={onOpenApkDeploy}
            className="min-h-[44px] px-3.5 rounded-full border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] text-xs font-semibold text-[var(--md-on-surface)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download & Deploy APK</span>
          </button>
        </div>
      </section>

      {/* Target Impression Card */}
      <TargetImpressionCard
        metrics={metrics}
        adConfig={adConfig}
        onSelectTarget={onSelectTarget}
        onDismissNotification={onDismissTargetNotification}
      />

      {/* Primary KPI Strip */}
      <section aria-label="Statistik utama" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <article className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-3">
          <div className="flex items-center justify-between text-[var(--md-on-surface-variant)]">
            <span className="text-sm font-medium">Jumlah Pengguna</span>
            <Users className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight tabular-nums text-[var(--md-on-surface)]">
              {metrics.activeUsersToday.toLocaleString('id-ID')}
            </div>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 tabular-nums">
              Aktif hari ini · {metrics.totalRegisteredUsers.toLocaleString('id-ID')} total terdaftar
            </p>
          </div>
        </article>

        <article className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-3">
          <div className="flex items-center justify-between text-[var(--md-on-surface-variant)]">
            <span className="text-sm font-medium">Tayangan Iklan</span>
            <Eye className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight tabular-nums text-[var(--md-on-surface)]">
              {totalImpressions.toLocaleString('id-ID')}
            </div>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 tabular-nums">
              Hari ini: {dailyImpressions.toLocaleString('id-ID')} ·{' '}
              {metrics.bannerImpressions.toLocaleString('id-ID')} banner ·{' '}
              {metrics.rewardedCompletions.toLocaleString('id-ID')} rewarded
            </p>
          </div>
        </article>

        <article className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-3">
          <div className="flex items-center justify-between text-[var(--md-on-surface-variant)]">
            <span className="text-sm font-medium">Estimasi Pendapatan</span>
            <DollarSign className="w-5 h-5 text-emerald-500 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight tabular-nums text-[var(--md-on-surface)]">
              ${metrics.estimatedRevenueUsd.toFixed(2)}
            </div>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 tabular-nums">
              Sekitar {formatIdr(metrics.estimatedRevenueUsd)} · Berdasarkan tayangan aktual
            </p>
          </div>
        </article>
      </section>

      {/* Main Analytics + Connection & SDK Status Split */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* 7-Day Interactive Bar Chart */}
        <div className="lg:col-span-2 rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--md-on-surface)]">
                Tren Tayangan 7 Hari Terakhir
              </h2>
              <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
                Ketuk batang harian untuk melihat rincian pengguna, banner, dan rewarded.
              </p>
            </div>
            {selectedDay && (
              <div className="text-right tabular-nums">
                <div className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                  {selectedDay.dateLabel}
                </div>
                <div className="text-sm font-semibold text-[var(--md-on-surface)]">
                  {(selectedDay.bannerImpressions + selectedDay.rewardedImpressions).toLocaleString('id-ID')}{' '}
                  tayangan · ${selectedDay.revenueUsd.toFixed(2)}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 pt-4">
            {metrics.dailyHistory.map((day, idx) => {
              const total = day.bannerImpressions + day.rewardedImpressions;
              const heightPct = Math.max(12, Math.round((total / maxDailyImpressions) * 100));
              const isSelected = idx === selectedDayIndex;
              return (
                <button
                  key={day.dateLabel}
                  type="button"
                  onClick={() => setSelectedDayIndex(idx)}
                  className="h-full flex flex-col items-center justify-end gap-2 group focus:outline-none"
                >
                  <span className="text-[11px] font-mono tabular-nums text-[var(--md-on-surface-variant)] opacity-80 group-hover:opacity-100">
                    {total}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[36px] rounded-t-xl transition-colors ${
                        isSelected
                          ? 'bg-[var(--md-primary)]'
                          : 'bg-[var(--md-primary-container)] opacity-75 group-hover:opacity-100'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-[11px] whitespace-nowrap ${
                      isSelected
                        ? 'font-semibold text-[var(--md-on-surface)]'
                        : 'text-[var(--md-on-surface-variant)]'
                    }`}
                  >
                    {day.dateLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedDay && (
            <div className="pt-3 border-t border-[var(--md-outline)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--md-on-surface-variant)] tabular-nums">
              <span>Pengguna aktif: {selectedDay.users.toLocaleString('id-ID')}</span>
              <span>Banner: {selectedDay.bannerImpressions.toLocaleString('id-ID')}</span>
              <span>Rewarded: {selectedDay.rewardedImpressions.toLocaleString('id-ID')}</span>
            </div>
          )}
        </div>

        {/* Connection, Cloud Sync & Ad Integration Status */}
        <div className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container)] p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[var(--md-on-surface)]">
              <ShieldCheck className="w-5 h-5 text-[var(--md-primary)] shrink-0" />
              <h2 className="text-base font-semibold">Status Koneksi & Integrasi</h2>
            </div>

            <div className="divide-y divide-[var(--md-outline)] text-sm">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[var(--md-on-surface-variant)]">Status Koneksi</span>
                <span
                  className={`font-medium flex items-center gap-1.5 ${
                    isOnline
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {isOnline ? (
                    <Wifi className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{isOnline ? 'Online (Wi-Fi / Seluler)' : 'Offline'}</span>
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[var(--md-on-surface-variant)]">Database Cloud</span>
                <span className="font-medium text-[var(--md-on-surface)] flex items-center gap-1.5 text-right">
                  {firebaseUser ? (
                    <Cloud className="w-4 h-4 text-[var(--md-primary)] shrink-0" aria-hidden="true" />
                  ) : (
                    <CloudOff className="w-4 h-4 text-[var(--md-on-surface-variant)] shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {!firebaseUser
                      ? 'Mode Lokal'
                      : !isOnline || syncStatus === 'queued-offline'
                        ? `Antrean Offline (${pendingCount})`
                        : syncStatus === 'syncing'
                          ? 'Menyinkronkan...'
                          : 'Tersinkron Real-time'}
                  </span>
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[var(--md-on-surface-variant)]">Integrasi Iklan</span>
                <span className="font-medium text-[var(--md-on-surface)]">
                  {adConfig.sdkEnabled
                    ? adConfig.testMode
                      ? 'SDK Aktif · Test Ads Resmi'
                      : 'SDK Aktif · Unit Kustom'
                    : 'SDK Nonaktif'}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[var(--md-on-surface-variant)]">Artikel Dibaca</span>
                <span className="font-medium tabular-nums text-[var(--md-on-surface)]">
                  {metrics.readArticleIds.length} artikel
                </span>
              </div>
            </div>

            {lastSyncedAt && firebaseUser && (
              <p className="text-[11px] text-[var(--md-on-surface-variant)] tabular-nums">
                Sinkronisasi terakhir:{' '}
                {new Date(lastSyncedAt).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </p>
            )}
          </div>

          <div className="space-y-2">
            {!firebaseUser && (
              <button
                type="button"
                disabled={authLoading || !isOnline}
                onClick={onLogin}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] text-sm font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {authLoading
                    ? 'Menghubungkan Akun...'
                    : 'Hubungkan Cloud Firestore (Google)'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-[var(--md-surface-container-high)] border border-[var(--md-outline)] text-sm font-medium text-[var(--md-on-surface)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-between"
            >
              <span>Kelola Ad Unit, Cloud & APK</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Recent Ethical Ad Events & Activity History */}
      <section className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--md-on-surface)]">
              Riwayat Aktivitas & Tayangan SDK
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Mencatat interaksi sah dari SDK jaringan iklan resmi tanpa klik otomatis atau manipulasi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ads')}
            className="min-h-[44px] px-3 text-sm font-medium text-[var(--md-primary)] hover:underline whitespace-nowrap"
          >
            Pusat Iklan
          </button>
        </div>

        {metrics.recentEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--md-outline)] p-5 text-center space-y-2">
            <p className="text-sm font-medium text-[var(--md-on-surface)]">
              Belum ada tayangan SDK baru pada sesi hari ini.
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Buka halaman Konten untuk memuat Banner Ad resmi atau tonton Rewarded Ad secara sukarela guna melihat progres Target Impression bertambah.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--md-outline)] text-xs text-[var(--md-on-surface-variant)]">
                  <th className="py-2.5 pr-4 font-medium">Format</th>
                  <th className="py-2.5 pr-4 font-medium">Penempatan</th>
                  <th className="py-2.5 pr-4 font-medium">Ad Unit ID</th>
                  <th className="py-2.5 pr-4 font-medium">Lingkungan</th>
                  <th className="py-2.5 text-right font-medium">Estimasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--md-outline)]">
                {metrics.recentEvents.slice(0, 5).map((ev) => (
                  <tr key={ev.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-medium text-[var(--md-on-surface)] whitespace-nowrap">
                      {ev.format === 'rewarded' ? 'Rewarded Ad' : 'Banner Ad'}
                    </td>
                    <td className="py-3 pr-4 text-[var(--md-on-surface-variant)] whitespace-nowrap">
                      {ev.placement}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[var(--md-on-surface-variant)] whitespace-nowrap">
                      {ev.adUnitId}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[var(--md-on-surface-variant)] whitespace-nowrap">
                      {ev.isTestMode ? 'Test Mode' : 'Produksi'}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-[var(--md-on-surface)] whitespace-nowrap">
                      +${ev.estimatedRevenueUsd.toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
