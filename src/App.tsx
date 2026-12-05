import { useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { AdsCenterView } from './components/ads/AdsCenterView';
import { RewardedAdModal } from './components/ads/RewardedAdModal';
import { ContentView } from './components/content/ContentView';
import { DashboardView } from './components/dashboard/DashboardView';
import { AppShell } from './components/layout/AppShell';
import { ApkDeployModal } from './components/pwa/ApkDeployModal';
import { SettingsView } from './components/settings/SettingsView';
import { usePublisherStore } from './store/usePublisherStore';
import type { AppTab, Article } from './types/publisher';

interface RewardModalState {
  open: boolean;
  placement: string;
  title: string;
  description: string;
  unlockArticleId?: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [apkDeployOpen, setApkDeployOpen] = useState<boolean>(false);
  const [rewardModal, setRewardModal] = useState<RewardModalState>({
    open: false,
    placement: 'dashboard_voluntary_support',
    title: 'Dukung Publisher Secara Sukarela',
    description:
      'Tonton satu iklan singkat untuk menambahkan tayangan rewarded sah ke statistik dasbor Anda.',
  });

  const {
    adConfig,
    metrics,
    profile,
    notifications,
    firebaseUser,
    authLoading,
    authError,
    isOnline,
    syncStatus,
    lastSyncedAt,
    pendingCount,
    loginWithGoogle,
    logout,
    recordBannerImpression,
    recordRewardedCompletion,
    setImpressionTarget,
    dismissTargetNotification,
    markArticleRead,
    updateAdConfig,
    resetAdConfigToTestDefaults,
    updateProfile,
    toggleTheme,
    setSkin,
    updateNotifications,
    resetDemoMetrics,
  } = usePublisherStore();

  const openGeneralRewarded = () => {
    setRewardModal({
      open: true,
      placement:
        activeTab === 'ads'
          ? 'ads_center_voluntary_test'
          : 'dashboard_voluntary_support',
      title: 'Tonton Rewarded Ad Sukarela',
      description:
        'Penayangan ini bersifat sukarela untuk menguji alur iklan berhadiah dan mencatat tayangan resmi.',
      unlockArticleId: undefined,
    });
  };

  const openArticleUnlockRewarded = (article: Article) => {
    setRewardModal({
      open: true,
      placement: `article_unlock_${article.id}`,
      title: `Buka "${article.exclusiveTakeawayTitle}"`,
      description:
        'Tonton satu iklan berhadiah hingga selesai untuk membuka daftar checklist praktis pada artikel ini.',
      unlockArticleId: article.id,
    });
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      profile={profile}
      onToggleTheme={toggleTheme}
      onSelectSkin={setSkin}
      testMode={adConfig.testMode}
      sdkEnabled={adConfig.sdkEnabled}
      isOnline={isOnline}
      syncStatus={syncStatus}
      pendingCount={pendingCount}
      firebaseUser={firebaseUser}
      authLoading={authLoading}
      onLogin={loginWithGoogle}
      onLogout={logout}
    >
      {/* Global Target Achieved Toast when user is outside Dashboard */}
      {activeTab !== 'dashboard' &&
        metrics.targetImpression.achievedNotificationVisible && (
          <div
            role="status"
            className="mb-5 rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <BellRing
                className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-medium text-[var(--md-on-surface)] truncate">
                Target {metrics.targetImpression.activeTarget.toLocaleString('id-ID')}{' '}
                impressions tercapai hari ini.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="min-h-[36px] px-3 rounded-xl text-xs font-semibold text-[var(--md-primary)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                Lihat Dasbor
              </button>
              <button
                type="button"
                onClick={dismissTargetNotification}
                aria-label="Tutup notifikasi"
                className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      {activeTab === 'dashboard' && (
        <DashboardView
          metrics={metrics}
          adConfig={adConfig}
          profile={profile}
          isOnline={isOnline}
          syncStatus={syncStatus}
          lastSyncedAt={lastSyncedAt}
          pendingCount={pendingCount}
          firebaseUser={firebaseUser}
          authLoading={authLoading}
          onLogin={loginWithGoogle}
          onNavigate={setActiveTab}
          onSelectSkin={setSkin}
          onSelectTarget={setImpressionTarget}
          onDismissTargetNotification={dismissTargetNotification}
          onTriggerRewardedTest={openGeneralRewarded}
          onOpenApkDeploy={() => setApkDeployOpen(true)}
        />
      )}

      {activeTab === 'content' && (
        <ContentView
          adConfig={adConfig}
          readArticleIds={metrics.readArticleIds}
          unlockedArticleIds={metrics.unlockedArticleIds}
          onMarkRead={markArticleRead}
          onImpressionRecorded={recordBannerImpression}
          onRequestRewardedUnlock={openArticleUnlockRewarded}
          onNavigateSettings={() => setActiveTab('settings')}
        />
      )}

      {activeTab === 'ads' && (
        <AdsCenterView
          adConfig={adConfig}
          onUpdateAdConfig={updateAdConfig}
          onImpressionRecorded={recordBannerImpression}
          onTriggerRewardedAd={openGeneralRewarded}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          profile={profile}
          adConfig={adConfig}
          notifications={notifications}
          firebaseUser={firebaseUser}
          authLoading={authLoading}
          authError={authError}
          isOnline={isOnline}
          syncStatus={syncStatus}
          lastSyncedAt={lastSyncedAt}
          pendingCount={pendingCount}
          onLogin={loginWithGoogle}
          onLogout={logout}
          onUpdateProfile={updateProfile}
          onSelectSkin={setSkin}
          onToggleTheme={toggleTheme}
          onUpdateAdConfig={updateAdConfig}
          onResetAdDefaults={resetAdConfigToTestDefaults}
          onUpdateNotifications={updateNotifications}
          onResetDemoStats={resetDemoMetrics}
          onOpenApkDeploy={() => setApkDeployOpen(true)}
        />
      )}

      <ApkDeployModal
        open={apkDeployOpen}
        adConfig={adConfig}
        profile={profile}
        onClose={() => setApkDeployOpen(false)}
      />

      <RewardedAdModal
        open={rewardModal.open}
        placement={rewardModal.placement}
        rewardTitle={rewardModal.title}
        rewardDescription={rewardModal.description}
        adConfig={adConfig}
        onClose={() => setRewardModal((prev) => ({ ...prev, open: false }))}
        onRewardEarned={(placement, watchedUntilEnd) =>
          recordRewardedCompletion(
            placement,
            watchedUntilEnd,
            rewardModal.unlockArticleId
          )
        }
      />
    </AppShell>
  );
}
