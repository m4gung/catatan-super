import {
  createFullBackupBundle,
  restoreFullBackupJson,
  type RestoreMode,
  type RestoreSummary,
} from '@/services/backupService';
import {
  decryptWithPassphrase,
  encryptWithPassphrase,
  type EncryptedEnvelope,
} from '@/services/security/cryptoService';
import type { Note } from '@/types/entities';

export interface FirebaseSyncConfig {
  projectId: string;
  apiKey: string;
  userId: string;
  idToken: string;
}

export interface StoredFirebaseSession {
  userId: string;
  idToken: string;
  refreshToken?: string;
  expiresAt?: number;
  email: string;
}

export type FirebaseAutoBackupMode = 'off' | 'on-change' | 'daily' | 'weekly';

export interface FirebaseAutoBackupState {
  mode: FirebaseAutoBackupMode;
  lastBackupAt: number | null;
  lastError: string | null;
}

const FB_SESSION_KEY = 'supernotes.fbSession';
const FB_AUTO_BACKUP_KEY = 'supernotes.fbAutoBackup';

export function loadStoredFirebaseSession(): StoredFirebaseSession | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(FB_SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredFirebaseSession) : null;
  } catch {
    return null;
  }
}

export function saveStoredFirebaseSession(session: StoredFirebaseSession | null): void {
  if (typeof localStorage === 'undefined') return;
  if (session) {
    localStorage.setItem(FB_SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(FB_SESSION_KEY);
  }
}

export function loadFirebaseAutoBackupState(): FirebaseAutoBackupState {
  if (typeof localStorage === 'undefined') {
    return { mode: 'off', lastBackupAt: null, lastError: null };
  }
  try {
    const raw = localStorage.getItem(FB_AUTO_BACKUP_KEY);
    if (!raw) return { mode: 'off', lastBackupAt: null, lastError: null };
    return {
      mode: 'off',
      lastBackupAt: null,
      lastError: null,
      ...(JSON.parse(raw) as Partial<FirebaseAutoBackupState>),
    };
  } catch {
    return { mode: 'off', lastBackupAt: null, lastError: null };
  }
}

export function saveFirebaseAutoBackupState(state: FirebaseAutoBackupState): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(FB_AUTO_BACKUP_KEY, JSON.stringify(state));
}

export function isFirebaseAutoBackupDue(
  mode: FirebaseAutoBackupMode,
  lastBackupAt: number | null,
  now = Date.now()
): boolean {
  if (mode === 'off' || mode === 'on-change') return false;
  if (!lastBackupAt) return true;
  const intervalMs = mode === 'daily' ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  return now - lastBackupAt >= intervalMs;
}

export interface FirebaseAuthSession {
  localId: string;
  idToken: string;
  refreshToken?: string;
  expiresAt?: number;
  email: string;
}

export interface SyncConflict {
  noteId: string;
  localNote: Note;
  remoteNote: Note;
}

export function detectNoteConflict(local: Note, remote: Note): SyncConflict | null {
  if (local.version !== remote.version && local.content !== remote.content) {
    return { noteId: local.id, localNote: local, remoteNote: remote };
  }
  return null;
}

/**
 * Resolves a sync conflict without silently overwriting newer data.
 */
export function resolveConflictByVersion(local: Note, remote: Note): Note {
  if (remote.version > local.version) return remote;
  if (local.version > remote.version) return local;
  return remote.updatedAt > local.updatedAt ? remote : local;
}

export async function signInFirebaseEmailPassword(
  apiKey: string,
  email: string,
  password: string,
  mode: 'signIn' | 'signUp' = 'signIn'
): Promise<FirebaseAuthSession> {
  const endpoint = mode === 'signUp' ? 'accounts:signUp' : 'accounts:signInWithPassword';
  const url = `https://identitytoolkit.googleapis.com/v1/${endpoint}?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const data = (await res.json()) as {
    localId?: string;
    idToken?: string;
    refreshToken?: string;
    expiresIn?: string;
    email?: string;
    error?: { message?: string };
  };
  if (!res.ok || !data.idToken || !data.localId) {
    throw new Error(data.error?.message ?? `Firebase Auth failed (${res.status})`);
  }
  const expiresInSec = Number(data.expiresIn ?? '3600');
  return {
    localId: data.localId,
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: Date.now() + expiresInSec * 1000,
    email: data.email ?? email,
  };
}

export async function refreshFirebaseIdToken(
  apiKey: string,
  refreshToken: string
): Promise<{ idToken: string; refreshToken: string; expiresAt: number }> {
  const url = `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
  });
  const data = (await res.json()) as {
    id_token?: string;
    refresh_token?: string;
    expires_in?: string;
    error?: { message?: string };
  };
  if (!res.ok || !data.id_token) {
    throw new Error(data.error?.message ?? `Firebase token refresh failed (${res.status})`);
  }
  const expiresInSec = Number(data.expires_in ?? '3600');
  return {
    idToken: data.id_token,
    refreshToken: data.refresh_token ?? refreshToken,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
}

export async function signInFirebaseWithGoogleAccessToken(
  apiKey: string,
  googleAccessToken: string,
  requestUri = typeof window !== 'undefined' ? window.location.origin : 'http://localhost'
): Promise<FirebaseAuthSession> {
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      postBody: `access_token=${encodeURIComponent(googleAccessToken)}&providerId=google.com`,
      requestUri,
      returnIdpCredential: true,
      returnSecureToken: true,
    }),
  });
  const data = (await res.json()) as {
    localId?: string;
    idToken?: string;
    refreshToken?: string;
    expiresIn?: string;
    email?: string;
    error?: { message?: string };
  };
  if (!res.ok || !data.idToken || !data.localId) {
    throw new Error(data.error?.message ?? `Firebase Google Sign-In failed (${res.status})`);
  }
  const expiresInSec = Number(data.expiresIn ?? '3600');
  return {
    localId: data.localId,
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: Date.now() + expiresInSec * 1000,
    email: data.email ?? 'google-user',
  };
}

/**
 * Pushes a single note to Firestore REST API under users/{userId}/notes/{noteId}.
 */
export async function pushNoteToFirestore(
  cfg: FirebaseSyncConfig,
  note: Note
): Promise<void> {
  if (note.isLocked || note.isCredential || note.encryptedEnvelope) {
    throw new Error('Locked or credential notes cannot be pushed as plaintext to Firestore.');
  }
  const url = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/users/${cfg.userId}/notes/${note.id}?key=${cfg.apiKey}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.idToken}`,
    },
    body: JSON.stringify({
      fields: {
        id: { stringValue: note.id },
        title: { stringValue: note.title },
        content: { stringValue: note.content },
        version: { integerValue: String(note.version) },
        updatedAt: { integerValue: String(note.updatedAt) },
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Firestore sync failed (${res.status})`);
  }
}

/**
 * Backs up the full SuperNotes bundle to Firestore under users/{userId}/backups/latest.
 * Encrypts the entire payload client-side with AES-256-GCM when encryptionPassphrase is set.
 */
export async function backupToFirebase(
  cfg: FirebaseSyncConfig,
  encryptionPassphrase?: string
): Promise<{ noteCount: number; encrypted: boolean }> {
  const bundle = await createFullBackupBundle();
  const rawJson = JSON.stringify(bundle);
  const url = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/users/${cfg.userId}/backups/latest?key=${encodeURIComponent(cfg.apiKey)}`;

  const trimmedPass = encryptionPassphrase?.trim();
  const isEncrypted = Boolean(trimmedPass);
  const fields: Record<string, { stringValue?: string; integerValue?: string; booleanValue?: boolean }> = {
    app: { stringValue: 'SuperNotes' },
    exportedAt: { integerValue: String(bundle.exportedAt) },
    noteCount: { integerValue: String(bundle.data.notes.length) },
    encrypted: { booleanValue: isEncrypted },
  };

  if (trimmedPass) {
    const envelope = await encryptWithPassphrase(rawJson, trimmedPass, `firebase-backup:${cfg.userId}`);
    fields.payloadEnvelope = { stringValue: JSON.stringify(envelope) };
  } else {
    fields.payloadJson = { stringValue: rawJson };
  }

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.idToken}`,
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`Firebase backup upload failed (${res.status})`);
  }
  return { noteCount: bundle.data.notes.length, encrypted: isEncrypted };
}

export async function getValidFirebaseSyncConfig(): Promise<FirebaseSyncConfig | null> {
  if (typeof localStorage === 'undefined') return null;
  const projectId = (localStorage.getItem('supernotes.fbProjectId') ?? '').trim();
  const apiKey = (localStorage.getItem('supernotes.fbApiKey') ?? '').trim();
  const session = loadStoredFirebaseSession();
  if (!projectId || !apiKey || !session) return null;

  const isExpired =
    typeof session.expiresAt === 'number' && Date.now() > session.expiresAt - 60_000;
  if (!isExpired) {
    return { projectId, apiKey, userId: session.userId, idToken: session.idToken };
  }
  if (!session.refreshToken) return null;

  const refreshed = await refreshFirebaseIdToken(apiKey, session.refreshToken);
  const updated: StoredFirebaseSession = {
    ...session,
    idToken: refreshed.idToken,
    refreshToken: refreshed.refreshToken,
    expiresAt: refreshed.expiresAt,
  };
  saveStoredFirebaseSession(updated);
  return { projectId, apiKey, userId: updated.userId, idToken: updated.idToken };
}

/**
 * Restores the full SuperNotes bundle from Firestore users/{userId}/backups/latest.
 */
export async function restoreFromFirebase(
  cfg: FirebaseSyncConfig,
  mode: RestoreMode = 'merge-skip',
  encryptionPassphrase?: string
): Promise<RestoreSummary> {
  const url = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/users/${cfg.userId}/backups/latest?key=${encodeURIComponent(cfg.apiKey)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${cfg.idToken}`,
    },
  });
  if (!res.ok) {
    throw new Error(`Firebase restore failed (${res.status})`);
  }
  const doc = (await res.json()) as {
    fields?: {
      payloadEnvelope?: { stringValue?: string };
      payloadJson?: { stringValue?: string };
    };
  };

  const envelopeStr = doc.fields?.payloadEnvelope?.stringValue;
  if (envelopeStr) {
    const pass = encryptionPassphrase?.trim();
    if (!pass) {
      throw new Error('This Firebase backup is encrypted. Enter your backup passphrase to restore.');
    }
    const envelope = JSON.parse(envelopeStr) as EncryptedEnvelope;
    const decryptedJson = await decryptWithPassphrase(
      envelope,
      pass,
      `firebase-backup:${cfg.userId}`
    );
    return restoreFullBackupJson(decryptedJson, mode);
  }

  const payloadJson = doc.fields?.payloadJson?.stringValue;
  if (!payloadJson) {
    throw new Error('No SuperNotes backup found in Firestore.');
  }
  return restoreFullBackupJson(payloadJson, mode);
}
