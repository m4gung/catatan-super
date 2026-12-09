import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  Attachment,
  CodeSnippet,
  Diagram,
  Folder,
  Note,
  NoteLink,
  NoteVersion,
  Project,
  Tag,
  Template,
} from '@/types/entities';

export class SuperNotesDatabase extends Dexie {
  notes!: Table<Note, string>;
  folders!: Table<Folder, string>;
  tags!: Table<Tag, string>;
  attachments!: Table<Attachment, string>;
  projects!: Table<Project, string>;
  codeSnippets!: Table<CodeSnippet, string>;
  diagrams!: Table<Diagram, string>;
  noteVersions!: Table<NoteVersion, string>;
  templates!: Table<Template, string>;
  noteLinks!: Table<NoteLink, string>;
  appSettings!: Table<AppSettings, string>;

  constructor(name = 'SuperNotesDB') {
    super(name);
    this.version(1).stores({
      notes: 'id, folderId, projectId, *tags, isPinned, isFavorite, isArchived, deletedAt, createdAt, updatedAt',
      folders: 'id, parentId, projectId, sortOrder, name',
      tags: 'id, &name',
      attachments: 'id, noteId, createdAt',
      projects: 'id, isArchived, updatedAt',
      codeSnippets: 'id, language, projectId, *tags, isFavorite, updatedAt',
      diagrams: 'id, type, sourceHash, noteId, updatedAt',
      noteVersions: 'id, noteId, version, createdAt',
      templates: 'id, category, isBuiltIn',
      noteLinks: 'id, sourceNoteId, targetNoteId, targetTitle',
      appSettings: 'id',
    });

    this.version(2).stores({
      attachments: 'id, noteId, projectId, mimeType, checksum, createdAt',
    });
  }
}

export const db = new SuperNotesDatabase();
