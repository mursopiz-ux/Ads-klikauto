import type { ReactNode } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  Megaphone,
  Moon,
  Settings,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { CloudSyncStatus } from '../../store/usePublisherStore';
import { MATERIAL_SKINS } from '../../theme/skins';
import type { AppSkinId, AppTab, UserProfile } from '../../types/publisher';
import { OfflineIndicator } from '../pwa/OfflineIndicator';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  profile: UserProfile;
  onToggleTheme: () => void;
  onSelectSkin: (skin: AppSkinId) => void;
  testMode: boolean;
  sdkEnabled: boolean;
  isOnline: boolean;
  syncStatus: CloudSyncStatus;
  pendingCount: number;
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  onLogin: () => void;
  onLogout: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: typeof BarChart3;
}> = [
  { id: 'dashboard', label: 'Dasbor', icon: BarChart3 },
  { id: 'content', label: 'Konten', icon: BookOpen },
  { id: 'ads', label: 'Iklan', icon: Megaphone },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

function getSyncLabel(syncStatus: CloudSyncStatus, isOnline: boolean): string {
  if (!isOnline) return 'Offline · Antrean Lokal';
  switch (syncStatus) {
    case 'synced':
      return 'Cloud Tersinkron';
    case 'syncing':
      return 'Menyinkronkan...';
    case 'queued-offline':
      return 'Menunggu Sinkronisasi';
    case 'error':
      return 'Gangguan Sinkronisasi';
    default:
      return 'Mode Lokal';
  }
}

export function AppShell({
  activeTab,
  onSelectTab,
  profile,
  onToggleTheme,
  onSelectSkin,
  testMode,
  sdkEnabled,
  isOnline,
  syncStatus,
  pendingCount,
  firebaseUser,
  authLoading,
  onLogin,
  onLogout,
  children,
}: AppShellProps) {
  const syncLabel = getSyncLabel(syncStatus, isOnline);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      {/* Desktop / Tablet Material Design 3 Navigation Rail / Drawer */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--md-outline)] bg-[var(--md-surface-container)]/75 px-4 py-5 overflow-y-auto">
        <div className="px-3 pb-5">
          <span className="font-display text-lg font-bold tracking-tight text-[var(--md-on-surface)] whitespace-nowrap">
            Smart Publisher
          </span>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-[48px] px-4 rounded-full flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                    : 'text-[var(--md-on-surface-variant)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quick Material You Skin Switcher, Connection, Cloud & Android Install */}
        <div className="pt-4 mt-4 border-t border-[var(--md-outline)] space-y-4 px-2">
          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--md-on-surface-variant)]">
              Skin Tampilan
            </div>
            <div className="flex items-center gap-2">
              {MATERIAL_SKINS.map((skin) => {
                const selected = profile.skin === skin.id;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => onSelectSkin(skin.id)}
                    aria-label={`Pilih skin ${skin.name}`}
                    title={skin.name}
                    className={`w-9 h-9 rounded-full border-2 transition-transform flex items-center justify-center ${
                      selected
                        ? 'border-[var(--md-on-surface)] scale-105'
                        : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: skin.lightAccentHex }}
                  >
                    {selected && <span className="w-2.5 h-2.5 rounded-full bg-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          <PWAInstallButton variant="card" />

          {/* Connection & Cloud Sync Status */}
          <div className="rounded-2xl border border-[var(--md-outline)] bg-[var(--md-surface)]/60 p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--md-on-surface)]">
                {isOnline ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                )}
                <span>{isOnline ? 'Online' : 'Offline'}</span>
              </span>
              <span className="text-[var(--md-on-surface-variant)] flex items-center gap-1 truncate">
                {firebaseUser && isOnline ? (
                  <Cloud className="w-3.5 h-3.5 text-[var(--md-primary)] shrink-0" aria-hidden="true" />
                ) : (
                  <CloudOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{syncLabel}</span>
              </span>
            </div>

            {firebaseUser ? (
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--md-outline)]">
                <span className="truncate text-[11px] text-[var(--md-on-surface-variant)]">
                  {firebaseUser.email}
                </span>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onLogout}
                  className="text-[11px] font-semibold text-[var(--md-primary)] hover:underline flex items-center gap-1 shrink-0 disabled:opacity-60"
                >
                  <LogOut className="w-3 h-3" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authLoading || !isOnline}
                onClick={onLogin}
                className="w-full min-h-[36px] px-2.5 rounded-xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{authLoading ? 'Menghubungkan...' : 'Masuk Google Cloud'}</span>
              </button>
            )}
          </div>

          <div className="text-xs text-[var(--md-on-surface-variant)] space-y-0.5">
            <div className="font-medium text-[var(--md-on-surface)]">
              {sdkEnabled ? (testMode ? 'SDK: Mode Uji Coba' : 'SDK: Mode Produksi') : 'SDK: Nonaktif'}
            </div>
            <div className="truncate">{profile.publicationName}</div>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            className="w-full min-h-[44px] flex items-center gap-3 rounded-2xl p-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-left"
          >
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover bg-slate-200 dark:bg-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-medium text-[var(--md-on-surface)] truncate">
                {profile.name}
              </div>
              <div className="text-xs text-[var(--md-on-surface-variant)] truncate">
                {profile.role}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top App Bar: Strict 3-zone contract */}
        <header className="sticky top-0 z-30 h-12 md:h-16 bg-[var(--md-surface)]/85 backdrop-blur-xl border-b border-[var(--md-outline)] px-4 md:px-8 flex items-center justify-between gap-8">
          <div className="md:hidden flex items-center gap-2 min-w-0">
            <span className="font-display text-base font-bold tracking-tight text-[var(--md-on-surface)] whitespace-nowrap shrink-0">
              Smart Publisher
            </span>
            <span
              className={`text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 ${
                isOnline ? 'text-emerald-500' : 'text-amber-500'
              }`}
            >
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isOnline ? 'Online' : 'Offline'}</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--md-on-surface-variant)]">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[var(--md-on-surface)] ${
                  activeTab === item.id
                    ? 'text-[var(--md-primary)] font-semibold underline underline-offset-8 decoration-2'
                    : ''
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                profile.theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'
              }
              className="min-h-[44px] min-w-[44px] md:px-3.5 rounded-full border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)] transition-colors flex items-center justify-center gap-2 text-xs font-medium whitespace-nowrap shrink-0"
            >
              {profile.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Mode Terang</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Mode Gelap</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Android Material Design 3 Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi bawah Android"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[62px] pb-safe bg-[var(--md-surface-container)]/95 backdrop-blur-xl border-t border-[var(--md-outline)] grid grid-cols-4 items-center px-2"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-center transition-colors"
            >
              <span
                className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                  isActive
                    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                    : 'text-[var(--md-on-surface-variant)]'
                }`}
              >
                <Icon className="w-[19px] h-[19px]" aria-hidden="true" />
              </span>
              <span
                className={`text-[11px] leading-tight whitespace-nowrap ${
                  isActive
                    ? 'font-semibold text-[var(--md-on-surface)]'
                    : 'font-medium text-[var(--md-on-surface-variant)]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator
        isOnline={isOnline}
        syncStatus={syncStatus}
        pendingCount={pendingCount}
      />
    </div>
  );
}
