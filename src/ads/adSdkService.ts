import type { AdImpressionEvent, AdSdkConfig } from '../types/publisher';
import { AD_REVENUE_RATES_USD, resolveActiveAdUnitId } from './adConfig';
import { evaluateImpressionPolicy, markPlacementServed } from './adPolicy';

export interface AdLoadResponse {
  ok: boolean;
  adUnitId: string;
  isTestMode: boolean;
  statusMessage: string;
  event?: AdImpressionEvent;
}

export interface RewardedCompletionResult {
  ok: boolean;
  rewardGranted: boolean;
  adUnitId: string;
  isTestMode: boolean;
  message: string;
  event?: AdImpressionEvent;
}

/**
 * Decoupled Ad SDK Service.
 * Abstracts banner and rewarded ad lifecycle from UI components and handles
 * graceful degradation when no Ad SDK is active.
 */
export const AdSdkService = {
  getBannerUnitInfo(config: AdSdkConfig) {
    return {
      sdkEnabled: config.sdkEnabled,
      isTestMode: config.testMode,
      adUnitId: resolveActiveAdUnitId('banner', config),
      personalized: config.personalizedAds,
    };
  },

  getRewardedUnitInfo(config: AdSdkConfig) {
    return {
      sdkEnabled: config.sdkEnabled,
      isTestMode: config.testMode,
      adUnitId: resolveActiveAdUnitId('rewarded', config),
      personalized: config.personalizedAds,
    };
  },

  requestBannerImpression(placement: string, config: AdSdkConfig): AdLoadResponse {
    const adUnitId = resolveActiveAdUnitId('banner', config);
    const check = evaluateImpressionPolicy('banner', placement, config, false);

    if (!check.allowed) {
      return {
        ok: false,
        adUnitId,
        isTestMode: config.testMode,
        statusMessage: check.reason ?? 'Tayangan banner dilewati oleh kebijakan.',
      };
    }

    markPlacementServed('banner', placement);

    const event: AdImpressionEvent = {
      id: `imp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      format: 'banner',
      placement,
      adUnitId,
      isTestMode: config.testMode,
      estimatedRevenueUsd: AD_REVENUE_RATES_USD.bannerPerImpression,
      timestamp: new Date().toISOString(),
      verifiedByUser: true,
    };

    return {
      ok: true,
      adUnitId,
      isTestMode: config.testMode,
      statusMessage: config.testMode
        ? 'Banner uji coba berhasil dimuat.'
        : 'Banner resmi berhasil dimuat.',
      event,
    };
  },

  canStartRewardedAd(placement: string, config: AdSdkConfig, explicitUserOptIn: boolean) {
    return evaluateImpressionPolicy('rewarded', placement, config, explicitUserOptIn);
  },

  completeRewardedAd(
    placement: string,
    config: AdSdkConfig,
    watchedUntilEnd: boolean
  ): RewardedCompletionResult {
    const adUnitId = resolveActiveAdUnitId('rewarded', config);

    if (!config.sdkEnabled) {
      return {
        ok: false,
        rewardGranted: false,
        adUnitId,
        isTestMode: config.testMode,
        message: 'SDK iklan tidak aktif. Tidak ada tayangan yang dicatat.',
      };
    }

    if (!watchedUntilEnd) {
      return {
        ok: false,
        rewardGranted: false,
        adUnitId,
        isTestMode: config.testMode,
        message: 'Iklan ditutup sebelum selesai sehingga reward tidak diberikan.',
      };
    }

    markPlacementServed('rewarded', placement);

    const event: AdImpressionEvent = {
      id: `rew_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      format: 'rewarded',
      placement,
      adUnitId,
      isTestMode: config.testMode,
      estimatedRevenueUsd: AD_REVENUE_RATES_USD.rewardedPerCompletion,
      timestamp: new Date().toISOString(),
      verifiedByUser: true,
    };

    return {
      ok: true,
      rewardGranted: true,
      adUnitId,
      isTestMode: config.testMode,
      message: 'Reward berhasil diberikan setelah penayangan selesai.',
      event,
    };
  },
};
