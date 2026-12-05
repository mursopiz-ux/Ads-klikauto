import { useCallback, useEffect, useState } from 'react';
import {
  AD_REVENUE_RATES_USD,
  DEFAULT_AD_SDK_CONFIG,
} from '../ads/adConfig';
import { resetPolicyCooldowns } from '../ads/adPolicy';
import { AdSdkService } from '../ads/adSdkService';
import { getSkinDefinition } from '../theme/skins';
import type {
  AdImpressionEvent,
  AdSdkConfig,
  AppSkinId,
  NotificationPreferences,
  PublisherMetrics,
  TargetImpressionOption,
  UserProfile,
} from '../types/publisher';

interface SmartPublisherState {
  adConfig: AdSdkConfig;
  metrics: PublisherMetrics;
  profile: UserProfile;
  notifications: NotificationPreferences;
}

const STORAGE_KEY = 'smart_publisher_state_v2';

const PAST_BANNER_TOTAL = 2855;
const PAST_REWARDED_TOTAL = 154;

const INITIAL_METRICS: PublisherMetrics = {
  activeUsersToday: 1284,
  totalRegisteredUsers: 18420,
  dailyBannerImpressions: 0,
  dailyRewardedCompletions: 0,
  bannerImpressions: PAST_BANNER_TOTAL,
  rewardedCompletions: PAST_REWARDED_TOTAL,
  estimatedRevenueUsd: Number(
    (
      PAST_BANNER_TOTAL * AD_REVENUE_RATES_USD.bannerPerImpression +
      PAST_REWARDED_TOTAL * AD_REVENUE_RATES_USD.rewardedPerCompletion
    ).toFixed(4)
  ),
  dailyHistory: [
    { dateLabel: '29 Nov', users: 980, bannerImpressions: 410, rewardedImpressions: 21, revenueUsd: 1.04 },
    { dateLabel: '30 Nov', users: 1050, bannerImpressions: 445, rewardedImpressions: 24, revenueUsd: 1.15 },
    { dateLabel: '1 Des', users: 1120, bannerImpressions: 480, rewardedImpressions: 26, revenueUsd: 1.24 },
    { dateLabel: '2 Des', users: 1095, bannerImpressions: 465, rewardedImpressions: 23, revenueUsd: 1.17 },
    { dateLabel: '3 Des', users: 1190, bannerImpressions: 515, rewardedImpressions: 29, revenueUsd: 1.35 },
    { dateLabel: '4 Des', users: 1240, bannerImpressions: 540, rewardedImpressions: 31, revenueUsd: 1.42 },
    { dateLabel: '5 Des', users: 1284, bannerImpressions: 0, rewardedImpressions: 0, revenueUsd: 0 },
  ],
  recentEvents: [],
  readArticleIds: ['art-ux-monetization'],
  unlockedArticleIds: [],
  targetImpression: {
    activeTarget: 50,
    lastNotifiedTarget: null,
    achievedNotificationVisible: false,
    achievedAt: null,
  },
};

const INITIAL_PROFILE: UserProfile = {
  name: 'Andi Pratama',
  email: 'andi@smartpublisher.id',
  publicationName: 'Media Inovasi Nusantara',
  role: 'Lead Android Publisher',
  avatarUrl: '/src/assets/images/avatar_publisher_1796470200387.jpg',
  theme: 'dark',
  skin: 'obsidian',
};

const INITIAL_NOTIFICATIONS: NotificationPreferences = {
  newArticles: true,
  dailyRevenueDigest: true,
  adPolicyAlerts: true,
  impressionTargetReached: true,
};

function createInitialState(): SmartPublisherState {
  return {
    adConfig: DEFAULT_AD_SDK_CONFIG,
    metrics: INITIAL_METRICS,
    profile: INITIAL_PROFILE,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

function loadPersistedState(): SmartPublisherState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<SmartPublisherState>;
    const defaults = createInitialState();
    return {
      adConfig: {
        ...defaults.adConfig,
        ...(parsed.adConfig ?? {}),
        customUnits: {
          ...defaults.adConfig.customUnits,
          ...(parsed.adConfig?.customUnits ?? {}),
        },
      },
      metrics: {
        ...defaults.metrics,
        ...(parsed.metrics ?? {}),
        targetImpression: {
          ...defaults.metrics.targetImpression,
          ...(parsed.metrics?.targetImpression ?? {}),
        },
      },
      profile: {
        ...defaults.profile,
        ...(parsed.profile ?? {}),
      },
      notifications: {
        ...defaults.notifications,
        ...(parsed.notifications ?? {}),
      },
    };
  } catch {
    return createInitialState();
  }
}

export function usePublisherStore() {
  const [state, setState] = useState<SmartPublisherState>(loadPersistedState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const activeSkin = state.profile.skin || 'obsidian';
    root.setAttribute('data-skin', activeSkin);

    const skinMeta = getSkinDefinition(activeSkin);
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        'content',
        state.profile.theme === 'dark' ? '#060a14' : skinMeta.lightAccentHex
      );
    }
  }, [state.profile.theme, state.profile.skin]);

  const appendAdEvent = useCallback((event: AdImpressionEvent) => {
    setState((prev) => {
      const isBanner = event.format === 'banner';
      const nextDailyBanner = prev.metrics.dailyBannerImpressions + (isBanner ? 1 : 0);
      const nextDailyRewarded = prev.metrics.dailyRewardedCompletions + (isBanner ? 0 : 1);
      const nextDailyTotal = nextDailyBanner + nextDailyRewarded;

      const nextDaily = [...prev.metrics.dailyHistory];
      if (nextDaily.length > 0) {
        const lastIdx = nextDaily.length - 1;
        const today = nextDaily[lastIdx];
        nextDaily[lastIdx] = {
          ...today,
          bannerImpressions: nextDailyBanner,
          rewardedImpressions: nextDailyRewarded,
          revenueUsd: Number((today.revenueUsd + event.estimatedRevenueUsd).toFixed(4)),
        };
      }

      const activeTarget = prev.metrics.targetImpression.activeTarget;
      const shouldNotify =
        prev.notifications.impressionTargetReached &&
        nextDailyTotal >= activeTarget &&
        prev.metrics.targetImpression.lastNotifiedTarget !== activeTarget;

      return {
        ...prev,
        metrics: {
          ...prev.metrics,
          dailyBannerImpressions: nextDailyBanner,
          dailyRewardedCompletions: nextDailyRewarded,
          bannerImpressions: prev.metrics.bannerImpressions + (isBanner ? 1 : 0),
          rewardedCompletions: prev.metrics.rewardedCompletions + (isBanner ? 0 : 1),
          estimatedRevenueUsd: Number(
            (prev.metrics.estimatedRevenueUsd + event.estimatedRevenueUsd).toFixed(4)
          ),
          dailyHistory: nextDaily,
          recentEvents: [event, ...prev.metrics.recentEvents].slice(0, 15),
          targetImpression: shouldNotify
            ? {
                ...prev.metrics.targetImpression,
                lastNotifiedTarget: activeTarget,
                achievedNotificationVisible: true,
                achievedAt: new Date().toISOString(),
              }
            : prev.metrics.targetImpression,
        },
      };
    });
  }, []);

  const recordBannerImpression = useCallback(
    (placement: string) => {
      const response = AdSdkService.requestBannerImpression(placement, state.adConfig);
      if (response.ok && response.event) {
        appendAdEvent(response.event);
      }
      return response;
    },
    [state.adConfig, appendAdEvent]
  );

  const recordRewardedCompletion = useCallback(
    (placement: string, watchedUntilEnd: boolean, unlockArticleId?: string) => {
      const result = AdSdkService.completeRewardedAd(
        placement,
        state.adConfig,
        watchedUntilEnd
      );
      if (result.ok && result.event) {
        appendAdEvent(result.event);
        if (unlockArticleId) {
          setState((prev) => ({
            ...prev,
            metrics: {
              ...prev.metrics,
              unlockedArticleIds: prev.metrics.unlockedArticleIds.includes(unlockArticleId)
                ? prev.metrics.unlockedArticleIds
                : [...prev.metrics.unlockedArticleIds, unlockArticleId],
            },
          }));
        }
      }
      return result;
    },
    [state.adConfig, appendAdEvent]
  );

  const setImpressionTarget = useCallback((target: TargetImpressionOption) => {
    setState((prev) => {
      const currentDailyTotal =
        prev.metrics.dailyBannerImpressions + prev.metrics.dailyRewardedCompletions;
      const alreadyReached = currentDailyTotal >= target;
      const shouldNotify =
        alreadyReached &&
        prev.notifications.impressionTargetReached &&
        prev.metrics.targetImpression.lastNotifiedTarget !== target;

      return {
        ...prev,
        metrics: {
          ...prev.metrics,
          targetImpression: {
            activeTarget: target,
            lastNotifiedTarget: shouldNotify
              ? target
              : alreadyReached
                ? prev.metrics.targetImpression.lastNotifiedTarget
                : prev.metrics.targetImpression.lastNotifiedTarget,
            achievedNotificationVisible: shouldNotify,
            achievedAt: shouldNotify ? new Date().toISOString() : null,
          },
        },
      };
    });
  }, []);

  const dismissTargetNotification = useCallback(() => {
    setState((prev) => ({
      ...prev,
      metrics: {
        ...prev.metrics,
        targetImpression: {
          ...prev.metrics.targetImpression,
          achievedNotificationVisible: false,
        },
      },
    }));
  }, []);

  const markArticleRead = useCallback((articleId: string) => {
    setState((prev) => {
      if (prev.metrics.readArticleIds.includes(articleId)) {
        return prev;
      }
      return {
        ...prev,
        metrics: {
          ...prev.metrics,
          activeUsersToday: prev.metrics.activeUsersToday + 1,
          readArticleIds: [...prev.metrics.readArticleIds, articleId],
        },
      };
    });
  }, []);

  const updateAdConfig = useCallback((patch: Partial<AdSdkConfig>) => {
    setState((prev) => ({
      ...prev,
      adConfig: {
        ...prev.adConfig,
        ...patch,
        customUnits: {
          ...prev.adConfig.customUnits,
          ...(patch.customUnits ?? {}),
        },
      },
    }));
  }, []);

  const resetAdConfigToTestDefaults = useCallback(() => {
    resetPolicyCooldowns();
    setState((prev) => ({
      ...prev,
      adConfig: DEFAULT_AD_SDK_CONFIG,
    }));
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: prev.profile.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const setSkin = useCallback((skin: AppSkinId) => {
    const def = getSkinDefinition(skin);
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        skin,
        theme: def.prefersDark ? 'dark' : prev.profile.theme,
      },
    }));
  }, []);

  const updateNotifications = useCallback((patch: Partial<NotificationPreferences>) => {
    setState((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        ...patch,
      },
    }));
  }, []);

  const resetDemoMetrics = useCallback(() => {
    resetPolicyCooldowns();
    setState((prev) => ({
      ...prev,
      metrics: INITIAL_METRICS,
    }));
  }, []);

  return {
    adConfig: state.adConfig,
    metrics: state.metrics,
    profile: state.profile,
    notifications: state.notifications,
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
  };
}
