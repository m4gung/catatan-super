import {
  DEFAULT_PBKDF2_ITERATIONS,
  decryptWithPassphrase,
  encryptWithPassphrase,
  fromBase64,
  generateRandomBytes,
  generateRecoveryKey,
  importRawAesKey,
  toBase64,
  type EncryptedEnvelope,
} from './cryptoService';

export interface VaultMetadata {
  version: 1;
  wrappedDek: EncryptedEnvelope;
  wrappedRecoveryDek: EncryptedEnvelope;
  createdAt: number;
  updatedAt: number;
  autoLockMinutes: 1 | 5 | 10 | 15 | 30;
  lockOnHidden: boolean;
}

const VAULT_META_KEY = 'supernotes.vaultMeta';

export function loadVaultMetadata(): VaultMetadata | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(VAULT_META_KEY);
    return raw ? (JSON.parse(raw) as VaultMetadata) : null;
  } catch {
    return null;
  }
}

export function saveVaultMetadata(meta: VaultMetadata): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(VAULT_META_KEY, JSON.stringify(meta));
}

export function isVaultConfigured(): boolean {
  return loadVaultMetadata() !== null;
}

export async function setupVault(
  masterPassword: string,
  iterations = DEFAULT_PBKDF2_ITERATIONS
): Promise<{ dek: CryptoKey; recoveryKey: string; metadata: VaultMetadata }> {
  if (masterPassword.length < 8) {
    throw new Error('Master password must be at least 8 characters.');
  }

  const dekBytes = generateRandomBytes(32);
  const dekB64 = toBase64(dekBytes);
  const recoveryKey = generateRecoveryKey();

  const [wrappedDek, wrappedRecoveryDek, dek] = await Promise.all([
    encryptWithPassphrase(dekB64, masterPassword, 'vault-dek', iterations),
    encryptWithPassphrase(dekB64, recoveryKey, 'vault-recovery-dek', iterations),
    importRawAesKey(dekBytes),
  ]);

  const now = Date.now();
  const metadata: VaultMetadata = {
    version: 1,
    wrappedDek,
    wrappedRecoveryDek,
    createdAt: now,
    updatedAt: now,
    autoLockMinutes: 5,
    lockOnHidden: true,
  };
  saveVaultMetadata(metadata);

  return { dek, recoveryKey, metadata };
}

export async function unlockVaultWithPassword(masterPassword: string): Promise<CryptoKey> {
  const meta = loadVaultMetadata();
  if (!meta) throw new Error('Vault has not been configured yet.');
  try {
    const dekB64 = await decryptWithPassphrase(meta.wrappedDek, masterPassword, 'vault-dek');
    return importRawAesKey(fromBase64(dekB64));
  } catch {
    throw new Error('Invalid master password.');
  }
}

export async function unlockVaultWithRecoveryKey(recoveryKey: string): Promise<CryptoKey> {
  const meta = loadVaultMetadata();
  if (!meta) throw new Error('Vault has not been configured yet.');
  try {
    const dekB64 = await decryptWithPassphrase(
      meta.wrappedRecoveryDek,
      recoveryKey.trim(),
      'vault-recovery-dek'
    );
    return importRawAesKey(fromBase64(dekB64));
  } catch {
    throw new Error('Invalid recovery key.');
  }
}

export async function changeVaultMasterPassword(
  currentPassword: string,
  newPassword: string,
  iterations = DEFAULT_PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  if (newPassword.length < 8) {
    throw new Error('New master password must be at least 8 characters.');
  }
  const meta = loadVaultMetadata();
  if (!meta) throw new Error('Vault has not been configured yet.');

  let dekB64: string;
  try {
    dekB64 = await decryptWithPassphrase(meta.wrappedDek, currentPassword, 'vault-dek');
  } catch {
    throw new Error('Current master password is incorrect.');
  }

  const wrappedDek = await encryptWithPassphrase(dekB64, newPassword, 'vault-dek', iterations);
  saveVaultMetadata({
    ...meta,
    wrappedDek,
    updatedAt: Date.now(),
  });
  return importRawAesKey(fromBase64(dekB64));
}

export function updateVaultSecurityPrefs(
  patch: Partial<Pick<VaultMetadata, 'autoLockMinutes' | 'lockOnHidden'>>
): VaultMetadata | null {
  const meta = loadVaultMetadata();
  if (!meta) return null;
  const next: VaultMetadata = {
    ...meta,
    ...patch,
    updatedAt: Date.now(),
  };
  saveVaultMetadata(next);
  return next;
}
