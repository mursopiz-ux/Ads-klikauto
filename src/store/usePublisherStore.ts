import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  AD_REVENUE_RATES_USD,
  DEFAULT_AD_SDK_CONFIG,
  OFFICIAL_TEST_AD_UNITS,
  validateAdUnitId,
  validateAppId,
} from '../ads/adConfig';
import { resetPolicyCooldowns } from '../ads/adPolicy';
import { AdSdkService } from '../ads/adSdkService';
import {
  BLUEPRINT_CONSTRAINTS,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  sanitizeId,
  sanitizeText,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from '../firebase/firebaseClient';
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

export type CloudSyncStatus =
  | 'local-only'
  | 'syncing'
  | 'synced'
  | 'queued-offline'
  | 'error';

interface SmartPublisherState {
  adConfig: AdSdkConfig;
  metrics: PublisherMetrics;
  profile: UserProfile;
  notifications: NotificationPreferences;
  pendingSync: boolean;
  pendingLogs: AdImpressionEvent[];
}

const STORAGE_KEY = 'smart_publisher_state_v2';
const PAST_BANNER_TOTAL = 2855;
const PAST_REWARDED_TOTAL = 154;

function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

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
    pendingSync: false,
    pendingLogs: [],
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
      pendingSync: Boolean(parsed.pendingSync),
      pendingLogs: Array.isArray(parsed.pendingLogs) ? parsed.pendingLogs : [],
    };
  } catch {
    return createInitialState();
  }
}

export function usePublisherStore() {
  const [state, setState] = useState<SmartPublisherState>(loadPersistedState);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local-only');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [firestoreFatalError, setFirestoreFatalError] = useState<Error | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  if (firestoreFatalError) {
    throw firestoreFatalError;
  }

  // Persist locally for offline resilience
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [state]);

  // Apply skin & theme attributes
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

  // Startup connection check & browser online/offline listeners
  useEffect(() => {
    void testConnection();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus((prev) =>
        prev === 'local-only' ? 'local-only' : 'queued-offline'
      );
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setSyncStatus('local-only');
      }
    });
    return unsub;
  }, []);

  const buildProfilePayload = useCallback(
    (uid: string, profile: UserProfile, notifications: NotificationPreferences) => ({
      uid,
      name: sanitizeText(profile.name, BLUEPRINT_CONSTRAINTS.maxNameLength, 'Publisher'),
      email: sanitizeText(
        profile.email,
        BLUEPRINT_CONSTRAINTS.maxEmailLength,
        'publisher@smartpublisher.id'
      ),
      publicationName: sanitizeText(
        profile.publicationName,
        BLUEPRINT_CONSTRAINTS.maxPublicationNameLength,
        'Smart Publisher'
      ),
      role: sanitizeText(profile.role, BLUEPRINT_CONSTRAINTS.maxRoleLength, 'Publisher'),
      theme: profile.theme === 'light' ? 'light' : 'dark',
      skin: profile.skin || 'obsidian',
      notifyNewArticles: Boolean(notifications.newArticles),
      notifyDailyRevenue: Boolean(notifications.dailyRevenueDigest),
      notifyAdPolicy: Boolean(notifications.adPolicyAlerts),
      notifyTargetReached: Boolean(notifications.impressionTargetReached),
    }),
    []
  );

  const buildStatsPayload = useCallback(
    (uid: string, metrics: PublisherMetrics, adConfig: AdSdkConfig) => {
      const safeAppId = validateAppId(adConfig.customUnits.appId).valid
        ? adConfig.customUnits.appId.trim()
        : OFFICIAL_TEST_AD_UNITS.appId;
      const safeBannerId = validateAdUnitId(adConfig.customUnits.bannerUnitId).valid
        ? adConfig.customUnits.bannerUnitId.trim()
        : OFFICIAL_TEST_AD_UNITS.bannerUnitId;
      const safeRewardedId = validateAdUnitId(adConfig.customUnits.rewardedUnitId).valid
        ? adConfig.customUnits.rewardedUnitId.trim()
        : OFFICIAL_TEST_AD_UNITS.rewardedUnitId;

      return {
        uid,
        activeTarget: metrics.targetImpression.activeTarget,
        lastNotifiedTarget: metrics.targetImpression.lastNotifiedTarget ?? 0,
        activeDateKey: getTodayDateKey(),
        dailyBannerImpressions: Math.max(0, metrics.dailyBannerImpressions),
        dailyRewardedCompletions: Math.max(0, metrics.dailyRewardedCompletions),
        totalBannerImpressions: Math.max(0, metrics.bannerImpressions),
        totalRewardedCompletions: Math.max(0, metrics.rewardedCompletions),
        estimatedRevenueUsd: Math.max(0, Number(metrics.estimatedRevenueUsd.toFixed(4))),
        sdkEnabled: Boolean(adConfig.sdkEnabled),
        testMode: Boolean(adConfig.testMode),
        personalizedAds: Boolean(adConfig.personalizedAds),
        appId: safeAppId,
        bannerUnitId: safeBannerId,
        rewardedUnitId: safeRewardedId,
        readArticleIds: metrics.readArticleIds.slice(0, BLUEPRINT_CONSTRAINTS.maxArticleArrayLength),
        unlockedArticleIds: metrics.unlockedArticleIds.slice(
          0,
          BLUEPRINT_CONSTRAINTS.maxArticleArrayLength
        ),
      };
    },
    []
  );

  const writeImpressionLogToFirestore = useCallback(
    async (uid: string, event: AdImpressionEvent) => {
      const logId = sanitizeId(event.id, 128, `log_${Date.now()}`);
      const path = `users/${uid}/impressionLogs/${logId}`;
      const safeUnitId = validateAdUnitId(event.adUnitId).valid
        ? event.adUnitId.trim()
        : OFFICIAL_TEST_AD_UNITS.bannerUnitId;

      try {
        await setDoc(doc(db, 'users', uid, 'impressionLogs', logId), {
          uid,
          format: event.format === 'rewarded' ? 'rewarded' : 'banner',
          placement: sanitizeId(
            event.placement,
            BLUEPRINT_CONSTRAINTS.maxPlacementLength,
            'default_placement'
          ),
          adUnitId: safeUnitId,
          isTestMode: Boolean(event.isTestMode),
          estimatedRevenueUsd: Math.max(0, Number(event.estimatedRevenueUsd.toFixed(4))),
          verifiedByUser: true,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, path);
        } catch (wrapped) {
          setFirestoreFatalError(wrapped as Error);
        }
      }
    },
    []
  );

  // Bootstrap & real-time Firestore listeners when authenticated & online
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!authReady || !uid || !firebaseUser.emailVerified) return;

    const profileRef = doc(db, 'users', uid, 'private', 'profile');
    const statsRef = doc(db, 'users', uid, 'stats', 'current');
    const logsQuery = query(
      collection(db, 'users', uid, 'impressionLogs'),
      orderBy('createdAt', 'desc'),
      limit(15)
    );

    let cancelled = false;

    const bootstrapAndSync = async () => {
      if (!navigator.onLine) {
        setSyncStatus('queued-offline');
        return;
      }

      setSyncStatus('syncing');
      try {
        const [profileSnap, statsSnap] = await Promise.all([
          getDoc(profileRef),
          getDoc(statsRef),
        ]);

        if (cancelled) return;

        const current = stateRef.current;

        if (!profileSnap.exists()) {
          const initialProfile: UserProfile = {
            ...current.profile,
            name: firebaseUser.displayName || current.profile.name,
            email: firebaseUser.email || current.profile.email,
            avatarUrl: firebaseUser.photoURL || current.profile.avatarUrl,
          };
          await setDoc(profileRef, {
            ...buildProfilePayload(uid, initialProfile, current.notifications),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (!statsSnap.exists()) {
          await setDoc(statsRef, {
            ...buildStatsPayload(uid, current.metrics, current.adConfig),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (current.pendingSync || current.pendingLogs.length > 0) {
          // Auto-flush offline queued changes when back online
          for (const log of current.pendingLogs) {
            await writeImpressionLogToFirestore(uid, log);
          }
          const payload = buildStatsPayload(uid, current.metrics, current.adConfig);
          await updateDoc(statsRef, {
            activeTarget: payload.activeTarget,
            lastNotifiedTarget: payload.lastNotifiedTarget,
            activeDateKey: payload.activeDateKey,
            dailyBannerImpressions: payload.dailyBannerImpressions,
            dailyRewardedCompletions: payload.dailyRewardedCompletions,
            totalBannerImpressions: payload.totalBannerImpressions,
            totalRewardedCompletions: payload.totalRewardedCompletions,
            estimatedRevenueUsd: payload.estimatedRevenueUsd,
            readArticleIds: payload.readArticleIds,
            unlockedArticleIds: payload.unlockedArticleIds,
            updatedAt: serverTimestamp(),
          });
          await updateDoc(statsRef, {
            sdkEnabled: payload.sdkEnabled,
            testMode: payload.testMode,
            personalizedAds: payload.personalizedAds,
            appId: payload.appId,
            bannerUnitId: payload.bannerUnitId,
            rewardedUnitId: payload.rewardedUnitId,
            updatedAt: serverTimestamp(),
          });
          setState((prev) => ({ ...prev, pendingSync: false, pendingLogs: [] }));
        }

        if (!cancelled) {
          setSyncStatus('synced');
          setLastSyncedAt(new Date().toISOString());
        }
      } catch (err) {
        if (!navigator.onLine) {
          setSyncStatus('queued-offline');
          return;
        }
        try {
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        } catch (wrapped) {
          setFirestoreFatalError(wrapped as Error);
        }
      }
    };

    void bootstrapAndSync();

    const unsubProfile = onSnapshot(
      profileRef,
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data();
        setState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            name: typeof data.name === 'string' ? data.name : prev.profile.name,
            email: typeof data.email === 'string' ? data.email : prev.profile.email,
            publicationName:
              typeof data.publicationName === 'string'
                ? data.publicationName
                : prev.profile.publicationName,
            role: typeof data.role === 'string' ? data.role : prev.profile.role,
            theme: data.theme === 'light' ? 'light' : 'dark',
            skin: data.skin || prev.profile.skin,
          },
          notifications: {
            newArticles: Boolean(data.notifyNewArticles),
            dailyRevenueDigest: Boolean(data.notifyDailyRevenue),
            adPolicyAlerts: Boolean(data.notifyAdPolicy),
            impressionTargetReached: Boolean(data.notifyTargetReached),
          },
        }));
        setSyncStatus(navigator.onLine ? 'synced' : 'queued-offline');
        setLastSyncedAt(new Date().toISOString());
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, `users/${uid}/private/profile`);
        } catch (wrapped) {
          setFirestoreFatalError(wrapped as Error);
        }
      }
    );

    const unsubStats = onSnapshot(
      statsRef,
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data();
        const activeTarget = [50, 100, 500, 1000].includes(data.activeTarget)
          ? (data.activeTarget as TargetImpressionOption)
          : 50;
        const lastNotified = [50, 100, 500, 1000].includes(data.lastNotifiedTarget)
          ? (data.lastNotifiedTarget as TargetImpressionOption)
          : null;

        setState((prev) => {
          const nextDailyBanner = Number(data.dailyBannerImpressions ?? 0);
          const nextDailyRewarded = Number(data.dailyRewardedCompletions ?? 0);
          const nextDaily = [...prev.metrics.dailyHistory];
          if (nextDaily.length > 0) {
            const lastIdx = nextDaily.length - 1;
            nextDaily[lastIdx] = {
              ...nextDaily[lastIdx],
              bannerImpressions: nextDailyBanner,
              rewardedImpressions: nextDailyRewarded,
            };
          }

          return {
            ...prev,
            adConfig: {
              ...prev.adConfig,
              sdkEnabled: Boolean(data.sdkEnabled),
              testMode: Boolean(data.testMode),
              personalizedAds: Boolean(data.personalizedAds),
              customUnits: {
                appId: typeof data.appId === 'string' ? data.appId : prev.adConfig.customUnits.appId,
                bannerUnitId:
                  typeof data.bannerUnitId === 'string'
                    ? data.bannerUnitId
                    : prev.adConfig.customUnits.bannerUnitId,
                rewardedUnitId:
                  typeof data.rewardedUnitId === 'string'
                    ? data.rewardedUnitId
                    : prev.adConfig.customUnits.rewardedUnitId,
              },
            },
            metrics: {
              ...prev.metrics,
              dailyBannerImpressions: nextDailyBanner,
              dailyRewardedCompletions: nextDailyRewarded,
              bannerImpressions: Number(data.totalBannerImpressions ?? prev.metrics.bannerImpressions),
              rewardedCompletions: Number(
                data.totalRewardedCompletions ?? prev.metrics.rewardedCompletions
              ),
              estimatedRevenueUsd: Number(
                data.estimatedRevenueUsd ?? prev.metrics.estimatedRevenueUsd
              ),
              readArticleIds: Array.isArray(data.readArticleIds)
                ? data.readArticleIds
                : prev.metrics.readArticleIds,
              unlockedArticleIds: Array.isArray(data.unlockedArticleIds)
                ? data.unlockedArticleIds
                : prev.metrics.unlockedArticleIds,
              dailyHistory: nextDaily,
              targetImpression: {
                ...prev.metrics.targetImpression,
                activeTarget,
                lastNotifiedTarget: lastNotified,
              },
            },
          };
        });
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, `users/${uid}/stats/current`);
        } catch (wrapped) {
          setFirestoreFatalError(wrapped as Error);
        }
      }
    );

    const unsubLogs = onSnapshot(
      logsQuery,
      (snapshot) => {
        const events: AdImpressionEvent[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const ts =
            d.createdAt && typeof d.createdAt.toDate === 'function'
              ? d.createdAt.toDate().toISOString()
              : new Date().toISOString();
          return {
            id: docSnap.id,
            format: d.format === 'rewarded' ? 'rewarded' : 'banner',
            placement: String(d.placement ?? 'unknown'),
            adUnitId: String(d.adUnitId ?? OFFICIAL_TEST_AD_UNITS.bannerUnitId),
            isTestMode: Boolean(d.isTestMode),
            estimatedRevenueUsd: Number(d.estimatedRevenueUsd ?? 0),
            timestamp: ts,
            verifiedByUser: Boolean(d.verifiedByUser),
          };
        });
        setState((prev) => ({
          ...prev,
          metrics: {
            ...prev.metrics,
            recentEvents: events.length > 0 ? events : prev.metrics.recentEvents,
          },
        }));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, `users/${uid}/impressionLogs`);
        } catch (wrapped) {
          setFirestoreFatalError(wrapped as Error);
        }
      }
    );

    return () => {
      cancelled = true;
      unsubProfile();
      unsubStats();
      unsubLogs();
    };
  }, [
    authReady,
    firebaseUser,
    isOnline,
    buildProfilePayload,
    buildStatsPayload,
    writeImpressionLogToFirestore,
  ]);

  const syncProfileFields = useCallback(
    async (fields: Record<string, unknown>) => {
      const uid = firebaseUser?.uid;
      if (!uid || !firebaseUser?.emailVerified) return;

      if (!navigator.onLine) {
        setState((prev) => ({ ...prev, pendingSync: true }));
        setSyncStatus('queued-offline');
        return;
      }

      setSyncStatus('syncing');
      const path = `users/${uid}/private/profile`;
      try {
        await updateDoc(doc(db, 'users', uid, 'private', 'profile'), {
          ...fields,
          updatedAt: serverTimestamp(),
        });
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        if (!navigator.onLine) {
          setState((prev) => ({ ...prev, pendingSync: true }));
          setSyncStatus('queued-offline');
          return;
        }
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch (wrapped) {
          setFirestoreFatalError(wrapped as Error);
        }
      }
    },
    [firebaseUser]
  );

  const syncStatsFields = useCallback(
    async (fields: Record<string, unknown>, queuedLog?: AdImpressionEvent) => {
      const uid = firebaseUser?.uid;
      if (!uid || !firebaseUser?.emailVerified) return;

      if (!navigator.onLine) {
        setState((prev) => ({
          ...prev,
          pendingSync: true,
          pendingLogs: queuedLog
            ? [...prev.pendingLogs, queuedLog].slice(-25)
            : prev.pendingLogs,
        }));
        setSyncStatus('queued-offline');
        return;
      }

      setSyncStatus('syncing');
      const path = `users/${uid}/stats/current`;
      try {
        if (queuedLog) {
          await writeImpressionLogToFirestore(uid, queuedLog);
        }
        await updateDoc(doc(db, 'users', uid, 'stats', 'current'), {
          ...fields,
          updatedAt: serverTimestamp(),
        });
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        if (!navigator.onLine) {
          setState((prev) => ({
            ...prev,
            pendingSync: true,
            pendingLogs: queuedLog
              ? [...prev.pendingLogs, queuedLog].slice(-25)
              : prev.pendingLogs,
          }));
          setSyncStatus('queued-offline');
          return;
        }
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch (wrapped) {
          setFirestoreFatalError(wrapped as Error);
        }
      }
    },
    [firebaseUser, writeImpressionLogToFirestore]
  );

  const appendAdEvent = useCallback(
    (event: AdImpressionEvent, unlockArticleId?: string) => {
      const prev = stateRef.current;
      const isBanner = event.format === 'banner';
      const nextDailyBanner = prev.metrics.dailyBannerImpressions + (isBanner ? 1 : 0);
      const nextDailyRewarded = prev.metrics.dailyRewardedCompletions + (isBanner ? 0 : 1);
      const nextDailyTotal = nextDailyBanner + nextDailyRewarded;
      const nextTotalBanner = prev.metrics.bannerImpressions + (isBanner ? 1 : 0);
      const nextTotalRewarded = prev.metrics.rewardedCompletions + (isBanner ? 0 : 1);
      const nextRevenue = Number(
        (prev.metrics.estimatedRevenueUsd + event.estimatedRevenueUsd).toFixed(4)
      );
      const nextUnlocked =
        unlockArticleId && !prev.metrics.unlockedArticleIds.includes(unlockArticleId)
          ? [...prev.metrics.unlockedArticleIds, unlockArticleId].slice(
              0,
              BLUEPRINT_CONSTRAINTS.maxArticleArrayLength
            )
          : prev.metrics.unlockedArticleIds;

      const activeTarget = prev.metrics.targetImpression.activeTarget;
      const shouldNotify =
        prev.notifications.impressionTargetReached &&
        nextDailyTotal >= activeTarget &&
        prev.metrics.targetImpression.lastNotifiedTarget !== activeTarget;

      const nextLastNotified = shouldNotify
        ? activeTarget
        : prev.metrics.targetImpression.lastNotifiedTarget;

      setState((curr) => {
        const nextDaily = [...curr.metrics.dailyHistory];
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

        return {
          ...curr,
          metrics: {
            ...curr.metrics,
            dailyBannerImpressions: nextDailyBanner,
            dailyRewardedCompletions: nextDailyRewarded,
            bannerImpressions: nextTotalBanner,
            rewardedCompletions: nextTotalRewarded,
            estimatedRevenueUsd: nextRevenue,
            dailyHistory: nextDaily,
            recentEvents: [event, ...curr.metrics.recentEvents].slice(0, 15),
            unlockedArticleIds: nextUnlocked,
            targetImpression: shouldNotify
              ? {
                  ...curr.metrics.targetImpression,
                  lastNotifiedTarget: activeTarget,
                  achievedNotificationVisible: true,
                  achievedAt: new Date().toISOString(),
                }
              : curr.metrics.targetImpression,
          },
        };
      });

      void syncStatsFields(
        {
          activeDateKey: getTodayDateKey(),
          dailyBannerImpressions: nextDailyBanner,
          dailyRewardedCompletions: nextDailyRewarded,
          totalBannerImpressions: nextTotalBanner,
          totalRewardedCompletions: nextTotalRewarded,
          estimatedRevenueUsd: nextRevenue,
          lastNotifiedTarget: nextLastNotified ?? 0,
          unlockedArticleIds: nextUnlocked,
        },
        event
      );
    },
    [syncStatsFields]
  );

  const recordBannerImpression = useCallback(
    (placement: string) => {
      const response = AdSdkService.requestBannerImpression(placement, stateRef.current.adConfig);
      if (response.ok && response.event) {
        appendAdEvent(response.event);
      }
      return response;
    },
    [appendAdEvent]
  );

  const recordRewardedCompletion = useCallback(
    (placement: string, watchedUntilEnd: boolean, unlockArticleId?: string) => {
      const result = AdSdkService.completeRewardedAd(
        placement,
        stateRef.current.adConfig,
        watchedUntilEnd
      );
      if (result.ok && result.event) {
        appendAdEvent(result.event, unlockArticleId);
      }
      return result;
    },
    [appendAdEvent]
  );

  const setImpressionTarget = useCallback(
    (target: TargetImpressionOption) => {
      const curr = stateRef.current;
      const currentDailyTotal =
        curr.metrics.dailyBannerImpressions + curr.metrics.dailyRewardedCompletions;
      const alreadyReached = currentDailyTotal >= target;
      const shouldNotify =
        alreadyReached &&
        curr.notifications.impressionTargetReached &&
        curr.metrics.targetImpression.lastNotifiedTarget !== target;
      const nextLastNotified = shouldNotify
        ? target
        : curr.metrics.targetImpression.lastNotifiedTarget;

      setState((prev) => ({
        ...prev,
        metrics: {
          ...prev.metrics,
          targetImpression: {
            activeTarget: target,
            lastNotifiedTarget: nextLastNotified,
            achievedNotificationVisible: shouldNotify,
            achievedAt: shouldNotify ? new Date().toISOString() : null,
          },
        },
      }));

      void syncStatsFields({
        activeTarget: target,
        lastNotifiedTarget: nextLastNotified ?? 0,
      });
    },
    [syncStatsFields]
  );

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

  const markArticleRead = useCallback(
    (articleId: string) => {
      const curr = stateRef.current;
      if (curr.metrics.readArticleIds.includes(articleId)) return;
      const nextRead = [...curr.metrics.readArticleIds, articleId].slice(
        0,
        BLUEPRINT_CONSTRAINTS.maxArticleArrayLength
      );

      setState((prev) => ({
        ...prev,
        metrics: {
          ...prev.metrics,
          activeUsersToday: prev.metrics.activeUsersToday + 1,
          readArticleIds: nextRead,
        },
      }));

      void syncStatsFields({ readArticleIds: nextRead });
    },
    [syncStatsFields]
  );

  const updateAdConfig = useCallback(
    (patch: Partial<AdSdkConfig>) => {
      const curr = stateRef.current;
      const merged: AdSdkConfig = {
        ...curr.adConfig,
        ...patch,
        customUnits: {
          ...curr.adConfig.customUnits,
          ...(patch.customUnits ?? {}),
        },
      };

      setState((prev) => ({ ...prev, adConfig: merged }));

      const safeAppId = validateAppId(merged.customUnits.appId).valid
        ? merged.customUnits.appId.trim()
        : OFFICIAL_TEST_AD_UNITS.appId;
      const safeBannerId = validateAdUnitId(merged.customUnits.bannerUnitId).valid
        ? merged.customUnits.bannerUnitId.trim()
        : OFFICIAL_TEST_AD_UNITS.bannerUnitId;
      const safeRewardedId = validateAdUnitId(merged.customUnits.rewardedUnitId).valid
        ? merged.customUnits.rewardedUnitId.trim()
        : OFFICIAL_TEST_AD_UNITS.rewardedUnitId;

      void syncStatsFields({
        sdkEnabled: Boolean(merged.sdkEnabled),
        testMode: Boolean(merged.testMode),
        personalizedAds: Boolean(merged.personalizedAds),
        appId: safeAppId,
        bannerUnitId: safeBannerId,
        rewardedUnitId: safeRewardedId,
      });
    },
    [syncStatsFields]
  );

  const resetAdConfigToTestDefaults = useCallback(() => {
    resetPolicyCooldowns();
    setState((prev) => ({
      ...prev,
      adConfig: DEFAULT_AD_SDK_CONFIG,
    }));
    void syncStatsFields({
      sdkEnabled: DEFAULT_AD_SDK_CONFIG.sdkEnabled,
      testMode: DEFAULT_AD_SDK_CONFIG.testMode,
      personalizedAds: DEFAULT_AD_SDK_CONFIG.personalizedAds,
      appId: OFFICIAL_TEST_AD_UNITS.appId,
      bannerUnitId: OFFICIAL_TEST_AD_UNITS.bannerUnitId,
      rewardedUnitId: OFFICIAL_TEST_AD_UNITS.rewardedUnitId,
    });
  }, [syncStatsFields]);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      const curr = stateRef.current;
      const merged: UserProfile = { ...curr.profile, ...patch };
      setState((prev) => ({ ...prev, profile: merged }));

      void syncProfileFields({
        name: sanitizeText(merged.name, BLUEPRINT_CONSTRAINTS.maxNameLength, 'Publisher'),
        email: sanitizeText(
          merged.email,
          BLUEPRINT_CONSTRAINTS.maxEmailLength,
          'publisher@smartpublisher.id'
        ),
        publicationName: sanitizeText(
          merged.publicationName,
          BLUEPRINT_CONSTRAINTS.maxPublicationNameLength,
          'Smart Publisher'
        ),
        role: sanitizeText(merged.role, BLUEPRINT_CONSTRAINTS.maxRoleLength, 'Publisher'),
      });
    },
    [syncProfileFields]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = stateRef.current.profile.theme === 'dark' ? 'light' : 'dark';
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: nextTheme,
      },
    }));
    void syncProfileFields({ theme: nextTheme });
  }, [syncProfileFields]);

  const setSkin = useCallback(
    (skin: AppSkinId) => {
      const def = getSkinDefinition(skin);
      const nextTheme = def.prefersDark ? 'dark' : stateRef.current.profile.theme;
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          skin,
          theme: nextTheme,
        },
      }));
      void syncProfileFields({ skin, theme: nextTheme });
    },
    [syncProfileFields]
  );

  const updateNotifications = useCallback(
    (patch: Partial<NotificationPreferences>) => {
      const merged = { ...stateRef.current.notifications, ...patch };
      setState((prev) => ({ ...prev, notifications: merged }));
      void syncProfileFields({
        notifyNewArticles: Boolean(merged.newArticles),
        notifyDailyRevenue: Boolean(merged.dailyRevenueDigest),
        notifyAdPolicy: Boolean(merged.adPolicyAlerts),
        notifyTargetReached: Boolean(merged.impressionTargetReached),
      });
    },
    [syncProfileFields]
  );

  const resetDemoMetrics = useCallback(() => {
    resetPolicyCooldowns();
    setState((prev) => ({
      ...prev,
      metrics: INITIAL_METRICS,
    }));
    void syncStatsFields({
      activeTarget: INITIAL_METRICS.targetImpression.activeTarget,
      lastNotifiedTarget: 0,
      activeDateKey: getTodayDateKey(),
      dailyBannerImpressions: 0,
      dailyRewardedCompletions: 0,
      totalBannerImpressions: INITIAL_METRICS.bannerImpressions,
      totalRewardedCompletions: INITIAL_METRICS.rewardedCompletions,
      estimatedRevenueUsd: INITIAL_METRICS.estimatedRevenueUsd,
      readArticleIds: INITIAL_METRICS.readArticleIds,
      unlockedArticleIds: [],
    });
  }, [syncStatsFields]);

  const loginWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan akun Google.'
      );
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOutUser();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Gagal keluar dari akun.'
      );
    } finally {
      setAuthLoading(false);
    }
  }, []);

  return {
    adConfig: state.adConfig,
    metrics: state.metrics,
    profile: state.profile,
    notifications: state.notifications,
    authReady,
    firebaseUser,
    authLoading,
    authError,
    isOnline,
    syncStatus,
    lastSyncedAt,
    pendingCount: state.pendingLogs.length,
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
  };
}
