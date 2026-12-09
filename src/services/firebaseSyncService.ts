import type { Note } from '@/types/entities';

export interface FirebaseSyncConfig {
  projectId: string;
  apiKey: string;
  userId: string;
  idToken: string;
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

/**
 * Pushes a single note to Firestore REST API under users/{userId}/notes/{noteId}.
 */
export async function pushNoteToFirestore(
  cfg: FirebaseSyncConfig,
  note: Note
): Promise<void> {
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
