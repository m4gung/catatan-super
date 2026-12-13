import { useEffect, useState } from 'react';
import { Check, Copy, Fingerprint, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import {
  getBiometricStatus,
  unlockWithBiometric,
  type BiometricStatus,
} from '@/services/security/biometricService';
import { useVaultStore } from '@/stores/useVaultStore';

interface VaultGateModalProps {
  onClose: () => void;
  onUnlocked?: () => void;
}

export function VaultGateModal({ onClose, onUnlocked }: VaultGateModalProps) {
  const { isConfigured, setup, unlock, unlockWithRecovery } = useVaultStore();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [generatedRecoveryKey, setGeneratedRecoveryKey] = useState<string | null>(null);
  const [copiedRecovery, setCopiedRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [biometric, setBiometric] = useState<BiometricStatus>({
    supported: false,
    enabled: false,
    mode: 'unsupported',
  });

  useEffect(() => {
    if (!isConfigured) return;
    void getBiometricStatus().then(setBiometric);
  }, [isConfigured]);

  const handleTouchIdUnlock = async () => {
    setError(null);
    setBusy(true);
    try {
      const masterPwd = await unlockWithBiometric('Unlock your SuperNotes Vault');
      await unlock(masterPwd);
      onUnlocked?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Touch ID unlock failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (!isConfigured) {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const recKey = await setup(password);
        setGeneratedRecoveryKey(recKey);
      } else if (useRecovery) {
        await unlockWithRecovery(recoveryInput);
        onUnlocked?.();
        onClose();
      } else {
        await unlock(password);
        onUnlocked?.();
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label={isConfigured ? 'Unlock Vault' : 'Set Up Vault Master Password'}
        className="w-full max-w-md rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {generatedRecoveryKey
                ? 'Save Your Recovery Key'
                : isConfigured
                  ? 'Unlock Encrypted Vault'
                  : 'Create Vault Master Password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vault dialog"
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {generatedRecoveryKey ? (
          <div className="mt-4 space-y-4 text-xs">
            <p className="text-[var(--text-secondary)]">
              Your vault is now configured with AES-256-GCM encryption. Save this recovery key in a safe place. If you lose both your master password and this recovery key, locked notes and credentials cannot be recovered.
            </p>
            <div className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3 font-mono text-xs font-semibold break-all text-[var(--text-primary)]">
              {generatedRecoveryKey}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(generatedRecoveryKey);
                  setCopiedRecovery(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] px-3 py-2 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                {copiedRecovery ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedRecovery ? 'Copied' : 'Copy Recovery Key'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUnlocked?.();
                  onClose();
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-4 py-2 font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
              >
                <ShieldCheck className="h-4 w-4" />
                I Saved It, Continue
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3 text-xs">
            <p className="text-[var(--text-secondary)]">
              {isConfigured
                ? 'Enter your master password to decrypt locked notes and credential records in memory.'
                : 'Your master password derives a local AES-256-GCM key via PBKDF2-SHA256 (600,000 iterations) and is never stored.'}
            </p>

            {isConfigured && biometric.supported && biometric.enabled && !useRecovery && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleTouchIdUnlock()}
                className="flex w-full items-center justify-center gap-2 rounded-[var(--ui-radius-md)] border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-3 py-2.5 font-semibold text-[var(--text-primary)] hover:opacity-90 disabled:opacity-60"
              >
                <Fingerprint className="h-4 w-4 text-[var(--accent-primary)]" />
                Unlock with Touch ID
              </button>
            )}

            {isConfigured && useRecovery ? (
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Recovery Key
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                  placeholder="XXXX-XXXX-XXXX-..."
                  className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 font-mono text-[var(--text-primary)]"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                    Master Password
                  </label>
                  <input
                    type="password"
                    autoFocus
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]"
                  />
                </div>
                {!isConfigured && (
                  <div>
                    <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                      Confirm Master Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter master password"
                      className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]"
                    />
                  </div>
                )}
              </>
            )}

            {error && (
              <p className="rounded-[var(--ui-radius-md)] border border-red-300 bg-red-50 px-3 py-2 text-red-700 dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between pt-1">
              {isConfigured ? (
                <button
                  type="button"
                  onClick={() => {
                    setUseRecovery((u) => !u);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {useRecovery ? 'Use Master Password' : 'Use Recovery Key'}
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={busy}
                className="rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-4 py-2 font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {busy ? 'Deriving Key...' : isConfigured ? 'Unlock Vault' : 'Create Vault'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
