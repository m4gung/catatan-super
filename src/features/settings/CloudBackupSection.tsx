import { useRef, useState } from 'react';
import { Cloud, Download, FolderSync, Lock, RefreshCw, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { db } from '@/database/db';
import {
  createPortableZipBlob,
  downloadPortableZipBackup,
  restorePortableZipBlob,
} from '@/services/cryptoBackupService';
import {
  backupToFirebase,
  loadFirebaseAutoBackupState,
  loadStoredFirebaseSession,
  refreshFirebaseIdToken,
  restoreFromFirebase,
  saveFirebaseAutoBackupState,
  saveStoredFirebaseSession,
  signInFirebaseEmailPassword,
  signInFirebaseWithGoogleAccessToken,
  type FirebaseAutoBackupMode,
  type FirebaseAutoBackupState,
  type StoredFirebaseSession,
} from '@/services/firebaseSyncService';
import {
  isTauriRuntime,
  openBackupFileTauri,
  pickSyncFolder,
  writeBlobToSyncFolder,
} from '@/services/platformFileService';
import {
  downloadDriveBackup,
  enforceDriveRetention,
  fetchGoogleUserProfile,
  listDriveBackups,
  requestGoogleToken,
  uploadBackupToDrive,
  type DriveBackupItem,
  type GoogleUserProfile,
} from '@/services/googleDriveService';

export function CloudBackupSection() {
  const [passphrase, setPassphrase] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [clientId, setClientId] = useState(() =>
    typeof localStorage !== 'undefined' ? (localStorage.getItem('supernotes.googleClientId') ?? '') : ''
  );
  const [userProfile, setUserProfile] = useState<GoogleUserProfile | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [driveBackups, setDriveBackups] = useState<DriveBackupItem[]>([]);
  const [schedule, setSchedule] = useState<'manual' | 'daily' | 'weekly'>('manual');
  const [retention, setRetention] = useState(10);
  const [lastHash, setLastHash] = useState<string | null>(null);
  const [firebaseProjectId, setFirebaseProjectId] = useState(() =>
    typeof localStorage !== 'undefined' ? (localStorage.getItem('supernotes.fbProjectId') ?? '') : ''
  );
  const [firebaseApiKey, setFirebaseApiKey] = useState(() =>
    typeof localStorage !== 'undefined' ? (localStorage.getItem('supernotes.fbApiKey') ?? '') : ''
  );
  const [firebaseEmail, setFirebaseEmail] = useState('');
  const [firebasePassword, setFirebasePassword] = useState('');
  const [firebasePassphrase, setFirebasePassphrase] = useState(() =>
    typeof localStorage !== 'undefined' ? (localStorage.getItem('supernotes.fbPassphrase') ?? '') : ''
  );
  const [firebaseSession, setFirebaseSession] = useState<StoredFirebaseSession | null>(() =>
    loadStoredFirebaseSession()
  );
  const [fbAutoBackup, setFbAutoBackup] = useState<FirebaseAutoBackupState>(() =>
    loadFirebaseAutoBackupState()
  );

  const persistFirebaseSession = (session: StoredFirebaseSession | null) => {
    setFirebaseSession(session);
    saveStoredFirebaseSession(session);
  };

  const getValidFirebaseSession = async (): Promise<StoredFirebaseSession> => {
    if (!firebaseSession) throw new Error('Not signed in to Firebase.');
    const isExpired =
      typeof firebaseSession.expiresAt === 'number' &&
      Date.now() > firebaseSession.expiresAt - 60_000;
    if (!isExpired) return firebaseSession;
    if (!firebaseSession.refreshToken) {
      throw new Error('Firebase session expired. Please sign in again.');
    }
    const refreshed = await refreshFirebaseIdToken(
      firebaseApiKey.trim(),
      firebaseSession.refreshToken
    );
    const updated: StoredFirebaseSession = {
      ...firebaseSession,
      idToken: refreshed.idToken,
      refreshToken: refreshed.refreshToken,
      expiresAt: refreshed.expiresAt,
    };
    persistFirebaseSession(updated);
    return updated;
  };
  const [syncFolder, setSyncFolder] = useState<string>(() =>
    typeof localStorage !== 'undefined' ? (localStorage.getItem('supernotes.syncFolder') ?? '') : ''
  );

  const zipRestoreInputRef = useRef<HTMLInputElement>(null);
  const isDesktopApp = isTauriRuntime();

  const handleConnectGoogleAccount = async () => {
    try {
      const token = await requestGoogleToken(
        clientId,
        'openid email profile https://www.googleapis.com/auth/drive.appdata'
      );
      const profile = await fetchGoogleUserProfile(token);
      setUserProfile(profile);
      setDriveToken(token);
      const list = await listDriveBackups(token);
      setDriveBackups(list);

      if (firebaseApiKey.trim() && firebaseProjectId.trim()) {
        const fbSession = await signInFirebaseWithGoogleAccessToken(firebaseApiKey.trim(), token);
        persistFirebaseSession({
          userId: fbSession.localId,
          idToken: fbSession.idToken,
          refreshToken: fbSession.refreshToken,
          expiresAt: fbSession.expiresAt,
          email: fbSession.email || profile.email,
        });
        setStatus(`Signed in with Google (${profile.email}) — Drive & Firebase connected.`);
      } else {
        setStatus(`Signed in as ${profile.email} (Google Drive connected).`);
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Google Sign-In failed');
    }
  };

  const handleConnectDrive = async () => {
    try {
      const token = await requestGoogleToken(
        clientId,
        'https://www.googleapis.com/auth/drive.appdata'
      );
      setDriveToken(token);
      const list = await listDriveBackups(token);
      setDriveBackups(list);
      setStatus('Google Drive connected (appDataFolder scope).');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Drive authorization failed');
    }
  };

  const handleDriveBackupNow = async () => {
    if (!driveToken) return;
    try {
      const { blob, contentHash, encrypted } = await createPortableZipBlob(passphrase);
      if (lastHash === contentHash) {
        setStatus('Skipped upload: backup content unchanged since last backup.');
        return;
      }
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const ext = encrypted ? 'snbackup.enc' : 'zip';
      await uploadBackupToDrive(
        driveToken,
        blob,
        `supernotes-portable-${stamp}.${ext}`
      );
      await enforceDriveRetention(driveToken, retention);
      setLastHash(contentHash);
      const list = await listDriveBackups(driveToken);
      setDriveBackups(list);
      setStatus('Backup uploaded to Google Drive.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Drive upload failed');
    }
  };

  const handleClearLocalData = async () => {
    if (
      !window.confirm(
        'This will permanently erase ALL local notes, folders, diagrams, snippets, and attachments from IndexedDB. Continue?'
      )
    ) {
      return;
    }
    await db.delete();
    window.location.reload();
  };

  return (
    <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-center gap-2">
        <Cloud className="h-4 w-4 text-amber-500" />
        <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
          Cloud Backup & Sync (Optional)
        </h2>
      </div>

      {/* Portable Encrypted ZIP */}
      <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-xs dark:border-stone-800 dark:bg-stone-950/50">
        <div className="flex items-center gap-1.5 font-semibold text-stone-800 dark:text-stone-200">
          <Lock className="h-3.5 w-3.5 text-amber-500" />
          Portable ZIP & AES-256-GCM Encryption
        </div>
        <p className="text-stone-500 dark:text-stone-400">
          Includes manifest, notes, folders, tags, projects, snippets, diagrams, and image attachments. Leave passphrase empty for standard ZIP.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder="Optional encryption passphrase"
            className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 dark:border-stone-700 dark:bg-stone-900"
          />
          <button
            type="button"
            onClick={() => void downloadPortableZipBackup(passphrase)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600"
          >
            <Download className="h-3.5 w-3.5" />
            Export Portable ZIP
          </button>
          <input
            ref={zipRestoreInputRef}
            type="file"
            accept=".zip,.enc"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                const res = await restorePortableZipBlob(file, passphrase);
                setStatus(`Restored ${res.totalRestored} item(s) from portable backup.`);
              } catch (err) {
                setStatus(err instanceof Error ? err.message : 'Restore failed');
              }
            }}
          />
          <button
            type="button"
            onClick={async () => {
              if (isDesktopApp) {
                try {
                  const file = await openBackupFileTauri(['zip', 'enc']);
                  if (!file) return;
                  const res = await restorePortableZipBlob(file, passphrase);
                  setStatus(`Restored ${res.totalRestored} item(s) from portable backup.`);
                } catch (err) {
                  setStatus(err instanceof Error ? err.message : 'Restore failed');
                }
                return;
              }
              zipRestoreInputRef.current?.click();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 font-medium dark:border-stone-700"
          >
            <Upload className="h-3.5 w-3.5 text-amber-500" />
            Restore ZIP
          </button>
        </div>
        {passphrase && (
          <p className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-300">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            Warning: Your passphrase is never uploaded. Losing it makes encrypted backups unrecoverable.
          </p>
        )}
      </div>

      {/* Desktop Multi-Device Sync Folder (Tauri) */}
      {isDesktopApp && (
        <div className="space-y-3 rounded-xl border border-stone-200 p-4 text-xs dark:border-stone-800">
          <div className="flex items-center gap-1.5 font-semibold text-stone-800 dark:text-stone-200">
            <FolderSync className="h-3.5 w-3.5 text-amber-500" />
            Desktop Sync Folder (iCloud / Drive / OneDrive / Syncthing)
          </div>
          <p className="text-stone-500 dark:text-stone-400">
            Save portable encrypted backups directly to any cloud-synced folder on this computer so Web, Desktop, and Mobile devices can restore from the same file.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const picked = await pickSyncFolder();
                if (picked) {
                  setSyncFolder(picked);
                  localStorage.setItem('supernotes.syncFolder', picked);
                  setStatus(`Sync folder set to ${picked}`);
                }
              }}
              className="rounded-lg border border-stone-300 px-3 py-1.5 font-medium dark:border-stone-700"
            >
              {syncFolder ? 'Change Sync Folder' : 'Choose Sync Folder'}
            </button>
            {syncFolder && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    const { blob, encrypted } = await createPortableZipBlob(passphrase);
                    const ext = encrypted ? 'snbackup.enc' : 'zip';
                    const savedPath = await writeBlobToSyncFolder(
                      syncFolder,
                      blob,
                      `supernotes-sync-latest.${ext}`
                    );
                    setStatus(`Saved multi-device sync backup to ${savedPath}`);
                  } catch (err) {
                    setStatus(err instanceof Error ? err.message : 'Sync folder save failed');
                  }
                }}
                className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600"
              >
                Sync Now to Folder
              </button>
            )}
          </div>
          {syncFolder && (
            <p className="truncate font-mono text-[11px] text-stone-500 dark:text-stone-400">
              {syncFolder}
            </p>
          )}
        </div>
      )}

      {/* Google Account & Drive */}
      <div className="space-y-3 rounded-xl border border-stone-200 p-4 text-xs dark:border-stone-800">
        <div className="font-semibold text-stone-800 dark:text-stone-200">
          Google Account & Google Drive Backup
        </div>
        <input
          type="text"
          value={clientId}
          onChange={(e) => {
            setClientId(e.target.value);
            localStorage.setItem('supernotes.googleClientId', e.target.value);
          }}
          placeholder="Google OAuth Client ID (e.g. xxx.apps.googleusercontent.com)"
          className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 dark:border-stone-700 dark:bg-stone-800"
        />

        <div className="flex flex-wrap items-center gap-2">
          {!userProfile ? (
            <button
              type="button"
              onClick={() => void handleConnectGoogleAccount()}
              className="rounded-lg border border-stone-300 px-3 py-1.5 font-medium hover:bg-stone-100 dark:border-stone-700"
            >
              Sign In with Google (Drive + Firebase)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setUserProfile(null)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 font-medium"
            >
              Disconnect ({userProfile.email})
            </button>
          )}

          {!driveToken ? (
            <button
              type="button"
              onClick={() => void handleConnectDrive()}
              className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600"
            >
              Connect Google Drive
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleDriveBackupNow()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Backup Now
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <select
            aria-label="Backup schedule"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value as 'manual' | 'daily' | 'weekly')}
            className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="manual">Manual Backup</option>
            <option value="daily">Daily (while app open)</option>
            <option value="weekly">Weekly (while app open)</option>
          </select>
          <input
            type="number"
            min={1}
            max={50}
            value={retention}
            onChange={(e) => setRetention(Number(e.target.value) || 10)}
            aria-label="Backup retention count"
            className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 dark:border-stone-700 dark:bg-stone-800"
          />
        </div>

        {driveBackups.length > 0 && (
          <div className="space-y-1 border-t border-stone-100 pt-2 dark:border-stone-800">
            <div className="font-medium text-stone-500">Drive Backup History</div>
            {driveBackups.map((b) => (
              <div key={b.id} className="flex items-center justify-between py-1">
                <span className="truncate">{b.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    if (!driveToken) return;
                    const blob = await downloadDriveBackup(driveToken, b.id);
                    const res = await restorePortableZipBlob(blob, passphrase);
                    setStatus(`Restored ${res.totalRestored} items from Drive.`);
                  }}
                  className="text-amber-600 hover:underline"
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Firebase Cloud Backup & Restore */}
      <div className="space-y-3 rounded-xl border border-stone-200 p-4 text-xs dark:border-stone-800">
        <div className="flex items-center justify-between gap-2">
          <div className="font-semibold text-stone-800 dark:text-stone-200">
            Firebase Cloud Backup &amp; Restore
          </div>
          <span
            className={
              firebasePassphrase.trim()
                ? 'rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300'
                : 'rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300'
            }
          >
            {firebasePassphrase.trim() ? 'Client-Side AES-256-GCM' : 'Not Encrypted (Plaintext)'}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={firebaseProjectId}
            onChange={(e) => {
              setFirebaseProjectId(e.target.value);
              localStorage.setItem('supernotes.fbProjectId', e.target.value);
            }}
            placeholder="Firebase Project ID"
            className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 dark:border-stone-700 dark:bg-stone-800"
          />
          <input
            type="password"
            value={firebaseApiKey}
            onChange={(e) => {
              setFirebaseApiKey(e.target.value);
              localStorage.setItem('supernotes.fbApiKey', e.target.value);
            }}
            placeholder="Firebase Web API Key"
            className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 dark:border-stone-700 dark:bg-stone-800"
          />
        </div>
        <input
          type="password"
          value={firebasePassphrase}
          onChange={(e) => {
            setFirebasePassphrase(e.target.value);
            localStorage.setItem('supernotes.fbPassphrase', e.target.value);
          }}
          placeholder="Firebase E2EE Passphrase (recommended — encrypts payload before upload)"
          className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 dark:border-stone-700 dark:bg-stone-800"
        />

        {!firebaseSession ? (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="email"
                value={firebaseEmail}
                onChange={(e) => setFirebaseEmail(e.target.value)}
                placeholder="Email"
                className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 dark:border-stone-700 dark:bg-stone-800"
              />
              <input
                type="password"
                value={firebasePassword}
                onChange={(e) => setFirebasePassword(e.target.value)}
                placeholder="Password"
                className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 dark:border-stone-700 dark:bg-stone-800"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const session = await signInFirebaseEmailPassword(
                      firebaseApiKey.trim(),
                      firebaseEmail.trim(),
                      firebasePassword,
                      'signIn'
                    );
                    persistFirebaseSession({
                      userId: session.localId,
                      idToken: session.idToken,
                      refreshToken: session.refreshToken,
                      expiresAt: session.expiresAt,
                      email: session.email,
                    });
                    setFirebasePassword('');
                    setStatus(`Firebase connected as ${session.email}`);
                  } catch (err) {
                    setStatus(err instanceof Error ? err.message : 'Firebase Sign-In failed');
                  }
                }}
                className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600"
              >
                Sign In Firebase
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const session = await signInFirebaseEmailPassword(
                      firebaseApiKey.trim(),
                      firebaseEmail.trim(),
                      firebasePassword,
                      'signUp'
                    );
                    persistFirebaseSession({
                      userId: session.localId,
                      idToken: session.idToken,
                      refreshToken: session.refreshToken,
                      expiresAt: session.expiresAt,
                      email: session.email,
                    });
                    setFirebasePassword('');
                    setStatus(`Firebase account created & signed in as ${session.email}`);
                  } catch (err) {
                    setStatus(err instanceof Error ? err.message : 'Firebase Sign-Up failed');
                  }
                }}
                className="rounded-lg border border-stone-300 px-3 py-1.5 font-medium dark:border-stone-700"
              >
                Create Account
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  const activeSession = await getValidFirebaseSession();
                    const res = await backupToFirebase(
                      {
                        projectId: firebaseProjectId.trim(),
                        apiKey: firebaseApiKey.trim(),
                        userId: activeSession.userId,
                        idToken: activeSession.idToken,
                      },
                      firebasePassphrase
                    );
                    const nextAuto = { ...fbAutoBackup, lastBackupAt: Date.now(), lastError: null };
                    setFbAutoBackup(nextAuto);
                    saveFirebaseAutoBackupState(nextAuto);
                    setStatus(
                      `Backed up ${res.noteCount} note(s) to Firebase Firestore (${res.encrypted ? 'AES-256-GCM Encrypted' : 'Plaintext'}).`
                    );
                } catch (err) {
                  setStatus(err instanceof Error ? err.message : 'Firebase backup failed');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Backup Now to Firebase
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const activeSession = await getValidFirebaseSession();
                  const res = await restoreFromFirebase(
                    {
                      projectId: firebaseProjectId.trim(),
                      apiKey: firebaseApiKey.trim(),
                      userId: activeSession.userId,
                      idToken: activeSession.idToken,
                    },
                    'merge-skip',
                    firebasePassphrase
                  );
                  setStatus(`Restored ${res.totalRestored} item(s) from Firebase.`);
                } catch (err) {
                  setStatus(err instanceof Error ? err.message : 'Firebase restore failed');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 font-medium dark:border-stone-700"
            >
              <Upload className="h-3.5 w-3.5 text-amber-500" />
              Restore from Firebase
            </button>
            <button
              type="button"
              onClick={() => persistFirebaseSession(null)}
              className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-stone-500 dark:border-stone-700"
            >
              Sign Out ({firebaseSession.email})
            </button>
          </div>
        )}

        {firebaseSession && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2.5 dark:border-stone-800">
            <label htmlFor="fb-auto-backup" className="text-stone-600 dark:text-stone-300">
              Auto-Backup to Firebase
            </label>
            <div className="flex items-center gap-2">
              <select
                id="fb-auto-backup"
                value={fbAutoBackup.mode}
                onChange={(e) => {
                  const next: FirebaseAutoBackupState = {
                    ...fbAutoBackup,
                    mode: e.target.value as FirebaseAutoBackupMode,
                  };
                  setFbAutoBackup(next);
                  saveFirebaseAutoBackupState(next);
                }}
                className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 dark:border-stone-700 dark:bg-stone-800"
              >
                <option value="off">Off (Manual only)</option>
                <option value="on-change">Auto on Changes (8s)</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
              {fbAutoBackup.lastBackupAt && (
                <span className="text-[11px] text-stone-400">
                  Last: {new Date(fbAutoBackup.lastBackupAt).toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {status && (
        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">{status}</p>
      )}

      <div className="flex justify-end border-t border-stone-100 pt-3 dark:border-stone-800">
        <button
          type="button"
          onClick={() => void handleClearLocalData()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/30"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Local Data
        </button>
      </div>
    </section>
  );
}
