import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Network, ZoomIn, ZoomOut } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';

export function KnowledgeGraphView() {
  const { setActiveSection, setSelectedNoteId } = useAppStore();
  const notes = useLiveQuery(() => db.notes.toArray(), []) ?? [];
  const folders = useLiveQuery(() => db.folders.toArray(), []) ?? [];
  const noteLinks = useLiveQuery(() => db.noteLinks.toArray(), []) ?? [];

  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ x: number; y: number } | null>(null);

  const activeNotes = useMemo(
    () =>
      notes.filter((n) => {
        if (n.deletedAt !== null || n.isArchived) return false;
        if (folderFilter !== 'all' && n.folderId !== folderFilter) return false;
        if (tagFilter !== 'all' && !n.tags.includes(tagFilter)) return false;
        return true;
      }),
    [notes, folderFilter, tagFilter]
  );

  const allTags = useMemo(
    () => Array.from(new Set(notes.flatMap((n) => n.tags))).sort(),
    [notes]
  );

  const layout = useMemo(() => {
    const cx = 420;
    const cy = 280;
    const radius = Math.min(220, Math.max(110, activeNotes.length * 24));
    const positions = new Map<string, { x: number; y: number }>();

    activeNotes.forEach((n, idx) => {
      const angle = (idx / Math.max(1, activeNotes.length)) * Math.PI * 2;
      positions.set(n.id, {
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      });
    });

    const nodeIds = new Set(activeNotes.map((n) => n.id));
    const edges = noteLinks
      .filter((l) => l.targetNoteId && nodeIds.has(l.sourceNoteId) && nodeIds.has(l.targetNoteId))
      .map((l) => ({
        id: l.id,
        from: positions.get(l.sourceNoteId)!,
        to: positions.get(l.targetNoteId!)!,
      }));

    return { positions, edges };
  }, [activeNotes, noteLinks]);

  return (
    <main className="flex h-full flex-1 flex-col overflow-hidden bg-stone-50/50 dark:bg-stone-950">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-5 py-3 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-amber-500" />
          <h1 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            Knowledge Graph ({activeNotes.length} nodes · {layout.edges.length} links)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter graph by folder"
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="all">All Folders</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter graph by tag"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="all">All Tags</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-lg border border-stone-200 px-1.5 py-1 dark:border-stone-700">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
              className="p-0.5 hover:text-amber-500"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-9 text-center">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
              className="p-0.5 hover:text-amber-500"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <div
        className="relative flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
        onMouseDown={(e) => setDragging({ x: e.clientX - pan.x, y: e.clientY - pan.y })}
        onMouseMove={(e) => {
          if (dragging) setPan({ x: e.clientX - dragging.x, y: e.clientY - dragging.y });
        }}
        onMouseUp={() => setDragging(null)}
        onMouseLeave={() => setDragging(null)}
      >
        {activeNotes.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-stone-400">
            No notes match the selected filters.
          </div>
        ) : (
          <svg className="h-full w-full" viewBox="0 0 840 560">
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {layout.edges.map((edge) => (
                <line
                  key={edge.id}
                  x1={edge.from.x}
                  y1={edge.from.y}
                  x2={edge.to.x}
                  y2={edge.to.y}
                  stroke="#f59e0b"
                  strokeOpacity={0.45}
                  strokeWidth={2}
                />
              ))}

              {activeNotes.map((note) => {
                const pos = layout.positions.get(note.id);
                if (!pos) return null;
                return (
                  <g
                    key={note.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => {
                      setActiveSection('all');
                      setSelectedNoteId(note.id);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      r={14}
                      className="fill-amber-500 stroke-white transition-transform hover:scale-110 dark:stroke-stone-900"
                      strokeWidth={2.5}
                    />
                    <text
                      y={28}
                      textAnchor="middle"
                      className="fill-stone-700 text-[11px] font-medium dark:fill-stone-300"
                    >
                      {(note.title || 'Untitled').slice(0, 22)}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        )}
      </div>
    </main>
  );
}
