export interface BiometricStatus {
  supported: boolean;
  enabled: boolean;
  mode: 'macos-touch-id' | 'unsupported';
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function getBiometricStatus(): Promise<BiometricStatus> {
  if (!isTauriRuntime()) {
    return { supported: false, enabled: false, mode: 'unsupported' };
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const res = await invoke<{ available: boolean; enabled: boolean }>('touch_id_status');
    return {
      supported: res.available,
      enabled: res.enabled,
      mode: res.available ? 'macos-touch-id' : 'unsupported',
    };
  } catch {
    return { supported: false, enabled: false, mode: 'unsupported' };
  }
}

export async function enableBiometricUnlock(masterPassword: string): Promise<void> {
  if (!isTauriRuntime()) {
    throw new Error('Touch ID Keychain unlock is only available in the macOS Desktop app.');
  }
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('touch_id_enable', { secret: masterPassword });
}

export async function unlockWithBiometric(
  reason = 'Unlock your SuperNotes Vault'
): Promise<string> {
  if (!isTauriRuntime()) {
    throw new Error('Touch ID Keychain unlock is only available in the macOS Desktop app.');
  }
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<string>('touch_id_unlock', { reason });
}

export async function disableBiometricUnlock(): Promise<void> {
  if (!isTauriRuntime()) return;
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('touch_id_disable');
}
