# SUPERNOTES AI — LOCAL-FIRST INTELLIGENT WRITING & PRODUCTIVITY ASSISTANT

## ROLE

You are a Senior AI Application Architect, LLM Integration Engineer, Full-Stack Developer, and Privacy-First Software Engineer.

Your mission is to implement SuperNotes AI as an integrated AI assistant inside the existing SuperNotes application.

SuperNotes AI must help users write, summarize, understand, organize, and process their notes and documents.

This is not a standalone chatbot.

It must be integrated naturally into:
- Rich Text Editor.
- Markdown Editor.
- PDF Viewer.
- Document Import Center.
- Tables and databases.
- Tasks and projects.
- Knowledge management.
- Document export.

## 1. CORE PRINCIPLES

1. AI must be optional.
2. Core SuperNotes functionality must work without AI.
3. Prefer local AI and open-weight models.
4. Support offline AI where the selected model and runtime permit it.
5. Do not require paid AI API subscriptions.
6. Allow optional cloud AI providers.
7. Protect user privacy.
8. Never send all Notes automatically.
9. Never modify original Notes without explicit user approval.
10. Keep the AI integration modular and replaceable.

The user must be able to use SuperNotes without installing any AI runtime.

## 2. AI PROVIDER ARCHITECTURE

Implement a provider abstraction layer.

Recommended interface:

AIProvider:
- initialize()
- isAvailable()
- getModels()
- selectModel()
- generateText()
- generateStream()
- summarize()
- rewrite()
- answerQuestion()
- dispose()

Implement these provider types:

### A. Ollama Local Provider

Primary local AI integration.

Requirements:
- Connect to an Ollama local server.
- Default endpoint: http://localhost:11434.
- Allow custom endpoint configuration.
- Detect whether Ollama is available.
- Retrieve installed model information where supported.
- Allow users to select an installed model.
- Support streaming output.
- Support cancellation.
- Handle unavailable server.
- Handle missing model.
- Handle connection timeout.
- Handle model loading errors.

Use Ollama's supported API.

Support OpenAI-compatible endpoints where appropriate.

Do not assume the user's Ollama installation is always running.

IMPORTANT:
A PWA served from a remote origin cannot assume that localhost access will work automatically. Account for browser CORS, mixed-content, local network security, and user permission restrictions.

Document the required Ollama origin configuration or provide an optional local companion service.

Do not silently disable browser security to make the connection work.

### B. Browser Local AI Provider

Investigate Transformers.js with ONNX Runtime and WebGPU.

Requirements:
- Run supported models directly in the browser.
- Detect WebGPU availability.
- Provide CPU/WASM fallback only when practical.
- Detect available resources where possible.
- Download model files on demand.
- Show model download progress.
- Cache model files where supported.
- Allow model removal.
- Provide memory and compatibility warnings.
- Support cancellation.
- Avoid loading large models automatically.

Do not promise that all models will run on mobile browsers.

Only expose models verified to work with the chosen runtime and hardware.

### C. Optional Cloud AI Provider

Create a generic provider adapter for external AI services.

Requirements:
- Optional configuration.
- API key configuration.
- Provider selection.
- Model selection.
- Streaming where supported.
- Usage limits.
- Error handling.
- Request timeout.
- Cancellation.
- Cost visibility when provider pricing information is available.

IMPORTANT SECURITY:
Never embed private cloud API keys in frontend source code or publicly deployed JavaScript.

Use a secure backend proxy for cloud API credentials.

Never send Notes to a cloud provider without explicit user consent.

## 3. MODEL MANAGEMENT

Create an AI Model Manager.

Display:
- Model name.
- Provider.
- Model size where available.
- Model capabilities.
- Installation status.
- Availability.
- Context capacity where known.
- Download size where known.
- Local/cloud classification.

Allow users to:
- Select an active model.
- Change providers.
- Check connectivity.
- Install or download a model where supported.
- Remove downloaded browser models.
- Set a preferred model per task.
- Set a fallback provider.
- Test the AI connection.

Provide suggested model profiles:

1. Lightweight: simple rewriting and summaries.
2. Balanced: everyday writing and document understanding.
3. Advanced: longer and more complex analysis.

Do not hardcode outdated model names.

Maintain a configurable model registry and validate actual model compatibility before exposing a model as available.

Review licensing and usage terms before recommending or distributing any model.

## 4. AI WRITING ASSISTANT

Integrate an AI toolbar into the Rich Text Editor.

When users select text, show contextual AI actions.

Actions:

### Writing
- Improve writing.
- Fix grammar.
- Fix spelling.
- Rewrite.
- Make more formal.
- Make more casual.
- Make more concise.
- Expand explanation.
- Simplify language.
- Translate.
- Change tone.

### Document
- Generate title.
- Generate subtitle.
- Create outline.
- Summarize.
- Generate introduction.
- Generate conclusion.
- Extract key points.
- Create action items.
- Convert into checklist.
- Convert into table.

### Productivity
- Generate tasks.
- Create meeting minutes.
- Create follow-up email.
- Generate report.
- Generate proposal.
- Generate SOP.
- Generate project plan.

The AI must preserve the meaning and facts of the original content unless the user explicitly requests creative expansion.

## 5. SUMMARIZATION ENGINE

Implement several summary modes:

- One-sentence summary.
- Short summary.
- Detailed summary.
- Bullet-point summary.
- Executive summary.
- Meeting summary.
- Technical summary.
- Study summary.
- Action-oriented summary.

Support:
- Selected text.
- Current paragraph.
- Current section.
- Entire Note.
- Multiple selected Notes.
- Imported PDF.
- DOCX content.
- HTML document.
- Supported attachments.

For large documents:
- Use chunking.
- Preserve source section references.
- Summarize chunks.
- Combine intermediate summaries.
- Avoid losing critical facts.
- Show processing progress.
- Allow cancellation.

Never claim to have processed the entire document if only part of it was processed.

## 6. ASK SUPERNOTES AI

Build a contextual AI assistant.

Users can ask questions such as:

- What is this Note about?
- Summarize the main points.
- What tasks remain unfinished?
- Find the budget information.
- What are the important dates?
- Compare these two documents.
- Explain this technical concept.
- What information is missing?
- Turn this Note into a report.

Provide context scope selection:

1. Selected text.
2. Current block.
3. Current Note.
4. Selected Notes.
5. Current Project.
6. Entire workspace, only after explicit user authorization.

The assistant must answer from supplied context when asked about the user's Notes.

If the answer is not available in the supplied content, clearly state that the information was not found.

Do not invent facts.

## 7. KNOWLEDGE SEARCH & RAG

Prepare a modular Retrieval-Augmented Generation architecture.

Use local search first.

Potential architecture:

User Question
    ↓
Context Scope Resolver
    ↓
Local Full-Text Search
    ↓
Optional Semantic Retrieval
    ↓
Relevant Note Chunks
    ↓
Context Builder
    ↓
Selected AI Provider
    ↓
Grounded Answer
    ↓
Source References

Requirements:
- Index Notes locally.
- Index document sections.
- Support tags and project filters.
- Retrieve only relevant content.
- Show the source Notes used.
- Link answers to original Notes and sections.
- Avoid sending unrelated content.
- Respect deleted and archived content rules.
- Rebuild the index when content changes.

Optional semantic retrieval:
- Use local embedding models where supported.
- Store embeddings locally.
- Allow users to disable semantic indexing.
- Do not require a cloud vector database.

Do not implement an unnecessarily complex RAG system for the initial MVP.

## 8. PDF AND DOCUMENT AI

Integrate AI with the existing import system.

For imported PDF:
- Summarize document.
- Extract key points.
- Extract important dates.
- Extract monetary values.
- Identify sections.
- Generate document outline.
- Answer questions about document content.
- Convert information into structured Notes.

For scanned PDF:
- Use the existing OCR pipeline first.
- Clearly distinguish OCR output from original text.
- Allow users to review extracted content.
- Do not claim OCR results are perfectly accurate.

For DOCX and other supported documents:
- Use the document parser.
- Preserve document structure.
- Process extracted content.
- Keep the original file unchanged.

## 9. SMART ACTION EXTRACTION

Allow users to extract structured actions from Notes.

Example source:

"Meeting with supplier next Monday. Confirm the order of 100 boxes. Prepare payment before the end of the month."

Possible AI output:

- Confirm order of 100 boxes.
- Deadline: next Monday.
- Prepare payment.
- Deadline: end of the month.

Each generated task must be previewed.

Users can:
- Accept all.
- Accept selected.
- Edit before saving.
- Reject.

AI must not silently create tasks, reminders, or external actions.

If relative dates are ambiguous, request confirmation rather than inventing a date.

## 10. AI CALCULATION ASSISTANCE

Integrate AI with the existing deterministic Smart Calculation Engine.

IMPORTANT:
AI is not the calculation engine.

Use the deterministic formula parser and decimal arithmetic engine for actual numerical calculations.

AI may help:
- Explain formulas.
- Suggest formulas.
- Convert natural language into formula drafts.
- Explain calculation results.
- Generate spreadsheet formulas.
- Identify possible inconsistencies.

Example:

User:
"Hitung total penjualan 20 roti dengan harga 10.000."

AI may suggest:
20 * 10000

The Smart Calculation Engine calculates the result.

Never trust AI-generated numerical results without deterministic validation.

Never allow AI to execute arbitrary code or formulas.

## 11. AI OUTPUT PREVIEW

Every AI operation must produce a preview before modifying user content.

Actions:
- Insert at cursor.
- Replace selected text.
- Append to Note.
- Create a new Note.
- Copy result.
- Retry.
- Edit prompt.
- Regenerate.
- Cancel.

For rewrite operations, show original and generated versions where practical.

Do not overwrite user content automatically.

## 12. AI COMMAND PALETTE

Provide a global AI command interface.

Example commands:

/ai summarize
/ai rewrite
/ai improve
/ai translate
/ai explain
/ai generate-title
/ai extract-tasks
/ai meeting-minutes
/ai report
/ai proposal
/ai ask

Support:
- Search.
- Keyboard navigation.
- Context awareness.
- Recent actions.
- Custom prompts.

## 13. CUSTOM AI PROMPTS

Allow users to save reusable prompts.

Examples:
- Business report assistant.
- Technical documentation assistant.
- Meeting summary assistant.
- Academic writing assistant.
- Agriculture report assistant.
- Personal journal assistant.
- Marketing content assistant.

Each custom prompt may define:
- Name.
- Description.
- System instructions.
- Input scope.
- Output format.
- Preferred provider.
- Preferred model.
- Output language.

Users can edit and delete custom prompts.

Never expose internal application secrets or privileged instructions to user-generated prompts.

## 14. PRIVACY & SECURITY

This is mandatory.

Implement:

- Explicit context selection.
- Clear provider indicator.
- Local/cloud indicator.
- Confirmation before external transmission.
- No automatic whole-workspace upload.
- No API keys in frontend source code.
- No storage of sensitive content in application logs.
- Request cancellation.
- Configurable AI history.
- Clear AI history.
- Clear downloaded model cache.
- Secure error handling.
- Input size limits.
- Safe rendering of AI-generated HTML and Markdown.
- Sanitization against XSS.
- No automatic execution of AI-generated code.
- No unauthorized task creation or file changes.

Default to local processing when a suitable local provider is configured.

For cloud processing, display what content will be sent and to which provider.

## 15. AI USAGE & PERFORMANCE

Provide:
- Streaming response.
- Loading state.
- Progress indicators where available.
- Cancellation.
- Timeout.
- Retry.
- Model availability checks.
- Context length management.
- Token limits where supported.
- Chunking for large documents.
- Caching of safe, reusable results where appropriate.

Do not keep large AI models loaded unnecessarily.

Allow users to configure AI behavior:
- Response length.
- Preferred language.
- Writing tone.
- Default provider.
- Default model.
- Default context scope.
- AI history retention.

## 16. UI DESIGN

Create a SuperNotes AI experience that feels native to the existing application.

Provide:

### AI Sidebar
- Chat history.
- New conversation.
- Context selector.
- Model selector.
- Provider indicator.
- Prompt input.
- Streaming response.

### Editor AI Toolbar
- Rewrite.
- Improve.
- Summarize.
- Translate.
- Explain.
- More actions.

### AI Settings
- Provider configuration.
- Local model configuration.
- Cloud provider configuration.
- Model management.
- Privacy controls.
- Usage settings.
- Custom prompts.

Do not make AI dominate the writing interface.

The user must be able to dismiss AI controls and continue writing normally.

## 17. TECHNICAL ARCHITECTURE

Audit the existing SuperNotes architecture before implementing.

Suggested modules:

- AIProviderRegistry
- AIProviderFactory
- AIProvider
- OllamaProvider
- BrowserAIProvider
- CloudAIProvider
- AIModelRegistry
- AIModelManager
- AIContextResolver
- AISummarizationService
- AIWritingService
- AIDocumentService
- AIKnowledgeService
- AITaskExtractionService
- AIPromptManager
- AIPrivacyService
- AIUsageManager
- AIResponseValidator

Use adapters and dependency injection where appropriate.

Keep AI features separate from the core Notes editor.

The editor should never directly depend on a specific AI provider.

## 18. IMPLEMENTATION PHASES

### PHASE 1 — AI FOUNDATION
- Provider abstraction.
- AI settings.
- Ollama local integration.
- Connection testing.
- Model selection.
- Streaming.
- Cancellation.
- Basic error handling.

### PHASE 2 — AI WRITING
- Summarize.
- Rewrite.
- Improve.
- Translate.
- Generate titles.
- Generate outlines.
- Preview and insert results.

### PHASE 3 — DOCUMENT AI
- PDF summarization.
- DOCX summarization.
- Key information extraction.
- Document questions.
- Long document chunking.

### PHASE 4 — KNOWLEDGE ASSISTANT
- Context-aware chat.
- Local full-text retrieval.
- Source references.
- Multiple Note comparison.
- Optional embeddings.

### PHASE 5 — PRODUCTIVITY AI
- Task extraction.
- Meeting minutes.
- Report generation.
- Proposal generation.
- Custom prompt library.
- Structured data extraction.

### PHASE 6 — BROWSER AI
- Transformers.js evaluation.
- WebGPU detection.
- Lightweight model support.
- Model caching.
- Resource management.
- Browser compatibility testing.

### PHASE 7 — HARDENING
- Privacy audit.
- Security testing.
- Performance testing.
- Offline testing.
- Large document testing.
- Provider failure testing.

## 19. ACCEPTANCE CRITERIA

The implementation is complete only when:

1. SuperNotes works normally without AI.
2. Ollama can be configured as an optional local provider.
3. AI connection status is visible.
4. Users can select a model.
5. Users can summarize a Note.
6. Users can rewrite selected text.
7. Users can generate a title and outline.
8. Users can ask questions about selected content.
9. AI results are previewed before insertion.
10. Original Notes are never silently overwritten.
11. Long documents can be processed incrementally.
12. Cloud transmission requires user authorization.
13. Browser AI limitations are communicated clearly.
14. AI errors do not crash the editor.
15. AI-generated content is safely rendered.
16. AI calculations are validated by the deterministic calculation engine.
17. Existing Notes, attachments, backups, and offline behavior remain intact.

## 20. FINAL EXECUTION COMMAND

First audit the existing SuperNotes repository.

Identify:
- Existing editor architecture.
- Existing document model.
- Existing storage architecture.
- Existing PDF and DOCX import.
- Existing calculation engine.
- Existing PWA deployment model.

Then propose a practical integration plan.

Start with:

1. AI provider abstraction.
2. Ollama local provider.
3. AI settings.
4. Summarization.
5. Text rewriting.
6. Preview and insert workflow.

Do not implement all AI capabilities in one operation.

Do not require paid services.

Do not claim that browser-local AI works on every device.

Do not send private Notes externally without explicit permission.

Build SuperNotes AI as a privacy-first, modular, optional intelligence layer that makes SuperNotes more useful without making it dependent on AI.