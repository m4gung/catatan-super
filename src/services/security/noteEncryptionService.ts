import { decryptWithAesKey, encryptWithAesKey } from './cryptoService';
import type { CredentialRecord, Note } from '@/types/entities';

export interface DecryptedNotePayload {
  title: string;
  content: string;
  tags: string[];
  credential?: CredentialRecord;
}

/**
 * Encrypts a note's sensitive fields with AES-256-GCM (AAD = note.id) and
 * scrubs plaintext from the persisted IndexedDB fields.
 */
export async function encryptNoteForStorage(
  note: Note,
  dek: CryptoKey,
  overridePayload?: Partial<DecryptedNotePayload>
): Promise<Partial<Note>> {
  const payload: DecryptedNotePayload = {
    title: overridePayload?.title ?? note.title,
    content: overridePayload?.content ?? note.content,
    tags: overridePayload?.tags ?? note.tags,
    ...(overridePayload?.credential ? { credential: overridePayload.credential } : {}),
  };

  const encryptedEnvelope = await encryptWithAesKey(JSON.stringify(payload), dek, note.id);

  return {
    title: payload.title,
    content: '',
    tags: [],
    isLocked: true,
    encryptedEnvelope,
  };
}

export async function decryptNoteFromStorage(
  note: Note,
  dek: CryptoKey
): Promise<DecryptedNotePayload> {
  if (!note.encryptedEnvelope) {
    return {
      title: note.title,
      content: note.content,
      tags: note.tags,
    };
  }
  const raw = await decryptWithAesKey(note.encryptedEnvelope, dek, note.id);
  return JSON.parse(raw) as DecryptedNotePayload;
}
