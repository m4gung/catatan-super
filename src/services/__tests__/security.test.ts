// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_PBKDF2_ITERATIONS,
  decryptWithAesKey,
  decryptWithPassphrase,
  encryptWithAesKey,
  encryptWithPassphrase,
  generateRandomBytes,
  generateRecoveryKey,
  generateSecurePassword,
  importRawAesKey,
} from '@/services/security/cryptoService';
import {
  changeVaultMasterPassword,
  isVaultConfigured,
  setupVault,
  unlockVaultWithPassword,
  unlockVaultWithRecoveryKey,
} from '@/services/security/vaultService';
import {
  decryptNoteFromStorage,
  encryptNoteForStorage,
} from '@/services/security/noteEncryptionService';
import { isNoteAllowedForAi } from '@/services/aiService';
import { pushNoteToFirestore, backupToFirebase, restoreFromFirebase } from '@/services/firebaseSyncService';
import type { Note } from '@/types/entities';

function makeNote(overrides: Partial<Note> = {}): Note {
  const now = Date.now();
  return {
    id: 'note-1',
    folderId: 'folder-1',
    projectId: null,
    title: 'Production Secret',
    content: 'API_KEY=super-secret-token-123',
    format: 'markdown',
    tags: ['prod', 'secret'],
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    version: 1,
    ...overrides,
  };
}

const memoryStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, String(value));
  },
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  clear: () => {
    memoryStorage.clear();
  },
};

describe('Security & Encrypted Vault', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', localStorageMock);
    memoryStorage.clear();
    vi.restoreAllMocks();
  });

  it('uses 600,000 PBKDF2-SHA256 iterations by default and generates random nonces/salts', async () => {
    expect(DEFAULT_PBKDF2_ITERATIONS).toBe(600_000);

    const env1 = await encryptWithPassphrase('hello-secret', 'StrongPass123!', 'aad-1', 1000);
    const env2 = await encryptWithPassphrase('hello-secret', 'StrongPass123!', 'aad-1', 1000);

    expect(env1.v).toBe(1);
    expect(env1.alg).toBe('AES-256-GCM');
    expect(env1.kdf).toBe('PBKDF2-SHA256');
    expect(env1.iv).not.toBe(env2.iv);
    expect(env1.salt).not.toBe(env2.salt);
    expect(env1.ct).not.toBe(env2.ct);

    const decrypted = await decryptWithPassphrase(env1, 'StrongPass123!', 'aad-1');
    expect(decrypted).toBe('hello-secret');
  });

  it('rejects wrong passphrase, tampered ciphertext, and mismatched AAD', async () => {
    const env = await encryptWithPassphrase('top-secret', 'CorrectPass!99', 'note-aad', 1000);

    await expect(decryptWithPassphrase(env, 'WrongPass!99', 'note-aad')).rejects.toThrow();
    await expect(decryptWithPassphrase(env, 'CorrectPass!99', 'wrong-aad')).rejects.toThrow();

    const tampered = { ...env, ct: env.ct.slice(0, -4) + 'AAAA' };
    await expect(decryptWithPassphrase(tampered, 'CorrectPass!99', 'note-aad')).rejects.toThrow();
  });

  it('generates strong recovery keys and passwords without storing plaintext', () => {
    const recovery = generateRecoveryKey();
    expect(recovery).toMatch(/^[0-9A-F]{4}(-[0-9A-F]{4}){11}$/);

    const pw = generateSecurePassword(24);
    expect(pw.length).toBe(24);
  });

  it('supports Vault setup, password unlock, recovery unlock, and master password change', async () => {
    expect(isVaultConfigured()).toBe(false);

    const { dek, recoveryKey } = await setupVault('MasterPass!2026', 1000);
    expect(isVaultConfigured()).toBe(true);
    expect(localStorage.getItem('supernotes.vaultMeta')).not.toContain('MasterPass!2026');

    const noteEnv = await encryptWithAesKey('vault-payload', dek, 'note-xyz');

    await expect(unlockVaultWithPassword('WrongPass!2026')).rejects.toThrow(
      'Invalid master password.'
    );

    const unlockedDek = await unlockVaultWithPassword('MasterPass!2026');
    expect(await decryptWithAesKey(noteEnv, unlockedDek, 'note-xyz')).toBe('vault-payload');

    const recoveryDek = await unlockVaultWithRecoveryKey(recoveryKey);
    expect(await decryptWithAesKey(noteEnv, recoveryDek, 'note-xyz')).toBe('vault-payload');

    await changeVaultMasterPassword('MasterPass!2026', 'NewMasterPass!2027', 1000);
    await expect(unlockVaultWithPassword('MasterPass!2026')).rejects.toThrow();

    const newDek = await unlockVaultWithPassword('NewMasterPass!2027');
    expect(await decryptWithAesKey(noteEnv, newDek, 'note-xyz')).toBe('vault-payload');
  });

  it('encrypts notes for IndexedDB storage and scrubs plaintext fields', async () => {
    const dek = await importRawAesKey(generateRandomBytes(32));
    const plain = makeNote({
      id: 'cred-1',
      isCredential: true,
      title: 'AWS Root Account',
      content: 'secret-notes',
      tags: ['aws', 'root'],
    });

    const encryptedPatch = await encryptNoteForStorage(plain, dek, {
      title: plain.title,
      content: plain.content,
      tags: plain.tags,
      credential: {
        serviceUrl: 'https://console.aws.amazon.com',
        username: 'admin@example.com',
        password: 'UltraSecretPassword!',
        apiKey: 'AKIAIOSFODNN7EXAMPLE',
      },
    });

    expect(encryptedPatch.isLocked).toBe(true);
    expect(encryptedPatch.title).toBe('AWS Root Account');
    expect(encryptedPatch.content).toBe('');
    expect(encryptedPatch.tags).toEqual([]);
    expect(encryptedPatch.encryptedEnvelope).toBeDefined();
    expect(JSON.stringify(encryptedPatch)).not.toContain('UltraSecretPassword!');
    expect(JSON.stringify(encryptedPatch)).not.toContain('AKIAIOSFODNN7EXAMPLE');

    const storedNote: Note = { ...plain, ...encryptedPatch };
    const decrypted = await decryptNoteFromStorage(storedNote, dek);
    expect(decrypted.title).toBe('AWS Root Account');
    expect(decrypted.credential?.password).toBe('UltraSecretPassword!');
    expect(decrypted.credential?.apiKey).toBe('AKIAIOSFODNN7EXAMPLE');
  });

  it('strictly isolates locked and credential notes from AI pathways', () => {
    expect(isNoteAllowedForAi(makeNote())).toBe(true);
    expect(isNoteAllowedForAi(makeNote({ isLocked: true }))).toBe(false);
    expect(isNoteAllowedForAi(makeNote({ isCredential: true }))).toBe(false);
    expect(
      isNoteAllowedForAi(
        makeNote({
          encryptedEnvelope: {
            v: 1,
            alg: 'AES-256-GCM',
            iv: 'abc',
            ct: 'def',
          },
        })
      )
    ).toBe(false);
  });

  it('blocks unencrypted single-note Firestore push for locked/credential notes and encrypts Firebase backup when passphrase is set', async () => {
    const cfg = {
      projectId: 'demo-project',
      apiKey: 'demo-key',
      userId: 'user-1',
      idToken: 'token-1',
    };

    await expect(
      pushNoteToFirestore(cfg, makeNote({ isLocked: true }))
    ).rejects.toThrow(/Locked or credential notes/);

    await expect(
      pushNoteToFirestore(cfg, makeNote({ isCredential: true }))
    ).rejects.toThrow(/Locked or credential notes/);

    let capturedBody: string | null = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      if (init?.method === 'PATCH' && typeof init.body === 'string') {
        capturedBody = init.body;
        return new Response(JSON.stringify({ name: 'ok' }), { status: 200 });
      }
      if (capturedBody) {
        const parsed = JSON.parse(capturedBody);
        return new Response(JSON.stringify({ fields: parsed.fields }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    });

    await backupToFirebase(cfg, 'CloudSyncSecret!99');
    expect(capturedBody).not.toBeNull();
    const doc = JSON.parse(capturedBody!);
    expect(doc.fields.encrypted.booleanValue).toBe(true);
    expect(doc.fields.payloadEnvelope.stringValue).toBeTruthy();
    expect(doc.fields.payloadJson).toBeUndefined();

    await expect(restoreFromFirebase(cfg, 'merge-skip')).rejects.toThrow(
      /This Firebase backup is encrypted/
    );
    await expect(restoreFromFirebase(cfg, 'merge-skip', 'WrongSyncSecret')).rejects.toThrow();
  });
});
