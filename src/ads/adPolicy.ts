import type { AdFormat, AdSdkConfig } from '../types/publisher';

export interface PolicyCheckResult {
  allowed: boolean;
  reason?: string;
  cooldownRemainingSec?: number;
}

export interface PolicyRuleSummary {
  id: string;
  title: string;
  description: string;
  enforced: boolean;
}

const BANNER_IMPRESSION_COOLDOWN_MS = 12_000;
const REWARDED_SESSION_COOLDOWN_MS = 15_000;

const lastPlacementImpressionMap = new Map<string, number>();

export const AD_POLICY_RULES: PolicyRuleSummary[] = [
  {
    id: 'voluntary-rewarded',
    title: 'Rewarded Ads Sukarela',
    description:
      'Iklan berhadiah hanya dimuat setelah pengguna menekan tombol konfirmasi eksplisit tanpa paksaan.',
    enforced: true,
  },
  {
    id: 'no-auto-click',
    title: 'Bebas Klik Otomatis',
    description:
      'Tidak ada skrip, timer tersembunyi, atau elemen tumpang tindih yang memicu klik iklan otomatis.',
    enforced: true,
  },
  {
    id: 'traffic-integrity',
    title: 'Pelindung Trafik Tidak Sah',
    description:
      'Jeda minimum antar tayangan mencegah manipulasi impresi berulang pada satu penempatan.',
    enforced: true,
  },
  {
    id: 'test-mode-guard',
    title: 'Isolasi ID Uji Coba',
    description:
      'Mode uji coba memastikan ID produksi tidak aktif selama pengujian maupun pengembangan.',
    enforced: true,
  },
  {
    id: 'graceful-no-sdk',
    title: 'Operasi Aman Tanpa SDK',
    description:
      'Seluruh fitur konten dan pengaturan tetap berfungsi penuh meskipun SDK iklan dinonaktifkan.',
    enforced: true,
  },
];

export function evaluateImpressionPolicy(
  format: AdFormat,
  placement: string,
  config: AdSdkConfig,
  explicitUserAction: boolean
): PolicyCheckResult {
  if (!config.sdkEnabled) {
    return {
      allowed: false,
      reason: 'SDK iklan sedang nonaktif. Konten tetap berjalan normal tanpa permintaan iklan.',
    };
  }

  if (format === 'rewarded' && !explicitUserAction) {
    return {
      allowed: false,
      reason: 'Kebijakan mewajibkan pilihan sukarela pengguna sebelum memutar Rewarded Ad.',
    };
  }

  const key = `${format}:${placement}`;
  const now = Date.now();
  const lastRecorded = lastPlacementImpressionMap.get(key) ?? 0;
  const minCooldown =
    format === 'banner' ? BANNER_IMPRESSION_COOLDOWN_MS : REWARDED_SESSION_COOLDOWN_MS;
  const elapsed = now - lastRecorded;

  if (elapsed < minCooldown) {
    return {
      allowed: false,
      reason: 'Penjaga anti-manipulasi aktif: jeda penempatan belum terpenuhi.',
      cooldownRemainingSec: Math.ceil((minCooldown - elapsed) / 1000),
    };
  }

  return { allowed: true };
}

export function markPlacementServed(format: AdFormat, placement: string): void {
  lastPlacementImpressionMap.set(`${format}:${placement}`, Date.now());
}

export function resetPolicyCooldowns(): void {
  lastPlacementImpressionMap.clear();
}
