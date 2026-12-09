# ADDITIONAL MASTER PROMPT — SUPERNOTES CLOUD BACKUP & GOOGLE INTEGRATION

## 1. OBJECTIVE

Extend SuperNotes with Google Account integration and cloud backup functionality.

The system must remain local-first and offline-first.

Users must be able to use SuperNotes without registering or connecting a cloud account.

Cloud integration is optional.

## 2. GOOGLE AUTHENTICATION

Implement Google OAuth 2.0 / Google Identity Services.

Requirements:
- Sign in with Google.
- Sign out.
- Display Google account information.
- Connect and disconnect Google Drive independently.
- Request minimum necessary OAuth scopes.
- Handle expired and revoked tokens.
- Securely manage OAuth token lifecycle.
- Never store Google client secrets in frontend code.
- Use PKCE where applicable to the selected OAuth flow.

Google authentication and Google Drive authorization must be separate operations.

Do not request full Google Drive access when a narrower scope is sufficient.

## 3. GOOGLE DRIVE BACKUP

Integrate Google Drive API.

Provide:
- Connect Google Drive.
- Create SuperNotes backup folder.
- Upload backup ZIP.
- Download backup ZIP.
- List backup history.
- Delete old backups.
- Restore backup.
- Manual backup.
- Automatic backup.
- Backup progress indicator.
- Retry failed backup.
- Display backup status and timestamp.

Use the Google Drive appDataFolder scope when hidden application-specific storage is appropriate.

Alternatively, allow the user to select a visible SuperNotes folder in My Drive using the narrowest suitable permission.

Never assume that Google login automatically grants Drive permissions.

## 4. BACKUP FORMAT

Create a portable ZIP backup containing:

- manifest.json
- notes.json
- folders.json
- tags.json
- projects.json
- snippets.json
- diagrams.json
- attachments/
- markdown/
- exports/

The backup must preserve:
- UUIDs.
- Relationships.
- Metadata.
- Created timestamps.
- Updated timestamps.
- Note versions.
- Internal links.
- Attachment references.

Implement backup schema versioning and migration support.

Validate the backup before restoring.

Reject invalid or corrupted backup files.

## 5. AUTOMATIC BACKUP

Allow configurable backup policies:

- Manual.
- Daily.
- Weekly.
- Before restore.
- Before major data migration.

Avoid uploading duplicate backups unnecessarily.

Use content hashing to detect unchanged backup content.

Provide configurable backup retention.

Default retention: 10 recent backups.

Show:
- Last successful backup.
- Next scheduled backup.
- Backup size.
- Backup destination.
- Backup status.
- Error messages.

Do not promise background execution when the browser or PWA is closed.

## 6. FIREBASE INTEGRATION — OPTIONAL

Prepare an optional Firebase integration layer.

Components:
- Firebase Authentication.
- Google Sign-In provider.
- Cloud Firestore.
- Firebase Security Rules.

Firestore can store:
- User profile.
- Note metadata.
- Notes.
- Folders.
- Tags.
- Projects.
- Sync metadata.

Implement per-user data isolation.

Example structure:

users/{userId}/notes/{noteId}
users/{userId}/folders/{folderId}
users/{userId}/projects/{projectId}
users/{userId}/snippets/{snippetId}
users/{userId}/sync/{syncId}

Implement:
- Incremental synchronization.
- Last synchronized timestamp.
- Conflict detection.
- Conflict resolution.
- Offline queue.
- Retry mechanism.
- Sync status.
- Manual synchronization.

Never overwrite newer data blindly.

Use a version-based conflict strategy.

Keep IndexedDB as the local primary database.

Do not require Firebase for the basic application to work.

## 7. DATA SECURITY

- Apply least-privilege OAuth permissions.
- Validate all imported files.
- Sanitize data.
- Protect user data with Firebase Security Rules.
- Do not expose private API credentials.
- Provide optional encrypted cloud backups.
- Use AES-256-GCM for client-side backup encryption.
- Never upload encryption keys together with encrypted backup files.
- Provide recovery key guidance.
- Warn users that losing their encryption key can make encrypted backups unrecoverable.

## 8. USER INTERFACE

Add Settings > Cloud Backup & Sync.

Sections:

Google Account:
- Connect Google Account.
- Disconnect Google Account.
- Account information.

Google Drive:
- Connect Drive.
- Backup Now.
- Automatic Backup.
- Restore Backup.
- Backup History.
- Storage information.

Cloud Sync:
- Enable or disable sync.
- Last synchronized.
- Sync status.
- Resolve conflicts.
- Manual sync.

Local Storage:
- IndexedDB usage.
- Export all data.
- Import backup.
- Clear local data with confirmation.

## 9. IMPLEMENTATION PRIORITY

Phase 1:
- Local backup ZIP.
- Local restore.
- Backup validation.

Phase 2:
- Google OAuth.
- Google Drive authorization.
- Drive backup and restore.

Phase 3:
- Automatic backup.
- Backup history.
- Retention policy.

Phase 4:
- Optional Firebase Authentication.
- Firestore synchronization.
- Conflict management.

Phase 5:
- Security audit.
- Encryption.
- Recovery testing.

## 10. ACCEPTANCE CRITERIA

- SuperNotes works without Google login.
- Notes persist locally.
- Google login works.
- Google Drive connection is independent of login.
- Backup ZIP uploads successfully.
- Backup ZIP can be downloaded.
- Backup can be restored.
- Restored notes preserve their relationships.
- Failed uploads do not corrupt local data.
- Duplicate backups are handled.
- Encryption works correctly when enabled.
- Firebase synchronization never silently overwrites newer data.
- User data is isolated between accounts.

Implement this as a modular extension to the existing SuperNotes architecture. Preserve all existing features.