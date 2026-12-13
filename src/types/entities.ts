import type { EncryptedEnvelope } from '@/services/security/cryptoService';

export type NoteFormat =
  | 'markdown'
  | 'plain'
  | 'rich'
  | 'checklist'
  | 'code'
  | 'technical-doc';

export type ThemeMode = 'light' | 'dark' | 'system';

export type UiTemplate = 'paper' | 'slate' | 'sage' | 'midnight' | 'sepia';

export type AccentColorPreset =
  | 'amber'
  | 'indigo'
  | 'emerald'
  | 'rose'
  | 'sky'
  | 'violet'
  | 'custom';

export type UiRadius = 'sharp' | 'balanced' | 'soft';

export type UiDensity = 'compact' | 'comfortable';

export type EditorMode = 'rich' | 'preview' | 'split' | 'editor';

export interface CredentialRecord {
  serviceUrl?: string;
  username?: string;
  password?: string;
  apiKey?: string;
  sshKey?: string;
  notes?: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  format: NoteFormat;
  folderId: string | null;
  projectId: string | null;
  tags: string[];
  isPinned: boolean;
  isFavorite: boolean;
  isArchived: boolean;
  isLocked?: boolean;
  isCredential?: boolean;
  encryptedEnvelope?: EncryptedEnvelope;
  deletedAt: number | null;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  projectId: string | null;
  color?: string;
  icon?: string;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface Tag {
  id: string;
  name: string;
  color?: string;
  createdAt: number;
}

export interface Attachment {
  id: string;
  noteId: string | null;
  projectId: string | null;
  fileName: string;
  mimeType: string;
  fileSize: number;
  blob: Blob;
  thumbnailBlob?: Blob;
  width?: number;
  height?: number;
  checksum: string;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  isArchived: boolean;
  color?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CodeSnippet {
  id: string;
  title: string;
  description: string;
  language: string;
  code: string;
  tags: string[];
  projectId: string | null;
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export type DiagramType = 'plantuml' | 'mermaid';

export interface Diagram {
  id: string;
  title: string;
  type: DiagramType;
  source: string;
  sourceHash: string;
  cachedSvg: string | null;
  noteId: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface NoteVersion {
  id: string;
  noteId: string;
  version: number;
  title: string;
  content: string;
  createdAt: number;
}

export type TemplateCategory = 'personal' | 'developer' | 'plantuml';

export interface Template {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  content: string;
  format: NoteFormat;
  isBuiltIn: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface NoteLink {
  id: string;
  sourceNoteId: string;
  targetNoteId: string | null;
  targetTitle: string;
  createdAt: number;
}

export interface AppSettings {
  id: 'default';
  theme: ThemeMode;
  uiTemplate: UiTemplate;
  accentColor: AccentColorPreset;
  customAccentHex: string;
  uiRadius: UiRadius;
  uiDensity: UiDensity;
  fontSize: number;
  editorFontFamily: string;
  editorWidth: 'narrow' | 'medium' | 'wide' | 'full';
  defaultEditorMode: EditorMode;
  autosaveDelayMs: number;
  autoSortChecklist: boolean;
  defaultExportFormat: 'md' | 'pdf' | 'docx';
  plantumlServerUrl: string;
  plantumlExternalConsent: boolean;
  liveMarkdownShortcuts?: boolean;
  autoPairBrackets?: boolean;
  enableSlashCommands?: boolean;
  updatedAt: number;
}
