import { useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import {
  backupToFirebase,
  getValidFirebaseSyncConfig,
  isFirebaseAutoBackupDue,
  loadFirebaseAutoBackupState,
  saveFirebaseAutoBackupState,
} from '@/services/firebaseSyncService';

export function useFirebaseAutoBackup(): void {
  const isOnline = useOnlineStatus();
  const isInitialMountRef = useRef(true);
  const inFlightRef = useRef(false);

  // Track latest note/folder mutation timestamp without loading full blobs
  const latestMutation = useLiveQuery(async () => {
    const [notes, folders] = await Promise.all([db.notes.toArray(), db.folders.toArray()]);
    let maxTs = 0;
    for (const n of notes) {
      if (n.updatedAt > maxTs) maxTs = n.updatedAt;
    }
    for (const f of folders) {
      if (f.updatedAt > maxTs) maxTs = f.updatedAt;
    }
    return `${notes.length}:${folders.length}:${maxTs}`;
  }, []);

  const runBackup = async () => {
    if (!isOnline || inFlightRef.current) return;
    const state = loadFirebaseAutoBackupState();
    if (state.mode === 'off') return;

    const cfg = await getValidFirebaseSyncConfig();
    if (!cfg) return;

    inFlightRef.current = true;
    try {
      const fbPassphrase =
        typeof localStorage !== 'undefined'
          ? (localStorage.getItem('supernotes.fbPassphrase') ?? '')
          : '';
      await backupToFirebase(cfg, fbPassphrase);
      saveFirebaseAutoBackupState({
        mode: state.mode,
        lastBackupAt: Date.now(),
        lastError: null,
      });
    } catch (err) {
      saveFirebaseAutoBackupState({
        ...state,
        lastError: err instanceof Error ? err.message : 'Auto-backup failed',
      });
    } finally {
      inFlightRef.current = false;
    }
  };

  // Debounced backup when data changes
  useEffect(() => {
    if (latestMutation === undefined) return;
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    const state = loadFirebaseAutoBackupState();
    if (state.mode !== 'on-change' || !isOnline) return;

    const timer = window.setTimeout(() => {
      void runBackup();
    }, 8_000);
    return () => window.clearTimeout(timer);
  }, [latestMutation, isOnline]);

  // Scheduled daily/weekly check on startup and every 15 minutes
  useEffect(() => {
    const checkDue = () => {
      const state = loadFirebaseAutoBackupState();
      if (isFirebaseAutoBackupDue(state.mode, state.lastBackupAt)) {
        void runBackup();
      }
    };
    checkDue();
    const interval = window.setInterval(checkDue, 15 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [isOnline]);
}
