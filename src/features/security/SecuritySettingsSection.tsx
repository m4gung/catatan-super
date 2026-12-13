import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Fingerprint, KeyRound, Lock, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import { db } from '@/database/db';
import {
  disableBiometricUnlock,
  enableBiometricUnlock,
  getBiometricStatus,
  type BiometricStatus,
} from '@/services/security/biometricService';
import {
  loadVaultMetadata,
  unlockVaultWithPassword,
  updateVaultSecurityPrefs,
} from '@/services/security/vaultService';
import { useVaultStore } from '@/stores/useVaultStore';
import { VaultGateModal } from './VaultGateModal';

export function SecuritySettingsSection() {
  const { isConfigured, isUnlocked, lock, changePassword } = useVaultStore();
  const [showVaultModal, setShowVaultModal] = useState(false);
  const [meta, setMeta] = useState(() => loadVaultMetadata());
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [touchIdPwd, setTouchIdPwd] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [biometric, setBiometric] = useState<BiometricStatus>({
    supported: false,
    enabled: false,
    mode: 'unsupported',
  });

  useEffect(() => {
    void getBiometricStatus().then(setBiometric);
  }, [isConfigured]);

  const notes = useLiveQuery(() => db.notes.toArray(), []) ?? [];
  const lockedCount = notes.filter((n) => n.isLocked).length;
  const credentialCount = notes.filter((n) => n.isCredential).length;
  const hasFbPassphrase =
    typeof localStorage !== 'undefined' &&
    Boolean(localStorage.getItem('supernotes.fbPassphrase')?.trim());

  return (
    <section
      aria-labelledby="security-heading"
      className="space-y-4 rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isUnlocked ? (
            <Unlock className="h-4 w-4 text-[var(--accent-primary)]" />
          ) : (
            <Lock className="h-4 w-4 text-[var(--accent-primary)]" />
          )}
          <h2 id="security-heading" className="text-sm font-semibold text-[var(--text-primary)]">
            Security, Encrypted Vault &amp; Credentials
          </h2>
        </div>
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)]">
          {!isConfigured ? 'Vault Not Configured' : isUnlocked ? 'Vault Unlocked' : 'Vault Locked'}
        </span>
      </div>

      {/* Honest Security Status Matrix */}
      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
        <div className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
          <div className="font-semibold text-[var(--text-primary)]">Locked &amp; Credential Notes</div>
          <div className="mt-0.5 text-[var(--text-secondary)]">
            {lockedCount} encrypted ({credentialCount} credentials) via AES-256-GCM
          </div>
        </div>
        <div className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
          <div className="font-semibold text-[var(--text-primary)]">AI Privacy Isolation</div>
          <div className="mt-0.5 flex items-center gap-1 text-[var(--text-secondary)]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Locked &amp; credential notes excluded from AI &amp; RAG
          </div>
        </div>
        <div className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
          <div className="font-semibold text-[var(--text-primary)]">Firebase Backup Status</div>
          <div className="mt-0.5 text-[var(--text-secondary)]">
            {hasFbPassphrase
              ? 'Encrypted (Client-side AES-256-GCM passphrase set)'
              : 'Not Encrypted (Set passphrase in Cloud Backup below)'}
          </div>
        </div>
        <div className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
          <div className="font-semibold text-[var(--text-primary)]">Standard Notes</div>
          <div className="mt-0.5 text-[var(--text-secondary)]">
            Standard IndexedDB (lock individual notes for encryption)
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {!isConfigured ? (
          <button
            type="button"
            onClick={() => setShowVaultModal(true)}
            className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Set Up Master Password &amp; Vault
          </button>
        ) : isUnlocked ? (
          <button
            type="button"
            onClick={() => {
              lock();
              setStatus('Vault locked. Decrypted keys cleared from memory.');
            }}
            className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Lock className="h-3.5 w-3.5" />
            Lock Vault Now
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowVaultModal(true)}
            className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            <Unlock className="h-3.5 w-3.5" />
            Unlock Vault
          </button>
        )}
      </div>

      {isConfigured && meta && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="vault-autolock" className="text-[var(--text-secondary)]">
              Auto-Lock Timeout
            </label>
            <select
              id="vault-autolock"
              value={meta.autoLockMinutes}
              onChange={(e) => {
                const updated = updateVaultSecurityPrefs({
                  autoLockMinutes: Number(e.target.value) as 1 | 5 | 10 | 15 | 30,
                });
                if (updated) setMeta(updated);
              }}
              className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1 text-[var(--text-primary)]"
            >
              <option value={1}>1 minute</option>
              <option value={5}>5 minutes</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label htmlFor="vault-lock-hidden" className="text-[var(--text-secondary)]">
              Lock Vault when app/tab is hidden
            </label>
            <input
              id="vault-lock-hidden"
              type="checkbox"
              checked={meta.lockOnHidden}
              onChange={(e) => {
                const updated = updateVaultSecurityPrefs({ lockOnHidden: e.target.checked });
                if (updated) setMeta(updated);
              }}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await changePassword(currentPwd, newPwd);
                if (biometric.enabled) {
                  await disableBiometricUnlock();
                  setBiometric((b) => ({ ...b, enabled: false }));
                }
                setCurrentPwd('');
                setNewPwd('');
                setStatus('Master password changed & vault key re-wrapped.');
              } catch (err) {
                setStatus(err instanceof Error ? err.message : 'Password change failed');
              }
            }}
            className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3"
          >
            <input
              type="password"
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              placeholder="Current password"
              className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5 text-[var(--text-primary)]"
            />
            <input
              type="password"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              placeholder="New password (min 8)"
              className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5 text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Change Password
            </button>
          </form>

          {/* macOS Touch ID / Fingerprint */}
          <div className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Fingerprint className="h-4 w-4 text-[var(--accent-primary)]" />
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">
                    Touch ID (macOS Fingerprint)
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {!biometric.supported
                      ? 'Available in the macOS Desktop app when Touch ID is enrolled.'
                      : biometric.enabled
                        ? 'Enabled — Vault master password is stored in macOS Keychain & gated by Touch ID.'
                        : 'Unlock Vault with your Mac fingerprint instead of typing the master password.'}
                  </div>
                </div>
              </div>
              {biometric.supported && biometric.enabled && (
                <button
                  type="button"
                  onClick={async () => {
                    await disableBiometricUnlock();
                    setBiometric((b) => ({ ...b, enabled: false }));
                    setStatus('Touch ID unlock disabled and removed from macOS Keychain.');
                  }}
                  className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  Disable Touch ID
                </button>
              )}
            </div>

            {biometric.supported && !biometric.enabled && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <input
                  type="password"
                  value={touchIdPwd}
                  onChange={(e) => setTouchIdPwd(e.target.value)}
                  placeholder="Verify master password to enable Touch ID"
                  className="min-w-[220px] flex-1 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await unlockVaultWithPassword(touchIdPwd);
                      await enableBiometricUnlock(touchIdPwd);
                      setTouchIdPwd('');
                      setBiometric((b) => ({ ...b, enabled: true }));
                      setStatus('Touch ID unlock enabled via macOS Keychain.');
                    } catch (err) {
                      setStatus(err instanceof Error ? err.message : 'Failed to enable Touch ID.');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                >
                  <Fingerprint className="h-3.5 w-3.5" />
                  Enable Touch ID
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <p className="flex items-start gap-1.5 text-[11px] text-[var(--text-muted)]">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Note: Web/WebView JavaScript runtimes cannot guarantee zeroing all garbage-collected memory, and client-side encryption cannot defend against a compromised OS, malicious browser extensions, or XSS.
      </p>

      {status && <p className="text-xs font-medium text-[var(--accent-primary)]">{status}</p>}

      {showVaultModal && (
        <VaultGateModal
          onClose={() => {
            setShowVaultModal(false);
            setMeta(loadVaultMetadata());
          }}
        />
      )}
    </section>
  );
}
