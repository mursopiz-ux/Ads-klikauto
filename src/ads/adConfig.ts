import type { AdFormat, AdSdkConfig, AdUnitConfig } from '../types/publisher';

/**
 * Official Google Mobile Ads (AdMob) Test IDs for Android development.
 * Production IDs must NEVER be hardcoded or active during development testing.
 */
export const OFFICIAL_TEST_AD_UNITS: Readonly<AdUnitConfig> = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  bannerUnitId: 'ca-app-pub-3940256099942544/6300978111',
  rewardedUnitId: 'ca-app-pub-3940256099942544/5224354917',
};

export const AD_REVENUE_RATES_USD = {
  bannerPerImpression: 0.0018, // ~$1.80 eCPM
  rewardedPerCompletion: 0.0145, // ~$14.50 eCPM
  usdToIdrRate: 15850,
} as const;

export const DEFAULT_AD_SDK_CONFIG: AdSdkConfig = {
  sdkEnabled: true,
  testMode: true,
  personalizedAds: false,
  environmentNote: 'Lingkungan pengembangan aktif menggunakan ID Uji Coba resmi.',
  customUnits: {
    appId: OFFICIAL_TEST_AD_UNITS.appId,
    bannerUnitId: OFFICIAL_TEST_AD_UNITS.bannerUnitId,
    rewardedUnitId: OFFICIAL_TEST_AD_UNITS.rewardedUnitId,
  },
};

const ADMOB_APP_ID_REGEX = /^ca-app-pub-\d{16}~\d{10}$/;
const ADMOB_UNIT_ID_REGEX = /^ca-app-pub-\d{16}\/\d{10}$/;

export function isOfficialTestId(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed === OFFICIAL_TEST_AD_UNITS.appId ||
    trimmed === OFFICIAL_TEST_AD_UNITS.bannerUnitId ||
    trimmed === OFFICIAL_TEST_AD_UNITS.rewardedUnitId
  );
}

export function validateAppId(appId: string): { valid: boolean; message?: string } {
  const trimmed = appId.trim();
  if (!trimmed) {
    return { valid: false, message: 'App ID tidak boleh kosong.' };
  }
  if (!ADMOB_APP_ID_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: 'Format App ID harus mengikuti pola ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY.',
    };
  }
  return { valid: true };
}

export function validateAdUnitId(unitId: string): { valid: boolean; message?: string } {
  const trimmed = unitId.trim();
  if (!trimmed) {
    return { valid: false, message: 'Ad Unit ID tidak boleh kosong.' };
  }
  if (!ADMOB_UNIT_ID_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: 'Format Ad Unit ID harus mengikuti pola ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY.',
    };
  }
  return { valid: true };
}

/**
 * Resolves the active Ad Unit ID while enforcing the development safety guard:
 * When testMode is enabled, official Google test Ad Unit IDs are always returned.
 */
export function resolveActiveAdUnitId(format: AdFormat, config: AdSdkConfig): string {
  if (config.testMode) {
    return format === 'banner'
      ? OFFICIAL_TEST_AD_UNITS.bannerUnitId
      : OFFICIAL_TEST_AD_UNITS.rewardedUnitId;
  }

  const candidate =
    format === 'banner'
      ? config.customUnits.bannerUnitId
      : config.customUnits.rewardedUnitId;

  if (!validateAdUnitId(candidate).valid) {
    return format === 'banner'
      ? OFFICIAL_TEST_AD_UNITS.bannerUnitId
      : OFFICIAL_TEST_AD_UNITS.rewardedUnitId;
  }

  return candidate.trim();
}

export function generateDecoupledConfigJson(config: AdSdkConfig): string {
  return JSON.stringify(
    {
      sdkEnabled: config.sdkEnabled,
      testMode: config.testMode,
      nonPersonalizedAdsOnly: !config.personalizedAds,
      activeResolvedUnits: {
        appId: config.testMode ? OFFICIAL_TEST_AD_UNITS.appId : config.customUnits.appId,
        bannerUnitId: resolveActiveAdUnitId('banner', config),
        rewardedUnitId: resolveActiveAdUnitId('rewarded', config),
      },
    },
    null,
    2
  );
}
