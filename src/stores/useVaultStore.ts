import { create } from 'zustand';
import {
  changeVaultMasterPassword,
  isVaultConfigured,
  loadVaultMetadata,
  setupVault,
  unlockVaultWithPassword,
  unlockVaultWithRecoveryKey,
} from '@/services/security/vaultService';

interface VaultState {
  dek: CryptoKey | null;
  isConfigured: boolean;
  isUnlocked: boolean;
  lastActivityAt: number;
  refreshConfigured: () => void;
  setup: (masterPassword: string) => Promise<string>;
  unlock: (masterPassword: string) => Promise<void>;
  unlockWithRecovery: (recoveryKey: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  lock: () => void;
  touchActivity: () => void;
}

export const useVaultStore = create<VaultState>((set) => ({
  dek: null,
  isConfigured: isVaultConfigured(),
  isUnlocked: false,
  lastActivityAt: Date.now(),

  refreshConfigured: () => set({ isConfigured: isVaultConfigured() }),

  setup: async (masterPassword) => {
    const { dek, recoveryKey } = await setupVault(masterPassword);
    set({
      dek,
      isConfigured: true,
      isUnlocked: true,
      lastActivityAt: Date.now(),
    });
    return recoveryKey;
  },

  unlock: async (masterPassword) => {
    const dek = await unlockVaultWithPassword(masterPassword);
    set({
      dek,
      isConfigured: true,
      isUnlocked: true,
      lastActivityAt: Date.now(),
    });
  },

  unlockWithRecovery: async (recoveryKey) => {
    const dek = await unlockVaultWithRecoveryKey(recoveryKey);
    set({
      dek,
      isConfigured: true,
      isUnlocked: true,
      lastActivityAt: Date.now(),
    });
  },

  changePassword: async (currentPassword, newPassword) => {
    const dek = await changeVaultMasterPassword(currentPassword, newPassword);
    set({ dek, isUnlocked: true, lastActivityAt: Date.now() });
  },

  lock: () => {
    set({
      dek: null,
      isUnlocked: false,
    });
  },

  touchActivity: () => {
    set({ lastActivityAt: Date.now() });
  },
}));

export function getVaultAutoLockMs(): number {
  const meta = loadVaultMetadata();
  return (meta?.autoLockMinutes ?? 5) * 60_000;
}
