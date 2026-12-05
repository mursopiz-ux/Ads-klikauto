import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleAction}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{isInstallable ? 'Install Aplikasi Android' : 'Cara Install di Android'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="min-h-[44px] px-3.5 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isInstallable ? 'Install App' : 'Install Android'}</span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--md-surface-container-high)] border border-[var(--md-outline)] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[var(--md-primary)]" aria-hidden="true" />
                <h3
                  id="pwa-guide-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Pasang Smart Publisher di Ponsel
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan"
                className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5">
                <li>Ketuk tombol Bagikan (Share) di bilah Safari.</li>
                <li>Gulir ke bawah dan pilih Tambah ke Layar Utama (Add to Home Screen).</li>
                <li>Ketuk Tambah untuk menjalankan Smart Publisher layaknya aplikasi native.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5">
                <li>Buka tautan aplikasi ini di browser Chrome pada perangkat Android Anda.</li>
                <li>Ketuk menu titik tiga di pojok kanan atas Chrome.</li>
                <li>Pilih <strong>Install aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong> untuk memasang WebAPK Android.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[var(--md-primary)] text-[var(--md-on-primary)] text-sm font-semibold"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
