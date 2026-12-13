import { useEffect } from 'react';
import { loadVaultMetadata } from '@/services/security/vaultService';
import { getVaultAutoLockMs, useVaultStore } from '@/stores/useVaultStore';

export function useVaultAutoLock(): void {
  const isUnlocked = useVaultStore((s) => s.isUnlocked);
  const lastActivityAt = useVaultStore((s) => s.lastActivityAt);
  const lock = useVaultStore((s) => s.lock);
  const touchActivity = useVaultStore((s) => s.touchActivity);

  useEffect(() => {
    if (!isUnlocked) return;

    const onActivity = () => touchActivity();
    const events: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }));

    const onVisibilityChange = () => {
      const meta = loadVaultMetadata();
      if (document.visibilityState === 'hidden' && meta?.lockOnHidden) {
        lock();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const interval = window.setInterval(() => {
      if (Date.now() - useVaultStore.getState().lastActivityAt >= getVaultAutoLockMs()) {
        lock();
      }
    }, 15_000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onActivity));
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(interval);
    };
  }, [isUnlocked, lastActivityAt, lock, touchActivity]);
}
