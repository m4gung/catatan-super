import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, placeholder as cmPlaceholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, redo, undo } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { oneDark } from '@codemirror/theme-one-dark';
import { isImageFile } from '@/services/imageService';

export interface CodeMirrorEditorHandle {
  wrapSelection: (before: string, after?: string, fallbackText?: string) => void;
  prefixLines: (prefix: string) => void;
  insertSnippet: (snippet: string) => void;
  replaceSelection: (transform: (selected: string) => string | null) => boolean;
  undo: () => void;
  redo: () => void;
}

interface CodeMirrorEditorProps {
  value: string;
  onChange: (value: string) => void;
  onImageFiles?: (files: File[]) => Promise<void> | void;
  isDark?: boolean;
  readOnly?: boolean;
  fontSize?: number;
  placeholder?: string;
}

export const CodeMirrorEditor = forwardRef<CodeMirrorEditorHandle, CodeMirrorEditorProps>(
  function CodeMirrorEditor(
    {
      value,
      onChange,
      onImageFiles,
      isDark = false,
      readOnly = false,
      fontSize = 15,
      placeholder = 'Start writing in Markdown...',
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const viewRef = useRef<EditorView | null>(null);
    const isSyncingExternalRef = useRef(false);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const onImageFilesRef = useRef(onImageFiles);
    onImageFilesRef.current = onImageFiles;

    useImperativeHandle(ref, () => ({
      wrapSelection(before, after = before, fallbackText = 'text') {
        const view = viewRef.current;
        if (!view) return;
        const { from, to } = view.state.selection.main;
        const selected = view.state.sliceDoc(from, to) || fallbackText;
        const replacement = `${before}${selected}${after}`;
        view.dispatch({
          changes: { from, to, insert: replacement },
          selection: {
            anchor: from + before.length,
            head: from + before.length + selected.length,
          },
        });
        view.focus();
      },
      prefixLines(prefix) {
        const view = viewRef.current;
        if (!view) return;
        const { from, to } = view.state.selection.main;
        const startLine = view.state.doc.lineAt(from);
        const endLine = view.state.doc.lineAt(to);
        const changes: { from: number; insert: string }[] = [];
        for (let ln = startLine.number; ln <= endLine.number; ln++) {
          const line = view.state.doc.line(ln);
          if (!line.text.startsWith(prefix)) {
            changes.push({ from: line.from, insert: prefix });
          }
        }
        if (changes.length > 0) {
          view.dispatch({ changes });
        }
        view.focus();
      },
      insertSnippet(snippet) {
        const view = viewRef.current;
        if (!view) return;
        const { to } = view.state.selection.main;
        view.dispatch({
          changes: { from: to, to, insert: snippet },
          selection: { anchor: to + snippet.length },
        });
        view.focus();
      },
      replaceSelection(transform) {
        const view = viewRef.current;
        if (!view) return false;
        const { from, to } = view.state.selection.main;
        if (from === to) return false;
        const selected = view.state.sliceDoc(from, to);
        const next = transform(selected);
        if (next === null) return false;
        view.dispatch({
          changes: { from, to, insert: next },
          selection: { anchor: from, head: from + next.length },
        });
        view.focus();
        return true;
      },
      undo() {
        const view = viewRef.current;
        if (!view) return;
        undo(view);
        view.focus();
      },
      redo() {
        const view = viewRef.current;
        if (!view) return;
        redo(view);
        view.focus();
      },
    }));

    useEffect(() => {
      if (!containerRef.current) return;

      const extensions = [
        history(),
        keymap.of([
          ...defaultKeymap,
          ...historyKeymap,
          {
            key: 'Mod-b',
            run: () => {
              const view = viewRef.current;
              if (!view) return false;
              const { from, to } = view.state.selection.main;
              const selected = view.state.sliceDoc(from, to) || 'bold';
              view.dispatch({
                changes: { from, to, insert: `**${selected}**` },
                selection: { anchor: from + 2, head: from + 2 + selected.length },
              });
              return true;
            },
          },
          {
            key: 'Mod-i',
            run: () => {
              const view = viewRef.current;
              if (!view) return false;
              const { from, to } = view.state.selection.main;
              const selected = view.state.sliceDoc(from, to) || 'italic';
              view.dispatch({
                changes: { from, to, insert: `*${selected}*` },
                selection: { anchor: from + 1, head: from + 1 + selected.length },
              });
              return true;
            },
          },
        ]),
        markdown({ codeLanguages: languages }),
        EditorView.lineWrapping,
        cmPlaceholder(placeholder),
        EditorState.readOnly.of(readOnly),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !isSyncingExternalRef.current) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        EditorView.domEventHandlers({
          paste(event) {
            const files = Array.from(event.clipboardData?.files ?? []).filter((f) =>
              isImageFile(f)
            );
            if (files.length > 0 && onImageFilesRef.current) {
              event.preventDefault();
              event.stopPropagation();
              void onImageFilesRef.current(files);
              return true;
            }
            return false;
          },
          drop(event) {
            const files = Array.from(event.dataTransfer?.files ?? []).filter((f) =>
              isImageFile(f)
            );
            if (files.length > 0 && onImageFilesRef.current) {
              event.preventDefault();
              event.stopPropagation();
              void onImageFilesRef.current(files);
              return true;
            }
            return false;
          },
        }),
        EditorView.theme({
          '&': {
            height: '100%',
            fontSize: `${fontSize}px`,
            backgroundColor: 'transparent',
          },
          '.cm-scroller': {
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            lineHeight: '1.65',
          },
          '.cm-content': {
            padding: '4px 0',
          },
          '&.cm-focused': {
            outline: 'none',
          },
        }),
        ...(isDark ? [oneDark] : []),
      ];

      const view = new EditorView({
        state: EditorState.create({ doc: value, extensions }),
        parent: containerRef.current,
      });
      viewRef.current = view;

      return () => {
        view.destroy();
        viewRef.current = null;
      };
      // Recreate when theme/readOnly/fontSize changes
    }, [isDark, readOnly, fontSize, placeholder]);

    // Sync external value changes (e.g. switching notes, checklist toggle, restore)
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const current = view.state.doc.toString();
      if (current !== value) {
        isSyncingExternalRef.current = true;
        try {
          view.dispatch({
            changes: { from: 0, to: current.length, insert: value },
          });
        } finally {
          isSyncingExternalRef.current = false;
        }
      }
    }, [value]);

    return <div ref={containerRef} className="h-full w-full overflow-y-auto" />;
  }
);
