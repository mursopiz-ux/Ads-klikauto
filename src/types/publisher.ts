export type AppTab = 'dashboard' | 'content' | 'ads' | 'settings';

export type AdFormat = 'banner' | 'rewarded';

export type AdNetworkMode = 'test' | 'production';

export interface AdUnitConfig {
  appId: string;
  bannerUnitId: string;
  rewardedUnitId: string;
}

export interface AdSdkConfig {
  sdkEnabled: boolean;
  testMode: boolean;
  personalizedAds: boolean;
  environmentNote: string;
  customUnits: AdUnitConfig;
}

export interface AdImpressionEvent {
  id: string;
  format: AdFormat;
  placement: string;
  adUnitId: string;
  isTestMode: boolean;
  estimatedRevenueUsd: number;
  timestamp: string;
  verifiedByUser: boolean;
}

export interface DailyMetric {
  dateLabel: string;
  users: number;
  bannerImpressions: number;
  rewardedImpressions: number;
  revenueUsd: number;
}

export type TargetImpressionOption = 50 | 100 | 500 | 1000;

export interface TargetImpressionState {
  activeTarget: TargetImpressionOption;
  lastNotifiedTarget: TargetImpressionOption | null;
  achievedNotificationVisible: boolean;
  achievedAt: string | null;
}

export interface PublisherMetrics {
  activeUsersToday: number;
  totalRegisteredUsers: number;
  dailyBannerImpressions: number;
  dailyRewardedCompletions: number;
  bannerImpressions: number;
  rewardedCompletions: number;
  estimatedRevenueUsd: number;
  dailyHistory: DailyMetric[];
  recentEvents: AdImpressionEvent[];
  readArticleIds: string[];
  unlockedArticleIds: string[];
  targetImpression: TargetImpressionState;
}

export type AppSkinId = 'obsidian' | 'cobalt' | 'emerald' | 'amber' | 'indigo';

export interface UserProfile {
  name: string;
  email: string;
  publicationName: string;
  role: string;
  avatarUrl: string;
  theme: 'light' | 'dark';
  skin: AppSkinId;
}

export interface NotificationPreferences {
  newArticles: boolean;
  dailyRevenueDigest: boolean;
  adPolicyAlerts: boolean;
  impressionTargetReached: boolean;
}

export interface Article {
  id: string;
  title: string;
  category: 'Monetisasi' | 'Desain UI' | 'Performa' | 'Strategi';
  summary: string;
  readTimeMinutes: number;
  publishedAt: string;
  author: string;
  imageUrl: string;
  paragraphs: string[];
  exclusiveTakeawayTitle: string;
  exclusiveTakeawayPoints: string[];
}
