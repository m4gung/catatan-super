import { useState } from 'react';
import { LayoutTemplate, X } from 'lucide-react';
import { noteRepository } from '@/database/repositories';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/utils/cn';
import type { NoteFormat, TemplateCategory } from '@/types/entities';

interface BuiltInTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  format: NoteFormat;
  tags: string[];
  content: string;
}

export const BUILTIN_TEMPLATES: BuiltInTemplate[] = [
  {
    id: 'personal-daily',
    name: 'Daily Journal',
    category: 'personal',
    description: 'Daily priorities, logs, and gratitude',
    format: 'markdown',
    tags: ['daily', 'journal'],
    content: `# Daily Journal\n\n## Top 3 Priorities\n- [ ] \n- [ ] \n- [ ] \n\n## Notes\n\n## End of Day Reflection\n`,
  },
  {
    id: 'personal-meeting',
    name: 'Meeting Notes',
    category: 'personal',
    description: 'Attendees, agenda, decisions, and action items',
    format: 'markdown',
    tags: ['meeting'],
    content: `# Meeting Notes\n\n- **Date:** ${new Date().toISOString().slice(0, 10)}\n- **Attendees:** \n\n## Agenda\n1. \n\n## Key Decisions\n- \n\n## Action Items\n- [ ] \n`,
  },
  {
    id: 'personal-todo',
    name: 'To-do Checklist',
    category: 'personal',
    description: 'Focused task list with interactive checkboxes',
    format: 'checklist',
    tags: ['todo'],
    content: `# To-Do List\n\n- [ ] High priority task\n- [ ] Follow up item\n- [ ] Review notes\n`,
  },
  {
    id: 'dev-srs',
    name: 'Software Requirements Specification',
    category: 'developer',
    description: 'Scope, functional & non-functional requirements',
    format: 'technical-doc',
    tags: ['srs', 'architecture'],
    content: `# Software Requirements Specification (SRS)\n\n## 1. Purpose & Scope\n\n## 2. Functional Requirements\n- FR-1: \n\n## 3. Non-Functional Requirements\n- Performance: \n- Security: \n`,
  },
  {
    id: 'dev-adr',
    name: 'Architecture Decision Record (ADR)',
    category: 'developer',
    description: 'Context, decision, and consequences',
    format: 'technical-doc',
    tags: ['adr', 'architecture'],
    content: `# ADR: [Decision Title]\n\n- **Status:** Proposed\n- **Date:** ${new Date().toISOString().slice(0, 10)}\n\n## Context\n\n## Decision\n\n## Consequences\n- Positive: \n- Trade-offs: \n`,
  },
  {
    id: 'dev-incident',
    name: 'Incident & Bug Report',
    category: 'developer',
    description: 'Impact, timeline, root cause, and remediation',
    format: 'technical-doc',
    tags: ['incident', 'postmortem'],
    content: `# Incident Report\n\n- **Severity:** SEV-2\n- **Impact:** \n\n## Timeline\n- HH:MM — Detected\n- HH:MM — Mitigated\n\n## Root Cause\n\n## Action Items\n- [ ] Add regression test\n`,
  },
  {
    id: 'puml-sequence',
    name: 'PlantUML Sequence Diagram',
    category: 'plantuml',
    description: 'Actor-to-API-to-Database sequence template',
    format: 'markdown',
    tags: ['plantuml', 'diagram'],
    content: `# Sequence Diagram\n\n\`\`\`plantuml\n@startuml\nactor Client\nparticipant "API Gateway" as GW\ndatabase DB\n\nClient -> GW: GET /items\nGW -> DB: Query\nDB --> GW: Rows\nGW --> Client: 200 OK\n@enduml\n\`\`\`\n`,
  },
  {
    id: 'puml-class',
    name: 'PlantUML Class Diagram',
    category: 'plantuml',
    description: 'Domain model class relationships',
    format: 'markdown',
    tags: ['plantuml', 'oop'],
    content: `# Class Diagram\n\n\`\`\`plantuml\n@startuml\nclass User {\n  +id: UUID\n  +email: String\n}\nclass Note {\n  +id: UUID\n  +title: String\n}\nUser "1" --> "*" Note\n@enduml\n\`\`\`\n`,
  },
  {
    id: 'biz-umkm-invoice',
    name: 'UMKM Invoice & Margin Calculator',
    category: 'personal',
    description: 'Live reactive calculation block for pricing, tax, and profit',
    format: 'markdown',
    tags: ['business', 'umkm', 'calc'],
    content: `# Invoice & Margin Sheet\n\n- **Customer:** \n- **Date:** ${new Date().toISOString().slice(0, 10)}\n\n\`\`\`calc\n// Live pricing calculation\nunit_price = 125000\nqty = 4\nsubtotal = unit_price * qty\ndiscount = subtotal * 5%\ntax = (subtotal - discount) * 11%\ngrand_total = subtotal - discount + tax\n\`\`\`\n\n## Payment Checklist\n- [ ] Invoice sent\n- [ ] Payment received\n`,
  },
  {
    id: 'biz-project-sprint',
    name: 'Project Sprint Tracker',
    category: 'developer',
    description: 'Goals, milestones, risks, and sprint action items',
    format: 'markdown',
    tags: ['project', 'sprint'],
    content: `# Project Sprint Tracker\n\n## Sprint Goal\n\n## Milestones\n- [ ] Scope & architecture\n- [ ] Core implementation\n- [ ] QA & release\n\n## Risks & Blockers\n- \n`,
  },
  {
    id: 'edu-cornell',
    name: 'Cornell Study & Research Notes',
    category: 'personal',
    description: 'Cues, detailed notes, and summary for study/research',
    format: 'markdown',
    tags: ['study', 'research'],
    content: `# Topic Title\n\n## Key Questions / Cues\n- \n\n## Detailed Notes\n\n## Summary\n\n## Review Tasks\n- [ ] Review key concepts\n`,
  },
  {
    id: 'retail-inventory',
    name: 'Retail Stock & Reorder Sheet',
    category: 'personal',
    description: 'Inventory count with automatic reorder cost calculation',
    format: 'markdown',
    tags: ['retail', 'inventory', 'calc'],
    content: `# Inventory & Reorder Plan\n\n| SKU | Item | Stock | Min | Status |\n| --- | --- | --- | --- | --- |\n| SKU-01 | Sample Item | 12 | 20 | Reorder |\n\n\`\`\`calc\nunit_cost = 45000\nreorder_qty = 25\nreorder_budget = unit_cost * reorder_qty\n\`\`\`\n`,
  },
];

export function TemplateCenterModal({ onClose }: { onClose: () => void }) {
  const { setActiveSection, setSelectedNoteId } = useAppStore();
  const [category, setCategory] = useState<'all' | TemplateCategory>('all');

  const items =
    category === 'all'
      ? BUILTIN_TEMPLATES
      : BUILTIN_TEMPLATES.filter((t) => t.category === category);

  const handleUseTemplate = async (tpl: BuiltInTemplate) => {
    const created = await noteRepository.create({
      title: tpl.name,
      content: tpl.content,
      format: tpl.format,
      tags: tpl.tags,
    });
    setActiveSection('all');
    setSelectedNoteId(created.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="Template Center"
        className="flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <LayoutTemplate className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Template Center
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close templates"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1.5 border-b border-stone-100 px-5 py-2.5 text-xs dark:border-stone-800">
          {(['all', 'personal', 'developer', 'plantuml'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                'rounded-full px-3 py-1 font-medium capitalize transition-colors',
                category === cat
                  ? 'bg-amber-500 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300'
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {items.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => void handleUseTemplate(tpl)}
              className="flex flex-col items-start rounded-xl border border-stone-200 p-4 text-left transition-colors hover:border-amber-400 hover:bg-amber-50/40 dark:border-stone-800 dark:hover:bg-amber-500/10"
            >
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                {tpl.category}
              </span>
              <span className="mt-2 text-sm font-semibold text-stone-900 dark:text-stone-100">
                {tpl.name}
              </span>
              <span className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                {tpl.description}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
