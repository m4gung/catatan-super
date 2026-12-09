import { db } from '@/database/db';
import { DEFAULT_SETTINGS } from '@/database/repositories/settingsRepository';
import { v4 as uuidv4 } from 'uuid';

const WELCOME_NOTE_CONTENT = `# Welcome to SuperNotes

Your **offline-first** personal notes & developer knowledge workspace.

## Interactive Checklist
- [x] Offline-first IndexedDB storage (Dexie.js)
- [x] Apple Notes-inspired minimalist 3-pane UI
- [ ] Try creating your first folder & note
- [ ] Explore Markdown, PlantUML & Mermaid studios

## Code Block Example
\`\`\`typescript
interface SuperNote {
  id: string;
  title: string;
  offlineReady: boolean;
}

export function greet(note: SuperNote): string {
  return \`Hello from \${note.title} (offline: \${note.offlineReady})\`;
}
\`\`\`

## Table Example
| Module | Status | Storage |
| :--- | :--- | :--- |
| Smart Notes | Active | IndexedDB |
| Markdown Studio | Phase 3 | Local-First |
| PlantUML & Mermaid | Phase 4 | SVG Cache |

## Mermaid Diagram Example
\`\`\`mermaid
flowchart LR
    A[User] --> B[SuperNotes PWA]
    B --> C[(IndexedDB)]
    B --> D[Service Worker]
\`\`\`

## PlantUML Diagram Example
\`\`\`plantuml
@startuml
actor Developer
participant "SuperNotes UI" as UI
database "IndexedDB" as DB

Developer -> UI: Write Note
UI -> DB: Autosave Locally
DB --> UI: Saved
@enduml
\`\`\`
`;

export async function seedInitialData(): Promise<void> {
  const existingSettings = await db.appSettings.get('default');
  if (!existingSettings) {
    await db.appSettings.put(DEFAULT_SETTINGS);
  }

  const noteCount = await db.notes.count();
  const folderCount = await db.folders.count();

  if (folderCount === 0 && noteCount === 0) {
    const now = Date.now();
    const personalFolderId = uuidv4();
    const devFolderId = uuidv4();

    await db.folders.bulkAdd([
      {
        id: personalFolderId,
        name: 'Personal',
        parentId: null,
        projectId: null,
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: devFolderId,
        name: 'Engineering',
        parentId: null,
        projectId: null,
        sortOrder: 1,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await db.notes.add({
      id: uuidv4(),
      title: 'Welcome to SuperNotes',
      content: WELCOME_NOTE_CONTENT,
      format: 'markdown',
      folderId: personalFolderId,
      projectId: null,
      tags: ['welcome', 'guide'],
      isPinned: true,
      isFavorite: true,
      isArchived: false,
      deletedAt: null,
      version: 1,
      createdAt: now,
      updatedAt: now,
    });
  }
}
