# ROLE

Act as a Senior Application Security Architect, Cryptography Engineer, and Full-Stack TypeScript Engineer.

Your task is to upgrade the existing SuperNotes application into a privacy-focused, offline-first notes application with encrypted local storage, individually locked notes, a secure vault, strict AI privacy isolation, and encrypted backups.

This is an existing application. Do not rebuild it from scratch.

# 1. PROJECT CONTEXT

The current application has:

- React / TypeScript PWA.
- IndexedDB for local note storage.
- localStorage for some application settings.
- Google Drive backup through `googleDriveService.ts`.
- Firebase backup/synchronization through `firebaseSyncService.ts`.
- AI Hub through `aiService.ts`.
- Optional Local RAG.
- Ollama and LM Studio integration.
- Cloud AI providers.
- Optional PlantUML external rendering.
- Portable ZIP backup with optional AES-256-GCM encryption.

The existing security audit indicates:

1. IndexedDB and localStorage currently contain plaintext application data.
2. Firebase backup currently sends JSON without application-level AES encryption.
3. Google Drive backup already supports passphrase-based AES-256-GCM encryption.
4. Cloud AI receives content explicitly submitted by the user and potentially relevant RAG context.
5. Local AI can access content passed through application AI services.

Treat these findings as initial audit evidence. Verify the actual current source code before implementation.

# 2. PRIMARY SECURITY OBJECTIVES

Implement:

1. Master Password and encrypted Vault.
2. Individual Lock/Unlock Notes.
3. Encrypted storage for sensitive notes.
4. Optional whole-application encrypted storage.
5. Strict AI isolation for locked notes.
6. Encrypted backup and restore.
7. Client-side encryption before any cloud upload.
8. Secure credential storage for sensitive records.
9. Automatic locking and session management.
10. Secure migration from existing plaintext data.

Security must be real cryptographic protection, not merely hiding UI elements.

# 3. SECURITY ARCHITECTURE

Create a dedicated security architecture with modules such as:

- `SecurityService`
- `CryptoService`
- `KeyDerivationService`
- `VaultService`
- `NoteEncryptionService`
- `SecureStorageService`
- `SecureBackupService`
- `SecureMigrationService`
- `SecureSessionService`
- `SecureCredentialService`
- `AIAccessPolicyService`
- `SecurityAuditService`

Use existing architecture and naming conventions where possible.

Keep cryptographic operations separate from UI components.

Do not implement custom cryptographic algorithms.

# 4. CRYPTOGRAPHY REQUIREMENTS

Use authenticated encryption:

- AES-256-GCM.
- Unique cryptographically random 96-bit nonce for every encryption operation.
- Never reuse a nonce with the same encryption key.
- Store nonce, salt, algorithm, version, and required KDF parameters alongside ciphertext.
- Authenticate metadata using additional authenticated data (AAD) where appropriate.
- Reject invalid authentication tags.
- Reject malformed or unsupported encryption envelopes.
- Never return partially decrypted data.

Key derivation:

Preferred:
- Argon2id through a maintained and audited WASM implementation.

Fallback:
- PBKDF2-HMAC-SHA-256 through Web Crypto API.
- Use an appropriately high, benchmarked iteration count.
- Store KDF parameters in the versioned encryption envelope.

Do not silently downgrade cryptographic security.

Use `crypto.getRandomValues()` for secure randomness.

Do not use Math.random() for security-related randomness.

Use a versioned encryption envelope so algorithms and parameters can be upgraded in future releases.

# 5. MASTER PASSWORD AND VAULT

Implement:

## Initial setup

- Create master password.
- Confirm master password.
- Generate a unique random vault salt.
- Generate a random vault data encryption key (DEK).
- Derive a key encryption key (KEK) from the master password.
- Encrypt/wrap the DEK using the KEK.
- Store only the wrapped DEK and required KDF metadata.
- Never store the master password.

## Unlock

- Request master password.
- Derive KEK.
- Attempt to unwrap the DEK.
- Validate authentication before opening the vault.
- Display a generic authentication failure message.
- Do not reveal sensitive cryptographic details to unauthorized users.

## Lock

- Invalidate the active vault session.
- Remove references to unlocked note content from application state.
- Clear sensitive editor buffers and AI context.
- Clear temporary decrypted data where feasible.
- Revoke access to decrypted attachment URLs.
- Close or reset sensitive editor instances.
- Ensure locked content cannot be accessed through ordinary application navigation.

Important:
JavaScript cannot guarantee perfect memory zeroization because garbage collection and runtime copies are outside application control. Document this limitation honestly.

# 6. INDIVIDUAL LOCKED NOTES

Implement a Lock/Unlock action on every note.

Features:

- Lock Note.
- Unlock Note.
- Lock all sensitive notes.
- Change master password.
- Vault settings.
- Locked-note indicator.
- Secure preview behavior.
- Hide sensitive title and content in locked state where configured.

When a note is locked:

- Encrypt its content.
- Remove plaintext content from ordinary IndexedDB records.
- Do not expose its content to the editor.
- Do not expose it to search snippets or previews.
- Exclude it from ordinary AI context.
- Exclude it from automatic RAG retrieval.
- Exclude it from related-note suggestions.
- Exclude it from content-based indexing.
- Exclude it from background summarization.

Do not confuse a UI lock with actual encryption.

If note titles, tags, attachments, and metadata are sensitive, encrypt those too.

Support optional encrypted attachments.

# 7. OPTIONAL WHOLE-APPLICATION ENCRYPTION

Provide an additional security mode:

- Standard mode: ordinary notes retain current local storage behavior, while locked notes are encrypted.
- Vault mode: all note content and sensitive metadata are encrypted at rest.
- Full privacy mode: additionally encrypt sensitive application data and attachments where feasible.

Clearly explain the difference between these modes in Settings.

Do not imply that individual note locking protects all other application data.

# 8. STRICT AI PRIVACY ISOLATION

This is a critical requirement.

Locked notes must be inaccessible to all AI features, including:

- OpenAI.
- Anthropic.
- Gemini.
- DeepSeek.
- OpenRouter.
- Groq.
- Other cloud providers.
- Ollama.
- LM Studio.
- LocalAI.
- Browser-based AI.
- Local RAG.
- Embedding generation.
- Automatic context selection.
- AI history and prompt generation.

Implement enforcement at the service and data-access layers.

Do not rely only on hiding locked notes from the UI.

Requirements:

1. AI context resolver must query only authorized, unlocked content.
2. AI search must exclude locked note content.
3. Embedding pipeline must exclude locked notes.
4. Existing embeddings for newly locked notes must be removed or cryptographically isolated.
5. AI requests must validate access permissions immediately before context construction.
6. Locked note content must never be silently included through backlinks or related-note retrieval.
7. AI must not decrypt locked notes without an explicit authorized user action.
8. AI must not have access to master passwords, encryption keys, or vault credentials.
9. Cloud AI must never receive locked note content.
10. Local AI must follow exactly the same restrictions.

Add tests proving that locked notes cannot leak through any AI pathway.

# 9. SECURE CREDENTIAL NOTES

Allow users to create special secure records:

- Website credentials.
- Username and password.
- API keys.
- Access tokens.
- Database connection credentials.
- SSH credentials.
- Private notes.
- Recovery information.

Requirements:

- Dedicated secure credential editor.
- Password field masking.
- Reveal/hide password.
- Copy password with optional clipboard timeout.
- Optional password generator.
- Secure record encryption.
- No credentials in logs.
- No credentials in analytics or error reports.
- No credentials in AI context by default.
- No credential content in ordinary search snippets.
- Explicit user confirmation before any credential is passed to an external integration.

This feature is not automatically a replacement for a dedicated password manager.

Do not claim protection against compromised operating systems, malicious browser extensions, XSS, or malicious application code.

# 10. ENCRYPTED BACKUP SYSTEM

All backup formats must support client-side encryption.

The encryption must happen BEFORE upload.

Supported destinations:

- Local portable ZIP.
- Google Drive.
- Firebase.
- Other future cloud storage providers.

Define a versioned encrypted backup format.

Example logical structure:

- manifest metadata.
- encryption parameters.
- encrypted payload.
- integrity/authentication data.

Do not upload plaintext notes, attachments, credentials, or vault keys.

Use AES-256-GCM authenticated encryption.

Use a unique backup encryption salt and nonce.

Allow backup passphrase independent of the master password.

Provide:
- Encrypted backup export.
- Encrypted backup import.
- Backup password verification.
- Backup integrity validation.
- Restore preview.
- Duplicate detection.
- Version compatibility checks.
- Pre-restore backup.
- Recovery workflow.

Never overwrite existing data before validating the backup.

# 11. FIREBASE SECURITY UPGRADE

Inspect `src/services/firebaseSyncService.ts`.

Current audit indicates Firestore payloads are sent as plaintext JSON.

Upgrade to:

1. Serialize the required data.
2. Encrypt client-side.
3. Upload only ciphertext and non-sensitive synchronization metadata.
4. Decrypt only on an authorized client.
5. Ensure Firebase cannot read note content or credential values.
6. Ensure synchronization never uploads unlocked plaintext accidentally.
7. Ensure conflict resolution works on encrypted records.

Never treat Firebase Security Rules as a substitute for application-level encryption.

If the current sync design cannot support secure encryption, disable plaintext sync by default and explain the limitation.

# 12. GOOGLE DRIVE BACKUP

Inspect `src/services/googleDriveService.ts`.

Preserve existing working functionality while upgrading the backup format.

Requirements:

- Keep client-side encryption.
- Use versioned encryption metadata.
- Verify ciphertext integrity before restoration.
- Prevent accidental plaintext backup.
- Clearly indicate whether encryption is enabled.
- Require explicit confirmation before exporting an unencrypted backup.

Do not upload the master password or plaintext encryption keys.

# 13. AUTO LOCK AND SESSION SECURITY

Add configurable settings:

- Auto-lock after 1, 5, 10, 15, or 30 minutes.
- Lock immediately when application is manually locked.
- Lock when browser tab becomes hidden, if enabled.
- Lock when the application is closed or reloaded.
- Optional lock on system inactivity where reliably supported.

Do not depend on background timers alone.

Use visibility events and session validation.

Avoid unexpected data loss:
- Save encrypted content before locking.
- Display a warning when unsaved changes cannot be persisted.
- Do not leave plaintext drafts in localStorage.

# 14. RECOVERY AND PASSWORD CHANGE

Implement:

- Master password change.
- Recovery key generation.
- Recovery key export.
- Recovery key verification.
- Vault key rewrapping.
- Backup recovery.

Important:

Master password reset must not falsely imply that previously encrypted data can be recovered.

Explain that if both the master password and recovery mechanism are lost, encrypted data may be permanently inaccessible.

Do not provide a hidden master key or developer backdoor.

# 15. PLAINTEXT DATA MIGRATION

This is mandatory.

Inspect the current IndexedDB schema, localStorage, Firebase records, and backup formats.

Build a safe migration from existing plaintext records.

Requirements:

1. Detect existing data.
2. Show migration preview.
3. Create a verified backup before migration.
4. Encrypt records incrementally.
5. Verify each encrypted record before marking migration complete.
6. Preserve note IDs, folder relationships, tags, timestamps, attachments, and internal links.
7. Support interruption and resumption.
8. Prevent duplicate migration.
9. Provide rollback using the verified backup.
10. Do not delete old plaintext data until the user confirms migration integrity.

Warn the user that browser storage backups, caches, exports, and previously uploaded cloud copies may still contain old plaintext.

# 16. SECURITY SETTINGS UI

Create a dedicated Security & Privacy Settings section:

- Master Password.
- Vault Status.
- Locked Notes.
- Encryption Mode.
- Auto-Lock.
- Recovery Key.
- Encrypted Backup.
- Firebase Encryption Status.
- Google Drive Encryption Status.
- AI Privacy Policy.
- Security Audit.

Use clear statuses:
- Encrypted.
- Not Encrypted.
- Locked.
- Unlocked.
- Backup Protected.
- Migration Required.

Never display a misleading green security status.

# 17. SECURITY TESTING

Create automated tests for:

Cryptography:
- Correct encryption/decryption.
- Wrong password rejection.
- Ciphertext modification detection.
- Nonce uniqueness.
- Salt generation.
- Unsupported algorithm rejection.

Vault:
- Unlock and lock.
- Invalid master password.
- Session expiration.
- Recovery process.
- Password change.

AI isolation:
- Locked note excluded from AI context.
- Locked note excluded from RAG.
- Locked note excluded from embeddings.
- Locked note excluded from automatic suggestions.
- No leakage to local or cloud providers.

Backup:
- Encrypted export.
- Incorrect passphrase rejection.
- Corrupted backup rejection.
- Restore integrity.
- Firebase ciphertext verification.
- Google Drive ciphertext verification.

Migration:
- Interrupted migration.
- Resume migration.
- Duplicate prevention.
- Rollback.
- Data integrity.

# 18. IMPLEMENTATION PHASES

Phase 1: Security audit and threat model.

Phase 2: Cryptographic foundation and vault key management.

Phase 3: Individual locked notes.

Phase 4: AI privacy isolation.

Phase 5: Encrypted backup and restore.

Phase 6: Firebase client-side encryption.

Phase 7: Secure credential records.

Phase 8: Existing data migration.

Phase 9: Security testing and hardening.

Do not implement all phases blindly in one change. Complete and test each phase before proceeding.

# 19. ACCEPTANCE CRITERIA

The implementation is complete only when:

1. Locked notes are actually encrypted at rest.
2. Ordinary database inspection cannot reveal locked note content.
3. Wrong passwords cannot decrypt locked notes.
4. AI cannot access locked notes through any integration or RAG pathway.
5. Firebase receives ciphertext rather than plaintext note content.
6. Google Drive encrypted backup remains functional.
7. Local backup can be encrypted and restored.
8. Recovery and password change workflows are tested.
9. Existing plaintext data can be migrated safely.
10. No hidden plaintext copy is intentionally retained after successful migration.
11. The application remains usable offline.
12. Security limitations are documented honestly.

# 20. STRICT IMPLEMENTATION RULES

- Inspect actual source code before modifying it.
- Treat security as a system-wide concern.
- Do not trust UI-only protections.
- Never log passwords, keys, tokens, or decrypted note content.
- Never send encrypted data to AI for automatic decryption.
- Never implement a backdoor.
- Never invent existing classes, database fields, or API endpoints.
- Do not break existing note editing, Markdown, Rich Text, diagrams, attachments, or backup features.
- Use maintained cryptographic libraries and standard algorithms.
- Add tests and documentation.
- Report any security requirement that cannot be fully guaranteed by a browser-based application.

Start by producing:
1. Current security architecture assessment.
2. Threat model.
3. Data classification.
4. Existing plaintext storage inventory.
5. Network upload inventory.
6. Proposed migration plan.
7. Implementation plan with affected files.

Wait for the implementation plan to be reviewed before performing destructive data migrations.