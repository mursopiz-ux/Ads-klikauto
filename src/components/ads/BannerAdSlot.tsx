import { useEffect, useRef, useState } from 'react';
import { ShieldCheck, Info } from 'lucide-react';
import { AdSdkService } from '../../ads/adSdkService';
import type { AdSdkConfig } from '../../types/publisher';

interface BannerAdSlotProps {
  placement: string;
  adConfig: AdSdkConfig;
  onImpressionRecorded: (placement: string) => {
    ok: boolean;
    statusMessage: string;
  };
  onNavigateSettings?: () => void;
}

export function BannerAdSlot({
  placement,
  adConfig,
  onImpressionRecorded,
  onNavigateSettings,
}: BannerAdSlotProps) {
  const unitInfo = AdSdkService.getBannerUnitInfo(adConfig);
  const [statusNote, setStatusNote] = useState<string>('');
  const requestedPlacementRef = useRef<string | null>(null);

  useEffect(() => {
    if (!adConfig.sdkEnabled) {
      setStatusNote('SDK iklan dinonaktifkan. Aplikasi berjalan tanpa pemuatan iklan.');
      requestedPlacementRef.current = null;
      return;
    }

    const requestKey = `${placement}:${adConfig.testMode}:${unitInfo.adUnitId}`;
    if (requestedPlacementRef.current === requestKey) {
      return;
    }

    requestedPlacementRef.current = requestKey;
    const res = onImpressionRecorded(placement);
    setStatusNote(res.statusMessage);
  }, [
    adConfig.sdkEnabled,
    adConfig.testMode,
    placement,
    unitInfo.adUnitId,
    onImpressionRecorded,
  ]);

  if (!adConfig.sdkEnabled) {
    return (
      <aside
        aria-label="Slot banner iklan nonaktif"
        className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/50 px-4 py-3 text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 text-slate-500" aria-hidden="true" />
          <span>SDK iklan nonaktif — halaman tetap berfungsi penuh tanpa permintaan iklan.</span>
        </div>
        {onNavigateSettings && (
          <button
            type="button"
            onClick={onNavigateSettings}
            className="text-blue-700 dark:text-blue-300 font-medium hover:underline min-h-[44px] px-2 flex items-center"
          >
            Atur SDK
          </button>
        )}
      </aside>
    );
  }

  return (
    <aside
      aria-label="Unit Iklan Banner"
      className="rounded-2xl border border-[var(--md-outline)] bg-[var(--md-surface-container)] p-3.5 transition-colors"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs text-[var(--md-on-surface-variant)]">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[var(--md-on-surface)]">
            {unitInfo.isTestMode ? 'Iklan Uji Coba' : 'Iklan Resmi'}
          </span>
          <span aria-hidden="true">·</span>
          <span>Banner Adaptif 320x50</span>
        </div>
        <span className="font-mono text-[11px] text-[var(--md-on-surface-variant)] truncate max-w-[230px] sm:max-w-none">
          {unitInfo.adUnitId}
        </span>
      </div>

      <div className="rounded-xl bg-[var(--md-surface-container-high)] border border-[var(--md-outline)] px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--md-on-surface)] truncate">
              {unitInfo.isTestMode
                ? 'Google Mobile Ads Test Banner'
                : 'Mitra Periklanan Resmi Smart Publisher'}
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)] truncate">
              {statusNote || 'Tayangan aman, tanpa klik otomatis dan tanpa elemen penghalang.'}
            </p>
          </div>
        </div>
        <div className="text-xs text-[var(--md-on-surface-variant)] shrink-0 tabular-nums">
          {unitInfo.personalized ? 'Personalisasi Aktif' : 'Non-Personalisasi'}
        </div>
      </div>
    </aside>
  );
}
