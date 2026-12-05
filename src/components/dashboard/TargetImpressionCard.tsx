import { BellRing, CheckCircle2, Info, Target, X } from 'lucide-react';
import type {
  AdSdkConfig,
  PublisherMetrics,
  TargetImpressionOption,
} from '../../types/publisher';

export const TARGET_IMPRESSION_OPTIONS: TargetImpressionOption[] = [
  50,
  100,
  500,
  1000,
];

interface TargetImpressionCardProps {
  metrics: PublisherMetrics;
  adConfig: AdSdkConfig;
  onSelectTarget: (target: TargetImpressionOption) => void;
  onDismissNotification: () => void;
}

export function TargetImpressionCard({
  metrics,
  adConfig,
  onSelectTarget,
  onDismissNotification,
}: TargetImpressionCardProps) {
  const { activeTarget, achievedNotificationVisible } = metrics.targetImpression;

  const actualDailyImpressions =
    metrics.dailyBannerImpressions + metrics.dailyRewardedCompletions;
  const totalImpressions =
    metrics.bannerImpressions + metrics.rewardedCompletions;

  const rawPercentage =
    activeTarget > 0 ? (actualDailyImpressions / activeTarget) * 100 : 0;
  const clampedPercentage = Math.min(100, Math.round(rawPercentage));
  const exactPercentLabel = Math.min(100, rawPercentage).toFixed(
    rawPercentage > 0 && rawPercentage < 10 ? 1 : 0
  );
  const isAchieved = actualDailyImpressions >= activeTarget;
  const remainingImpressions = Math.max(0, activeTarget - actualDailyImpressions);

  // SVG circular gauge geometry (inspired by concentric dark obsidian meter)
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset =
    circumference - (Math.min(100, rawPercentage) / 100) * circumference;

  return (
    <section
      aria-label="Target Impression"
      className="rounded-3xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] p-5 sm:p-6 space-y-5"
    >
      {/* Achievement Notification Banner */}
      {achievedNotificationVisible && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <BellRing
              className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-[var(--md-on-surface)]">
                Target {activeTarget.toLocaleString('id-ID')} Impressions Tercapai
              </div>
              <p className="text-xs text-[var(--md-on-surface-variant)]">
                Tayangan aktual hari ini ({actualDailyImpressions.toLocaleString('id-ID')}{' '}
                impressions) telah memenuhi target aktif dari SDK iklan resmi. Anda dapat memilih target baru kapan saja.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissNotification}
            aria-label="Tutup notifikasi target tercapai"
            className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Target Option Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
            <h2 className="text-base sm:text-lg font-semibold text-[var(--md-on-surface)]">
              Target Impression
            </h2>
          </div>
          <p className="text-xs text-[var(--md-on-surface-variant)]">
            Target aktif:{' '}
            <span className="font-semibold text-[var(--md-on-surface)] tabular-nums">
              {activeTarget.toLocaleString('id-ID')} impressions
            </span>{' '}
            · Sumber data: {adConfig.sdkEnabled ? 'SDK Iklan Resmi' : 'SDK Nonaktif'}
          </p>
        </div>

        {/* 4 Target Choices */}
        <div
          role="group"
          aria-label="Pilih target tayangan iklan"
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[var(--md-surface-container)] border border-[var(--md-outline)]"
        >
          {TARGET_IMPRESSION_OPTIONS.map((option) => {
            const isSelected = activeTarget === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onSelectTarget(option)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold tabular-nums whitespace-nowrap transition-all ${
                  isSelected
                    ? 'btn-skin-gradient shadow-sm'
                    : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {option.toLocaleString('id-ID')} imp
              </button>
            );
          })}
        </div>
      </div>

      {/* Concentric Gauge + Progress Bar + Daily & Total Stats */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Radial Progress Gauge */}
        <div className="md:col-span-4 flex items-center gap-4 rounded-2xl bg-[var(--md-surface-container)] border border-[var(--md-outline)] p-4">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 104 104" aria-hidden="true">
              <circle
                cx="52"
                cy="52"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-slate-300/60 dark:text-slate-700/60"
              />
              <circle
                cx="52"
                cy="52"
                r={radius}
                fill="none"
                stroke="url(#targetGradient)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500"
              />
              <defs>
                <linearGradient id="targetGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#60a5fa" />
                  <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-lg font-bold font-mono tabular-nums text-[var(--md-on-surface)]">
                {exactPercentLabel}%
              </span>
            </div>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="text-xs text-[var(--md-on-surface-variant)]">
              Tayangan Aktual (Hari Ini)
            </div>
            <div className="text-2xl font-bold tabular-nums text-[var(--md-on-surface)]">
              {actualDailyImpressions.toLocaleString('id-ID')}
            </div>
            <div className="text-xs text-[var(--md-on-surface-variant)] tabular-nums">
              {isAchieved ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Target tercapai
                </span>
              ) : (
                <span>Kurang {remainingImpressions.toLocaleString('id-ID')} lagi</span>
              )}
            </div>
          </div>
        </div>

        {/* Linear Progress Bar + Daily & Total Breakdown */}
        <div className="md:col-span-8 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--md-on-surface)]">
                Progres Pencapaian Target
              </span>
              <span className="font-mono tabular-nums text-[var(--md-on-surface-variant)]">
                {actualDailyImpressions.toLocaleString('id-ID')} /{' '}
                {activeTarget.toLocaleString('id-ID')} impressions ({clampedPercentage}%)
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={activeTarget}
              aria-valuenow={Math.min(activeTarget, actualDailyImpressions)}
              className="h-3 w-full rounded-full bg-[var(--md-surface-container)] border border-[var(--md-outline)] overflow-hidden"
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(clampedPercentage, actualDailyImpressions > 0 ? 4 : 0)}%`,
                  background: 'var(--md-primary-gradient)',
                }}
              />
            </div>
          </div>

          {/* Daily & Total Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[var(--md-surface-container)] border border-[var(--md-outline)] px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-[var(--md-on-surface-variant)]">
                  Statistik Harian (Hari Ini)
                </div>
                <div className="text-base font-bold tabular-nums text-[var(--md-on-surface)] mt-0.5">
                  {actualDailyImpressions.toLocaleString('id-ID')} impressions
                </div>
              </div>
              <div className="text-right text-[11px] text-[var(--md-on-surface-variant)] tabular-nums">
                <div>{metrics.dailyBannerImpressions} banner</div>
                <div>{metrics.dailyRewardedCompletions} rewarded</div>
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--md-surface-container)] border border-[var(--md-outline)] px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-[var(--md-on-surface-variant)]">
                  Statistik Total (Keseluruhan)
                </div>
                <div className="text-base font-bold tabular-nums text-[var(--md-on-surface)] mt-0.5">
                  {totalImpressions.toLocaleString('id-ID')} impressions
                </div>
              </div>
              <div className="text-right text-[11px] text-[var(--md-on-surface-variant)] tabular-nums">
                <div>{metrics.bannerImpressions.toLocaleString('id-ID')} banner</div>
                <div>{metrics.rewardedCompletions.toLocaleString('id-ID')} rewarded</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Policy Disclaimer: No revenue promises & official SDK only */}
      <div className="pt-3 border-t border-[var(--md-outline)] flex items-start gap-2 text-xs text-[var(--md-on-surface-variant)]">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[var(--md-primary)]" aria-hidden="true" />
        <span>
          Penghitungan hanya mencatat tayangan sah dari SDK jaringan iklan resmi tanpa auto-click, refresh paksa, atau manipulasi trafik. Target tayangan merupakan metrik performa dan tidak menjanjikan besaran pendapatan tertentu.
        </span>
      </div>
    </section>
  );
}
