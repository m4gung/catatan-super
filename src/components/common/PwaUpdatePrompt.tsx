import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { Workbox } from 'workbox-window';

export function PwaUpdatePrompt() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [wb, setWb] = useState<Workbox | null>(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;

    const workbox = new Workbox('./sw.js');
    workbox.addEventListener('waiting', () => {
      setWb(workbox);
      setNeedRefresh(true);
    });
    workbox.register().catch(() => {
      // Service worker registration may fail in unsupported contexts
    });
  }, []);

  if (!needRefresh) return null;

  const handleUpdate = () => {
    if (wb) {
      wb.addEventListener('controlling', () => {
        window.location.reload();
      });
      wb.messageSkipWaiting();
    }
  };

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-xl border border-amber-300 bg-white px-4 py-3 text-sm shadow-lg dark:border-amber-500/40 dark:bg-stone-900"
    >
      <span className="text-stone-700 dark:text-stone-200">
        A new version of SuperNotes is ready.
      </span>
      <button
        type="button"
        onClick={handleUpdate}
        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Update
      </button>
      <button
        type="button"
        aria-label="Dismiss update notification"
        onClick={() => setNeedRefresh(false)}
        className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
