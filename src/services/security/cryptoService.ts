export interface EncryptedEnvelope {
  v: 1;
  alg: 'AES-256-GCM';
  kdf?: 'PBKDF2-SHA256';
  iterations?: number;
  salt?: string;
  iv: string;
  ct: string;
  aad?: string;
}

export const DEFAULT_PBKDF2_ITERATIONS = 600_000;

export function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function generateRandomBytes(length: number): Uint8Array<ArrayBuffer> {
  const buf = new Uint8Array(new ArrayBuffer(length));
  crypto.getRandomValues(buf);
  return buf;
}

export function generateRecoveryKey(): string {
  const raw = generateRandomBytes(24);
  const hex = Array.from(raw, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return hex.match(/.{1,4}/g)?.join('-') ?? hex;
}

export function generateSecurePassword(length = 20): string {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+';
  const random = generateRandomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += charset[random[i] % charset.length];
  }
  return out;
}

export async function deriveKeyFromPassphrase(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations = DEFAULT_PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function importRawAesKey(rawBytes: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    rawBytes,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptWithAesKey(
  plaintext: string,
  key: CryptoKey,
  aad?: string
): Promise<EncryptedEnvelope> {
  const iv = generateRandomBytes(12);
  const enc = new TextEncoder();
  const params: AesGcmParams = {
    name: 'AES-GCM',
    iv,
    ...(aad ? { additionalData: enc.encode(aad) } : {}),
  };

  const ciphertext = await crypto.subtle.encrypt(params, key, enc.encode(plaintext));
  return {
    v: 1,
    alg: 'AES-256-GCM',
    iv: toBase64(iv),
    ct: toBase64(new Uint8Array(ciphertext)),
    ...(aad ? { aad } : {}),
  };
}

export async function decryptWithAesKey(
  envelope: EncryptedEnvelope,
  key: CryptoKey,
  expectedAad?: string
): Promise<string> {
  if (!envelope || envelope.v !== 1 || envelope.alg !== 'AES-256-GCM' || !envelope.iv || !envelope.ct) {
    throw new Error('Unsupported or malformed encryption envelope.');
  }
  if (expectedAad && envelope.aad !== expectedAad) {
    throw new Error('Authenticated metadata mismatch.');
  }

  const enc = new TextEncoder();
  const aadStr = expectedAad ?? envelope.aad;
  const params: AesGcmParams = {
    name: 'AES-GCM',
    iv: fromBase64(envelope.iv),
    ...(aadStr ? { additionalData: enc.encode(aadStr) } : {}),
  };

  try {
    const plainBuf = await crypto.subtle.decrypt(params, key, fromBase64(envelope.ct));
    return new TextDecoder().decode(plainBuf);
  } catch {
    throw new Error('Decryption failed: invalid key or corrupted ciphertext.');
  }
}

export async function encryptWithPassphrase(
  plaintext: string,
  passphrase: string,
  aad?: string,
  iterations = DEFAULT_PBKDF2_ITERATIONS
): Promise<EncryptedEnvelope> {
  const salt = generateRandomBytes(16);
  const key = await deriveKeyFromPassphrase(passphrase, salt, iterations);
  const envelope = await encryptWithAesKey(plaintext, key, aad);
  return {
    ...envelope,
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: toBase64(salt),
  };
}

export async function decryptWithPassphrase(
  envelope: EncryptedEnvelope,
  passphrase: string,
  expectedAad?: string
): Promise<string> {
  if (!envelope || envelope.kdf !== 'PBKDF2-SHA256' || !envelope.salt || !envelope.iterations) {
    throw new Error('Missing key derivation parameters in encryption envelope.');
  }
  const key = await deriveKeyFromPassphrase(
    passphrase,
    fromBase64(envelope.salt),
    envelope.iterations
  );
  return decryptWithAesKey(envelope, key, expectedAad);
}
