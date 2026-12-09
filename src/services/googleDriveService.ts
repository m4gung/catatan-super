export interface GoogleUserProfile {
  email: string;
  name: string;
  picture?: string;
}

export interface DriveBackupItem {
  id: string;
  name: string;
  size?: string;
  modifiedTime?: string;
}

export interface BackupPolicyConfig {
  schedule: 'manual' | 'daily' | 'weekly';
  retentionCount: number;
  lastBackupAt: number | null;
  lastBackupHash: string | null;
}

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';

export async function requestGoogleToken(
  clientId: string,
  scope: string
): Promise<string> {
  if (!clientId.trim()) {
    throw new Error('Google OAuth Client ID is required in Settings.');
  }
  const googleObj = (window as unknown as {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (cfg: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }).google;

  if (!googleObj?.accounts?.oauth2) {
    throw new Error(
      'Google Identity Services script is not loaded. Add https://accounts.google.com/gsi/client or connect while online.'
    );
  }

  return new Promise((resolve, reject) => {
    const client = googleObj.accounts!.oauth2!.initTokenClient({
      client_id: clientId.trim(),
      scope,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Google authorization failed.'));
        } else {
          resolve(resp.access_token);
        }
      },
    });
    client.requestAccessToken();
  });
}

export async function fetchGoogleUserProfile(accessToken: string): Promise<GoogleUserProfile> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('Failed to fetch Google account profile.');
  return (await res.json()) as GoogleUserProfile;
}

export async function listDriveBackups(accessToken: string): Promise<DriveBackupItem[]> {
  const q = encodeURIComponent("name contains 'supernotes-portable' and trashed = false");
  const res = await fetch(
    `${DRIVE_API}/files?spaces=appDataFolder&q=${q}&orderBy=modifiedTime desc&fields=files(id,name,size,modifiedTime)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`Google Drive list failed (${res.status}).`);
  const data = (await res.json()) as { files?: DriveBackupItem[] };
  return data.files ?? [];
}

export async function uploadBackupToDrive(
  accessToken: string,
  blob: Blob,
  fileName: string
): Promise<DriveBackupItem> {
  const metadata = {
    name: fileName,
    parents: ['appDataFolder'],
  };
  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', blob);

  const res = await fetch(
    `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,size,modifiedTime`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );
  if (!res.ok) throw new Error(`Google Drive upload failed (${res.status}).`);
  return (await res.json()) as DriveBackupItem;
}

export async function downloadDriveBackup(
  accessToken: string,
  fileId: string
): Promise<Blob> {
  const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Google Drive download failed (${res.status}).`);
  return res.blob();
}

export async function deleteDriveBackup(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(`${DRIVE_API}/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Google Drive delete failed (${res.status}).`);
}

export async function enforceDriveRetention(
  accessToken: string,
  retentionCount = 10
): Promise<number> {
  const files = await listDriveBackups(accessToken);
  if (files.length <= retentionCount) return 0;
  const toDelete = files.slice(retentionCount);
  for (const f of toDelete) {
    await deleteDriveBackup(accessToken, f.id);
  }
  return toDelete.length;
}
