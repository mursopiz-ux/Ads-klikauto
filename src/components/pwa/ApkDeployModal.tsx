import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Package,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import type { AdSdkConfig, UserProfile } from '../../types/publisher';
import { exportAndroidStudioProjectZip } from '../../utils/androidProjectExporter';

interface ApkDeployModalProps {
  open: boolean;
  adConfig: AdSdkConfig;
  profile: UserProfile;
  onClose: () => void;
}

export function ApkDeployModal({
  open,
  adConfig,
  profile,
  onClose,
}: ApkDeployModalProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipDownloaded, setZipDownloaded] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const manifestUrl = `${currentOrigin}/manifest.webmanifest`;
  const bubblewrapCmd = `npx @bubblewrap/cli init --manifest ${manifestUrl} && npx @bubblewrap/cli build`;

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      await exportAndroidStudioProjectZip(adConfig, profile);
      setZipDownloaded(true);
      window.setTimeout(() => setZipDownloaded(false), 3000);
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="apk-deploy-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--md-surface-container-high)] border border-[var(--md-outline)] shadow-2xl">
        <div className="sm:hidden w-10 h-1.5 bg-slate-400/50 rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[var(--md-outline)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Package className="w-5 h-5 text-[var(--md-primary)] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="apk-deploy-title"
                className="text-base font-semibold text-[var(--md-on-surface)] truncate"
              >
                Download & Deploy APK Android
              </h2>
              <p className="text-xs text-[var(--md-on-surface-variant)] truncate">
                Pilih jalur instalasi langsung atau build APK native
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog download APK"
            className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Option 1: Direct Native Android Project ZIP Download */}
          <section className="rounded-2xl border border-[var(--md-outline)] bg-[var(--md-surface-container)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[var(--md-on-surface)]">
                  1. Unduh Proyek Native Android (.zip)
                </h3>
                <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 leading-relaxed">
                  Berisi kode lengkap Kotlin + Jetpack Compose + AdMob (sinkron dengan skin dan Ad Unit ID aktif Anda) serta workflow GitHub Actions untuk menghasilkan file <code>app-debug.apk</code>.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={downloadingZip}
              onClick={handleDownloadZip}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl btn-skin-gradient text-sm font-semibold transition-opacity hover:opacity-95 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {downloadingZip
                  ? 'Menyiapkan Paket Android...'
                  : zipDownloaded
                    ? 'Proyek Android (.zip) Terunduh'
                    : `Download SmartPublisher-Android-${profile.skin}.zip`}
              </span>
            </button>

            <div className="text-[11px] text-[var(--md-on-surface-variant)] space-y-1 pt-1">
              <div>
                • <strong>Via GitHub Actions (Tanpa Android Studio):</strong> Unggah isi ZIP ke repositori GitHub → jalankan workflow <em>Build Android APK</em> → unduh artefak <code>app-debug.apk</code>.
              </div>
              <div>
                • <strong>Via Android Studio / Terminal:</strong> Ekstrak ZIP lalu jalankan <code>gradle assembleDebug</code>.
              </div>
            </div>
          </section>

          {/* Option 2: Direct Android WebAPK Install */}
          <section className="rounded-2xl border border-[var(--md-outline)] bg-[var(--md-surface-container)] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Smartphone className="w-4 h-4 text-[var(--md-primary)] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-[var(--md-on-surface)]">
                  2. Pasang Langsung di HP Android (WebAPK)
                </h3>
                <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5 leading-relaxed">
                  Buka URL deploy di Chrome Android lalu pilih <strong>Install aplikasi</strong> agar Smart Publisher terpasang di layar utama layaknya aplikasi native.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <code className="flex-1 min-w-0 truncate rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface)] px-3 py-2 text-xs font-mono text-[var(--md-on-surface)]">
                {currentOrigin}
              </code>
              <button
                type="button"
                onClick={() => handleCopy(currentOrigin, 'origin')}
                className="min-h-[40px] px-3 rounded-xl border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] text-xs font-medium text-[var(--md-on-surface)] flex items-center gap-1.5 shrink-0"
              >
                {copiedKey === 'origin' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin URL</span>
                  </>
                )}
              </button>
            </div>

            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={install}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[var(--md-primary)] text-[var(--md-primary)] text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                Install Sekarang di Perangkat Ini
              </button>
            )}
          </section>

          {/* Option 3: TWA Bubblewrap Command */}
          <section className="rounded-2xl border border-[var(--md-outline)] bg-[var(--md-surface-container)] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[var(--md-primary)] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[var(--md-on-surface)]">
                  3. Bungkus URL Deploy ke APK / AAB (Bubblewrap TWA)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(bubblewrapCmd, 'twa')}
                className="min-h-[34px] px-2.5 rounded-lg border border-[var(--md-outline)] bg-[var(--md-surface-container-high)] text-[11px] font-medium text-[var(--md-on-surface)] flex items-center gap-1 shrink-0"
              >
                {copiedKey === 'twa' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>
            <pre className="rounded-xl bg-slate-950 text-slate-100 p-3 text-[11px] font-mono overflow-x-auto">
              <code>{bubblewrapCmd}</code>
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
