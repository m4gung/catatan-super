import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  ArrowLeft,
  Check,
  ChevronDown,
  Columns2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  KeyRound,
  ListTree,
  Lock,
  Maximize2,
  Minimize2,
  Pin,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Type,
  Unlock,
  Upload,
} from 'lucide-react';
import { CodeMirrorEditor, type CodeMirrorEditorHandle } from '@/components/editor/CodeMirrorEditor';
import { MarkdownToolbar } from '@/components/editor/MarkdownToolbar';
import { RichTextEditor, type RichTextEditorHandle } from '@/components/editor/RichTextEditor';
import { MarkdownPreview } from '@/components/markdown/MarkdownPreview';
import { db } from '@/database/db';
import { attachmentRepository, noteRepository, versionRepository } from '@/database/repositories';
import { AiAssistantPanel } from '@/features/ai/AiAssistantPanel';
import { ImageInsertModal } from '@/features/attachments/ImageInsertModal';
import { NoteMetadataBar } from '@/features/notes/NoteMetadataBar';
import { VersionHistoryModal } from '@/features/notes/VersionHistoryModal';
import { ExportPreviewModal } from '@/features/documents/ExportPreviewModal';
import { BacklinksPanel } from '@/features/knowledge-graph/BacklinksPanel';
import { CredentialRecordEditor } from '@/features/security/CredentialRecordEditor';
import { VaultGateModal } from '@/features/security/VaultGateModal';
import { isNoteAllowedForAi } from '@/services/aiService';
import { isImageFile } from '@/services/imageService';
import { formatJsonInMarkdown, tryFormatJson } from '@/services/jsonFormatService';
import { syncNoteLinks } from '@/services/knowledgeService';
import { titleFromFilename } from '@/services/markdownService';
import {
  decryptNoteFromStorage,
  encryptNoteForStorage,
} from '@/services/security/noteEncryptionService';
import { useAppStore } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useVaultStore } from '@/stores/useVaultStore';
import { cn } from '@/utils/cn';
import type { CredentialRecord, EditorMode } from '@/types/entities';

export function NoteEditorPanel() {
  const { selectedNoteId, setSelectedNoteId, setMobilePane } = useAppStore();
  const settings = useSettingsStore((s) => s.settings);
  const { dek } = useVaultStore();

  const note = useLiveQuery(
    () => (selectedNoteId ? db.notes.get(selectedNoteId) : undefined),
    [selectedNoteId]
  );

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [credentialData, setCredentialData] = useState<CredentialRecord>({});
  const [decryptError, setDecryptError] = useState<string | null>(null);
  const [showVaultGate, setShowVaultGate] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [showHistory, setShowHistory] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [isOutlineOpen, setIsOutlineOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [showToolbar, setShowToolbar] = useState<boolean>(() => {
    if (typeof localStorage === 'undefined') return true;
    return localStorage.getItem('supernotes.showToolbar') !== 'false';
  });
  const [editorMode, setEditorMode] = useState<EditorMode>(settings.defaultEditorMode);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const saveTimerRef = useRef<number | null>(null);
  const loadedNoteIdRef = useRef<string | null>(null);
  const loadedLockKeyRef = useRef<string | null>(null);
  const editorRef = useRef<CodeMirrorEditorHandle | null>(null);
  const richEditorRef = useRef<RichTextEditorHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const headings = useMemo(() => {
    const result: { level: number; text: string; line: number }[] = [];
    content.split(/\r?\n/).forEach((line, idx) => {
      const m = line.match(/^(#{1,3})\s+(.+)$/);
      if (m) {
        result.push({ level: m[1].length, text: m[2].trim(), line: idx + 1 });
      }
    });
    return result;
  }, [content]);

  const aiAllowed = note ? isNoteAllowedForAi(note) : true;
  const isLockedAndSealed = Boolean(note?.isLocked && !dek);

  useEffect(() => {
    let cancelled = false;
    if (!note) {
      loadedNoteIdRef.current = null;
      loadedLockKeyRef.current = null;
      setTitle('');
      setContent('');
      setCredentialData({});
      setDecryptError(null);
      return;
    }

    const lockKey = `${note.id}:${note.isLocked ? (dek ? 'unlocked' : 'locked') : 'plain'}`;
    if (loadedLockKeyRef.current === lockKey) {
      return;
    }
    loadedNoteIdRef.current = note.id;
    loadedLockKeyRef.current = lockKey;

    if (note.isLocked) {
      setIsAiOpen(false);
      if (!dek) {
        setTitle('');
        setContent('');
        setCredentialData({});
        setDecryptError(null);
        return;
      }

      if (note.encryptedEnvelope) {
        decryptNoteFromStorage(note, dek)
          .then((payload) => {
            if (cancelled) return;
            setTitle(payload.title);
            setContent(payload.content);
            setCredentialData(payload.credential ?? {});
            setDecryptError(null);
            setSaveStatus('saved');
            if (
              (note.title === 'Locked Note' || note.title === 'Locked Credential') &&
              payload.title &&
              payload.title !== note.title
            ) {
              void noteRepository.update(note.id, { title: payload.title });
            }
          })
          .catch((err) => {
            if (cancelled) return;
            setDecryptError(
              err instanceof Error ? err.message : 'Failed to decrypt note.'
            );
          });
      } else {
        setTitle(note.title);
        setContent(note.content);
        setCredentialData({});
        setDecryptError(null);
        setSaveStatus('saved');
      }
      return () => {
        cancelled = true;
      };
    }

    setTitle(note.title);
    setContent(note.content);
    setCredentialData({});
    setDecryptError(null);
    setSaveStatus('saved');
    return () => {
      cancelled = true;
    };
  }, [note, dek]);

  const scheduleAutosave = (
    noteId: string,
    nextTitle: string,
    nextContent: string,
    nextCredential?: CredentialRecord
  ) => {
    setSaveStatus('saving');
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(async () => {
      const latest = await db.notes.get(noteId);
      if (!latest) return;

      if (latest.isLocked) {
        if (!dek) return;
        const encryptedPatch = await encryptNoteForStorage(latest, dek, {
          title: nextTitle,
          content: nextContent,
          tags: latest.tags,
          credential: nextCredential ?? credentialData,
        });
        await noteRepository.update(noteId, encryptedPatch);
        setSaveStatus('saved');
        return;
      }

      if (latest.title === nextTitle && latest.content === nextContent) {
        setSaveStatus('saved');
        return;
      }

      await noteRepository.update(noteId, {
        title: nextTitle,
        content: nextContent,
      });
      await syncNoteLinks(noteId, nextContent);
      setSaveStatus('saved');
    }, settings.autosaveDelayMs);
  };

  const handleToggleNoteLock = async () => {
    if (!note) return;
    if (!dek) {
      setShowVaultGate(true);
      return;
    }
    if (!note.isLocked) {
      const encryptedPatch = await encryptNoteForStorage(note, dek, {
        title,
        content,
        tags: note.tags,
        credential: note.isCredential ? credentialData : undefined,
      });
      loadedLockKeyRef.current = `${note.id}:unlocked`;
      await noteRepository.update(note.id, {
        ...encryptedPatch,
        isLocked: true,
      });
      setIsAiOpen(false);
    } else if (!note.isCredential) {
      loadedLockKeyRef.current = `${note.id}:plain`;
      await noteRepository.update(note.id, {
        title,
        content,
        isLocked: false,
        encryptedEnvelope: undefined,
      });
    }
  };

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  // Editor keyboard shortcuts:
  // Cmd/Ctrl+E: Cycle Edit -> Split -> Preview
  // Cmd/Ctrl+Shift+M: Toggle Preview mode
  // Cmd/Ctrl+\: Toggle Full Screen (Escape exits)
  // Cmd/Ctrl+S: Save immediately + snapshot
  // Cmd/Ctrl+Shift+E: Open Export Studio
  useEffect(() => {
    if (!note) return;
    const onKeyDown = async (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        setIsFullscreen(false);
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();

      if (key === '\\') {
        e.preventDefault();
        setIsFullscreen((v) => !v);
      } else if (key === 'e' && !e.shiftKey) {
        e.preventDefault();
        setEditorMode((prev) =>
          prev === 'editor' ? 'split' : prev === 'split' ? 'preview' : 'editor'
        );
      } else if (key === 'm' && e.shiftKey) {
        e.preventDefault();
        setEditorMode((prev) => (prev === 'preview' ? 'split' : 'preview'));
      } else if (key === 's' && !e.shiftKey) {
        e.preventDefault();
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        const updated = await noteRepository.update(note.id, { title, content });
        if (updated) await versionRepository.createSnapshot(updated);
        await syncNoteLinks(note.id, content);
        setSaveStatus('saved');
      } else if (key === 'e' && e.shiftKey) {
        e.preventDefault();
        setShowExportModal(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [note, title, content, isFullscreen]);

  const insertImagesIntoCurrentNote = async (files: File[]) => {
    if (!note || note.deletedAt !== null) return;
    const snippets: string[] = [];
    for (const file of files) {
      try {
        const saved = await attachmentRepository.saveImageFile(file, {
          fileName: file.name || 'image.png',
          mimeType: file.type,
          noteId: note.id,
        });
        snippets.push(`![${saved.fileName}](attachment://${saved.id})`);
      } catch {
        // ignore invalid image
      }
    }
    if (snippets.length === 0) return;
    const block = `\n${snippets.join('\n')}\n`;
    if (editorMode === 'rich' && richEditorRef.current) {
      richEditorRef.current.insertSnippet(block);
    } else if (editorRef.current && editorMode !== 'preview') {
      editorRef.current.insertSnippet(block);
    } else {
      const nextContent = `${content}${block}`;
      setContent(nextContent);
      scheduleAutosave(note.id, title, nextContent);
    }
  };

  const handleImportFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const allFiles = Array.from(files);
    const imageFiles = allFiles.filter((f) => isImageFile(f));
    if (imageFiles.length > 0 && note && note.deletedAt === null) {
      await insertImagesIntoCurrentNote(imageFiles);
      return;
    }

    const mdFile = allFiles.find((f) => /\.(md|markdown|txt)$/i.test(f.name));
    if (!mdFile) return;

    const text = await mdFile.text();
    const created = await noteRepository.create({
      title: titleFromFilename(mdFile.name),
      content: text,
      format: 'markdown',
    });
    setSelectedNoteId(created.id);
  };

  const handleWikiLinkClick = async (targetTitle: string) => {
    const all = await noteRepository.getAllActive();
    const found = all.find(
      (n) => n.title.trim().toLowerCase() === targetTitle.trim().toLowerCase()
    );
    if (found) {
      setSelectedNoteId(found.id);
      return;
    }
    const created = await noteRepository.create({
      title: targetTitle,
      content: `# ${targetTitle}\n\n`,
      format: 'markdown',
    });
    setSelectedNoteId(created.id);
  };

  if (!note) {
    return (
      <main
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingOver(false);
          void handleImportFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex flex-1 flex-col items-center justify-center bg-[var(--bg-app)] p-8 text-center transition-colors',
          isDraggingOver && 'bg-[var(--accent-soft)] ring-2 ring-inset ring-[var(--accent-primary)]'
        )}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-[var(--ui-radius-lg)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          <FileText className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
          Select a note or drop a .md file here
        </h2>
        <p className="mt-1 max-w-sm text-sm text-[var(--text-secondary)]">
          Your notes are stored locally in IndexedDB and remain accessible offline.
        </p>
      </main>
    );
  }

  const isTrashed = note.deletedAt !== null;
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const widthClass =
    editorMode === 'split' || isFullscreen
      ? 'max-w-none'
      : settings.editorWidth === 'narrow'
        ? 'max-w-2xl'
        : settings.editorWidth === 'medium'
          ? 'max-w-4xl'
          : settings.editorWidth === 'wide'
            ? 'max-w-6xl'
            : 'max-w-none';

  const handleFormatJson = () => {
    if (!note || isTrashed || isLockedAndSealed) return;
    if ((editorMode === 'editor' || editorMode === 'split') && editorRef.current) {
      const replacedSelection = editorRef.current.replaceSelection((sel) => tryFormatJson(sel));
      if (replacedSelection) return;
    }
    const { formatted, changed } = formatJsonInMarkdown(content);
    if (!changed) return;
    setContent(formatted);
    scheduleAutosave(note.id, title, formatted);
  };

  return (
    <main
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        void handleImportFiles(e.dataTransfer.files);
      }}
      className={cn(
        'print-ancestor flex h-full flex-1 flex-col bg-[var(--bg-panel)]',
        isFullscreen && 'fixed inset-0 z-40',
        isDraggingOver && 'ring-2 ring-inset ring-[var(--accent-primary)]'
      )}
    >
      {/* Top Toolbar */}
      <header className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Back to notes list"
            onClick={() => setMobilePane('list')}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 md:hidden dark:text-stone-400 dark:hover:bg-stone-800"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="inline-flex items-center gap-1.5 text-xs text-stone-400 dark:text-stone-500">
            <Check
              className={cn(
                'h-3.5 w-3.5',
                saveStatus === 'saved' ? 'text-emerald-500' : 'text-amber-500'
              )}
            />
            {saveStatus === 'saved' ? 'Saved locally' : 'Saving...'}
          </span>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5">
          {(
            [
              { id: 'rich', label: 'Rich', title: 'Rich Text WYSIWYG mode', icon: Type },
              { id: 'editor', label: 'Edit', title: 'Markdown mode (Ctrl/Cmd+E)', icon: Edit3 },
              { id: 'split', label: 'Split', title: 'Split mode (Ctrl/Cmd+E)', icon: Columns2 },
              { id: 'preview', label: 'Preview', title: 'Preview mode (Ctrl/Cmd+Shift+M)', icon: Eye },
            ] as const
          ).map((mode) => {
            const Icon = mode.icon;
            const active = editorMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                title={mode.title}
                onClick={() => setEditorMode(mode.id)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'bg-white text-amber-600 shadow-xs dark:bg-stone-800 dark:text-amber-400'
                    : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{mode.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          {!isTrashed && aiAllowed && (
            <button
              type="button"
              title="SuperNotes AI Assistant"
              aria-label="Toggle AI assistant"
              onClick={() => setIsAiOpen((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors',
                isAiOpen
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI</span>
            </button>
          )}
          {!isTrashed && (
            <button
              type="button"
              title={
                note.isCredential
                  ? isLockedAndSealed
                    ? 'Unlock Vault to view Credential'
                    : 'Encrypted Credential Record (Always Encrypted)'
                  : note.isLocked
                    ? 'Unlock Note (Remove encryption)'
                    : 'Lock Note with Vault Master Password'
              }
              aria-label="Toggle note lock"
              onClick={() => {
                if (isLockedAndSealed) {
                  setShowVaultGate(true);
                } else if (!note.isCredential) {
                  void handleToggleNoteLock();
                }
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors',
                note.isLocked
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              )}
            >
              {note.isCredential ? (
                <KeyRound className="h-3.5 w-3.5" />
              ) : note.isLocked ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Unlock className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {note.isCredential ? 'Credential' : note.isLocked ? 'Locked' : 'Lock'}
              </span>
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.txt"
            className="hidden"
            onChange={(e) => {
              void handleImportFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            title="Import .md file"
            aria-label="Import markdown file"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
          >
            <Upload className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Export & Print Preview (Ctrl/Cmd+Shift+E)"
            aria-label="Export document"
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            <Download className="h-3.5 w-3.5 text-amber-500" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            type="button"
            title={isFullscreen ? 'Exit full screen (Ctrl/Cmd+\\ or Esc)' : 'Full screen (Ctrl/Cmd+\\)'}
            aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
            onClick={() => setIsFullscreen((v) => !v)}
            className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          {!isTrashed ? (
            <>
              <button
                type="button"
                title="Save snapshot (Ctrl/Cmd+S) & view version history"
                aria-label="Version history"
                onClick={async () => {
                  await versionRepository.createSnapshot({
                    ...note,
                    title,
                    content,
                  });
                  setShowHistory(true);
                }}
                className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
              >
                <History className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Duplicate note"
                aria-label="Duplicate note"
                onClick={async () => {
                  const copy = await noteRepository.duplicate(note.id);
                  if (copy) setSelectedNoteId(copy.id);
                }}
                className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                type="button"
                title={note.isArchived ? 'Unarchive note' : 'Archive note'}
                aria-label={note.isArchived ? 'Unarchive note' : 'Archive note'}
                onClick={async () => {
                  if (note.isArchived) {
                    await noteRepository.unarchive(note.id);
                  } else {
                    await noteRepository.archive(note.id);
                    setSelectedNoteId(null);
                  }
                }}
                className={cn(
                  'rounded-lg p-2 transition-colors hover:bg-stone-100 dark:hover:bg-stone-800',
                  note.isArchived ? 'text-amber-500' : 'text-stone-400'
                )}
              >
                <Archive className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
                onClick={() => noteRepository.update(note.id, { isPinned: !note.isPinned })}
                className={cn(
                  'rounded-lg p-2 transition-colors hover:bg-stone-100 dark:hover:bg-stone-800',
                  note.isPinned ? 'text-amber-500' : 'text-stone-400'
                )}
              >
                <Pin className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={note.isFavorite ? 'Remove favorite' : 'Favorite note'}
                onClick={() => noteRepository.update(note.id, { isFavorite: !note.isFavorite })}
                className={cn(
                  'rounded-lg p-2 transition-colors hover:bg-stone-100 dark:hover:bg-stone-800',
                  note.isFavorite ? 'text-amber-400' : 'text-stone-400'
                )}
              >
                <Star className={cn('h-4 w-4', note.isFavorite && 'fill-amber-400')} />
              </button>
              <button
                type="button"
                aria-label="Move to trash"
                onClick={async () => {
                  await noteRepository.softDelete(note.id);
                  setSelectedNoteId(null);
                  setMobilePane('list');
                }}
                className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => noteRepository.restore(note.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore
              </button>
              <button
                type="button"
                onClick={async () => {
                  await noteRepository.permanentDelete(note.id);
                  setSelectedNoteId(null);
                  setMobilePane('list');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Forever
              </button>
            </>
          )}
        </div>
      </header>

      <div className="no-print">
        <NoteMetadataBar note={note} disabled={isTrashed} />
        {editorMode !== 'preview' && !isTrashed && !isLockedAndSealed && (
          showToolbar ? (
            <MarkdownToolbar
              editorMode={editorMode}
              editorRef={editorRef}
              richEditorRef={richEditorRef}
              onOpenImageModal={() => setShowImageModal(true)}
              onFormatJson={handleFormatJson}
              onHideToolbar={() => {
                setShowToolbar(false);
                localStorage.setItem('supernotes.showToolbar', 'false');
              }}
            />
          ) : (
            <div className="flex justify-end border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-1">
              <button
                type="button"
                title="Show formatting toolbar"
                onClick={() => {
                  setShowToolbar(true);
                  localStorage.setItem('supernotes.showToolbar', 'true');
                }}
                className="inline-flex items-center gap-1 rounded-[var(--ui-radius-sm)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                Show Toolbar
              </button>
            </div>
          )
        )}
      </div>

      {/* Title + Editor/Preview Area */}
      <div className="no-print flex flex-1 flex-col overflow-hidden px-6 pt-5 pb-3 md:px-10">
        {isLockedAndSealed ? (
          <div className="mx-auto flex h-full w-full max-w-md flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {note.title || (note.isCredential ? 'Encrypted Credential' : 'Locked Note')}
            </h2>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              This record is encrypted at rest with AES-256-GCM. Unlock your Vault to decrypt and view it in memory.
            </p>
            <button
              type="button"
              onClick={() => setShowVaultGate(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Unlock Vault
            </button>
          </div>
        ) : decryptError ? (
          <div className="mx-auto flex h-full w-full max-w-md flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
              Failed to decrypt note: {decryptError}
            </p>
            <button
              type="button"
              onClick={() => setShowVaultGate(true)}
              className="mt-4 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Open Vault Gate
            </button>
          </div>
        ) : note.isCredential ? (
          <div className={cn('mx-auto flex h-full w-full flex-col overflow-y-auto', widthClass)}>
            <input
              type="text"
              value={title}
              disabled={isTrashed}
              onChange={(e) => {
                const next = e.target.value;
                setTitle(next);
                scheduleAutosave(note.id, next, content, credentialData);
              }}
              placeholder="Credential title (e.g. Production AWS)"
              className="mb-4 w-full shrink-0 bg-transparent text-2xl font-bold tracking-tight text-stone-900 placeholder:text-stone-300 focus:outline-none dark:text-stone-100 dark:placeholder:text-stone-700"
            />
            <CredentialRecordEditor
              value={credentialData}
              disabled={isTrashed}
              onChange={(nextCred) => {
                setCredentialData(nextCred);
                scheduleAutosave(note.id, title, content, nextCred);
              }}
            />
          </div>
        ) : (
        <div className={cn('mx-auto flex h-full w-full flex-col overflow-hidden', widthClass)}>
          <input
            type="text"
            value={title}
            disabled={isTrashed}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);
              scheduleAutosave(note.id, next, content);
            }}
            placeholder="Note title"
            className="mb-4 w-full shrink-0 bg-transparent text-2xl font-bold tracking-tight text-stone-900 placeholder:text-stone-300 focus:outline-none dark:text-stone-100 dark:placeholder:text-stone-700"
          />

          <div
            className={cn(
              'flex-1 overflow-hidden',
              editorMode === 'split' ? 'grid grid-cols-1 gap-6 lg:grid-cols-2' : 'flex flex-col'
            )}
          >
            {editorMode === 'rich' && (
              <div className="h-full overflow-y-auto">
                <RichTextEditor
                  ref={richEditorRef}
                  value={content}
                  readOnly={isTrashed}
                  fontSize={settings.fontSize}
                  liveMarkdownShortcuts={settings.liveMarkdownShortcuts ?? true}
                  autoPairBrackets={settings.autoPairBrackets ?? true}
                  enableSlashCommands={settings.enableSlashCommands ?? true}
                  onChange={(next) => {
                    setContent(next);
                    scheduleAutosave(note.id, title, next);
                  }}
                />
              </div>
            )}

            {(editorMode === 'editor' || editorMode === 'split') && (
              <div
                className={cn(
                  'h-full overflow-y-auto',
                  editorMode === 'split' &&
                    'border-b border-stone-200 pb-4 lg:border-r lg:border-b-0 lg:pr-6 lg:pb-0 dark:border-stone-800'
                )}
              >
                <CodeMirrorEditor
                  ref={editorRef}
                  value={content}
                  isDark={isDark}
                  readOnly={isTrashed}
                  fontSize={settings.fontSize}
                  onImageFiles={insertImagesIntoCurrentNote}
                  onChange={(next) => {
                    setContent(next);
                    scheduleAutosave(note.id, title, next);
                  }}
                />
              </div>
            )}

            {(editorMode === 'preview' || editorMode === 'split') && (
              <div className="h-full overflow-y-auto pr-1">
                <MarkdownPreview
                  content={content}
                  autoSortChecklist={settings.autoSortChecklist}
                  onChangeContent={(next) => {
                    if (isTrashed) return;
                    setContent(next);
                    scheduleAutosave(note.id, title, next);
                  }}
                  onWikiLinkClick={(target) => void handleWikiLinkClick(target)}
                />
              </div>
            )}
          </div>
        </div>
        )}
      </div>

      {isAiOpen && !isTrashed && aiAllowed && (
        <AiAssistantPanel
          noteTitle={title}
          noteContent={content}
          onInsertOutput={(snippet) => {
            const next = `${content}${snippet}`;
            setContent(next);
            scheduleAutosave(note.id, title, next);
          }}
          onReplaceNote={(next) => {
            setContent(next);
            scheduleAutosave(note.id, title, next);
          }}
          onClose={() => setIsAiOpen(false)}
        />
      )}

      {isOutlineOpen && (
        <aside
          aria-label="Document outline"
          className="no-print border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-2.5 text-xs"
        >
          <div className="mb-1.5 flex items-center justify-between font-semibold text-[var(--text-primary)]">
            <span>Document Outline ({headings.length})</span>
            <button
              type="button"
              onClick={() => setIsOutlineOpen(false)}
              className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Close
            </button>
          </div>
          {headings.length === 0 ? (
            <p className="text-[var(--text-muted)]">Add headings (#, ##, ###) to build an outline.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {headings.map((h) => (
                <span
                  key={`${h.line}-${h.text}`}
                  style={{ paddingLeft: `${(h.level - 1) * 6}px` }}
                  className="rounded bg-[var(--bg-panel)] px-2 py-0.5 text-[var(--text-secondary)]"
                >
                  {h.text}
                </span>
              ))}
            </div>
          )}
        </aside>
      )}

      <BacklinksPanel note={note} />

      {/* Footer Status */}
      <footer className="no-print flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsOutlineOpen((o) => !o)}
            title="Toggle Document Outline"
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <ListTree className="h-3.5 w-3.5" />
            Outline ({headings.length})
          </button>
          <span>{wordCount} words</span>
          <span>{charCount} characters</span>
          <span>~{readingMinutes} min read</span>
        </div>
        <span>v{note.version}</span>
      </footer>

      {showHistory && (
        <VersionHistoryModal
          noteId={note.id}
          onClose={() => setShowHistory(false)}
          onRestore={async (ver) => {
            await noteRepository.update(note.id, {
              title: ver.title,
              content: ver.content,
            });
            setTitle(ver.title);
            setContent(ver.content);
            setShowHistory(false);
          }}
        />
      )}
      {showExportModal && (
        <ExportPreviewModal
          title={title}
          content={content}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {showImageModal && (
        <ImageInsertModal
          noteId={note.id}
          onInsertMarkdown={(snippet) => editorRef.current?.insertSnippet(snippet)}
          onClose={() => setShowImageModal(false)}
        />
      )}

      {showVaultGate && <VaultGateModal onClose={() => setShowVaultGate(false)} />}
    </main>
  );
}
