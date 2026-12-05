import { useEffect, useState } from 'react';
import { Award, CheckCircle2, PlayCircle, ShieldAlert, X } from 'lucide-react';
import { AdSdkService } from '../../ads/adSdkService';
import type { AdSdkConfig } from '../../types/publisher';

interface RewardedAdModalProps {
  open: boolean;
  placement: string;
  rewardTitle: string;
  rewardDescription: string;
  adConfig: AdSdkConfig;
  onClose: () => void;
  onRewardEarned: (placement: string, watchedUntilEnd: boolean) => {
    ok: boolean;
    rewardGranted: boolean;
    message: string;
  };
}

type ModalStage = 'consent' | 'playing' | 'completed' | 'blocked';

const AD_DURATION_SECONDS = 5;

export function RewardedAdModal({
  open,
  placement,
  rewardTitle,
  rewardDescription,
  adConfig,
  onClose,
  onRewardEarned,
}: RewardedAdModalProps) {
  const [stage, setStage] = useState<ModalStage>('consent');
  const [secondsLeft, setSecondsLeft] = useState<number>(AD_DURATION_SECONDS);
  const [feedbackMessage, setFeedbackMessage] = useState<string>('');

  const unitInfo = AdSdkService.getRewardedUnitInfo(adConfig);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(AD_DURATION_SECONDS);
    setFeedbackMessage('');
    if (!adConfig.sdkEnabled) {
      setStage('blocked');
      setFeedbackMessage(
        'SDK iklan sedang tidak aktif. Anda dapat mengaktifkan kembali melalui Pengaturan atau lanjut menggunakan fitur tanpa iklan.'
      );
      return;
    }

    const policy = AdSdkService.canStartRewardedAd(placement, adConfig, true);
    if (!policy.allowed) {
      setStage('blocked');
      setFeedbackMessage(
        policy.cooldownRemainingSec
          ? `${policy.reason} Tunggu ${policy.cooldownRemainingSec} detik lagi.`
          : policy.reason ?? 'Iklan belum dapat dimuat saat ini.'
      );
      return;
    }

    setStage('consent');
  }, [open, placement, adConfig]);

  useEffect(() => {
    if (!open || stage !== 'playing') return;

    if (secondsLeft <= 0) {
      const result = onRewardEarned(placement, true);
      setFeedbackMessage(result.message);
      setStage('completed');
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [open, stage, secondsLeft, onRewardEarned, placement]);

  if (!open) return null;

  const progressPercent = Math.round(
    ((AD_DURATION_SECONDS - secondsLeft) / AD_DURATION_SECONDS) * 100
  );

  const handleCancelEarly = () => {
    if (stage === 'playing') {
      onRewardEarned(placement, false);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#17223b] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h2
              id="rewarded-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
            >
              {stage === 'playing'
                ? unitInfo.isTestMode
                  ? 'Iklan Uji Coba Sedang Berjalan'
                  : 'Iklan Rewarded Berjalan'
                : 'Iklan Rewarded Sukarela'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
              {unitInfo.adUnitId}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancelEarly}
            aria-label="Tutup dialog iklan"
            className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {stage === 'consent' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[var(--md-surface-container)] p-4 flex items-start gap-3">
                <Award className="w-6 h-6 text-[var(--md-primary)] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {rewardTitle}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {rewardDescription}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Penayangan bersifat 100% sukarela. Anda dapat membatalkan kapan saja tanpa memengaruhi akses artikel utama.
              </p>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Lain Kali
                </button>
                <button
                  type="button"
                  onClick={() => setStage('playing')}
                  className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Tonton Iklan ({AD_DURATION_SECONDS}d)</span>
                </button>
              </div>
            </div>
          )}

          {stage === 'playing' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-900 text-white p-6 text-center space-y-3">
                <p className="text-xs text-blue-300 font-medium">
                  {unitInfo.isTestMode ? 'Mode Uji Coba Resmi' : 'Tayangan SDK Resmi'}
                </p>
                <p className="text-lg font-semibold">
                  Smart Publisher Partner Showcase
                </p>
                <p className="text-sm text-slate-300">
                  Reward akan diberikan otomatis setelah hitung mundur selesai.
                </p>
                <div className="text-3xl font-bold font-mono tabular-nums text-blue-300 pt-1">
                  {secondsLeft}s
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#1a56db] dark:bg-blue-400 transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${progressPercent / 100})` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>Progres penayangan</span>
                  <span>{progressPercent}%</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCancelEarly}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Tutup Lebih Awal (Tanpa Reward)
              </button>
            </div>
          )}

          {stage === 'completed' && (
            <div className="space-y-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Reward Berhasil Diterima
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {feedbackMessage}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold transition-colors"
              >
                Selesai & Lanjutkan
              </button>
            </div>
          )}

          {stage === 'blocked' && (
            <div className="space-y-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Iklan Tidak Ditayangkan
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {feedbackMessage}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold"
              >
                Mengerti
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
