import { CloudUpload, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/usePWAInstall';
import type { CloudSyncStatus } from '../../store/usePublisherStore';

interface OfflineIndicatorProps {
  isOnline?: boolean;
  syncStatus?: CloudSyncStatus;
  pendingCount?: number;
}

export function OfflineIndicator({
  isOnline: isOnlineProp,
  syncStatus,
  pendingCount = 0,
}: OfflineIndicatorProps) {
  const hookOnline = useOnlineStatus();
  const isOnline = isOnlineProp ?? hookOnline;

  if (!isOnline) {
    return (
      <div
        role="status"
        className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:right-auto sm:max-w-md z-50 flex items-start gap-2.5 rounded-2xl bg-amber-600 text-white px-4 py-3 text-xs font-medium shadow-lg"
      >
        <WifiOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Koneksi internet terputus. Aplikasi tetap berjalan — perubahan disimpan
          lokal dan akan disinkronkan otomatis saat kembali online
          {pendingCount > 0 ? ` (${pendingCount} antrean).` : '.'}
        </span>
      </div>
    );
  }

  if (syncStatus === 'syncing') {
    return (
      <div
        role="status"
        className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-2xl bg-[var(--md-primary)] text-[var(--md-on-primary)] px-4 py-2.5 text-xs font-medium shadow-lg"
      >
        <CloudUpload className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Koneksi tersambung — Menyinkronkan data ke Cloud Firestore...</span>
      </div>
    );
  }

  return null;
}
