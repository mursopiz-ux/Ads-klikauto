import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  PlayCircle,
  Power,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  generateDecoupledConfigJson,
  resolveActiveAdUnitId,
} from '../../ads/adConfig';
import { AD_POLICY_RULES } from '../../ads/adPolicy';
import type { AdSdkConfig, AppTab } from '../../types/publisher';
import { BannerAdSlot } from './BannerAdSlot';

interface AdsCenterViewProps {
  adConfig: AdSdkConfig;
  onUpdateAdConfig: (patch: Partial<AdSdkConfig>) => void;
  onImpressionRecorded: (placement: string) => {
    ok: boolean;
    statusMessage: string;
  };
  onTriggerRewardedAd: () => void;
  onNavigate: (tab: AppTab) => void;
}

export function AdsCenterView({
  adConfig,
  onUpdateAdConfig,
  onImpressionRecorded,
  onTriggerRewardedAd,
  onNavigate,
}: AdsCenterViewProps) {
  const [bannerTestKey, setBannerTestKey] = useState<number>(1);
  const [copiedConfig, setCopiedConfig] = useState<boolean>(false);

  const activeBannerId = resolveActiveAdUnitId('banner', adConfig);
  const activeRewardedId = resolveActiveAdUnitId('rewarded', adConfig);
  const decoupledConfigJson = generateDecoupledConfigJson(adConfig);

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(decoupledConfigJson);
      setCopiedConfig(true);
      window.setTimeout(() => setCopiedConfig(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Sistem dan Kepatuhan Iklan
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Uji integrasi Banner dan Rewarded Ads secara terpisah dengan perlindungan Test Mode serta simulasi tanpa SDK aktif.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--md-surface-container-high)] text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start md:self-auto whitespace-nowrap"
        >
          Ubah Ad Unit ID
        </button>
      </section>

      {/* Live SDK Mode & Test Without SDK Controls */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-[var(--md-surface-container-high)] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Uji Operasi Tanpa SDK Iklan
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Nonaktifkan SDK untuk memastikan seluruh fitur aplikasi tetap berjalan stabil tanpa kesalahan maupun crash.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={adConfig.sdkEnabled}
              onClick={() => onUpdateAdConfig({ sdkEnabled: !adConfig.sdkEnabled })}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors shrink-0 ${
                adConfig.sdkEnabled
                  ? 'bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)]'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              <Power className="w-4 h-4" aria-hidden="true" />
              <span>{adConfig.sdkEnabled ? 'SDK Aktif' : 'SDK Nonaktif'}</span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span>Banner Unit Aktif</span>
              <span className="font-mono text-slate-800 dark:text-slate-200 truncate max-w-[230px]">
                {activeBannerId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Rewarded Unit Aktif</span>
              <span className="font-mono text-slate-800 dark:text-slate-200 truncate max-w-[230px]">
                {activeRewardedId}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-[var(--md-surface-container)] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Uji Rewarded Ad Sukarela
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Rewarded Ad hanya diputar setelah pengguna menekan tombol secara eksplisit dan menyelesaikan konfirmasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onTriggerRewardedAd}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold transition-colors flex items-center gap-2"
            >
              <PlayCircle className="w-4 h-4" aria-hidden="true" />
              <span>Putar Rewarded Ad</span>
            </button>

            <button
              type="button"
              onClick={() => setBannerTestKey((k) => k + 1)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-[var(--md-surface-container-high)] text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Uji Muat Banner</span>
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Banner Slot Sandbox */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Pratinjau Slot Banner Adaptif
          </span>
          <span>Jeda anti-spam 12 detik per penempatan</span>
        </div>
        <BannerAdSlot
          key={bannerTestKey}
          placement={`ads_center_preview_${bannerTestKey}`}
          adConfig={adConfig}
          onImpressionRecorded={onImpressionRecorded}
          onNavigateSettings={() => onNavigate('settings')}
        />
      </section>

      {/* Policy Rules + Decoupled Configuration Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-[var(--md-surface-container-high)] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Pagar Kepatuhan Jaringan Iklan
            </h2>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {AD_POLICY_RULES.map((rule) => (
              <li key={rule.id} className="py-3 first:pt-1 last:pb-1 flex items-start gap-3">
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {rule.title}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {rule.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-[var(--md-surface-container-high)] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Konfigurasi Iklan Terpisah
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Terisolasi dari kode UI agar aman saat pengembangan.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyConfig}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
            >
              {copiedConfig ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin JSON</span>
                </>
              )}
            </button>
          </div>

          <pre className="rounded-2xl bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
            <code>{decoupledConfigJson}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
