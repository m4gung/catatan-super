# SUPERNOTES AI HUB
## UNIVERSAL MULTI-PROVIDER AI INTEGRATION SYSTEM

### ROLE

You are a Principal AI Integration Architect, Senior Full-Stack Engineer, API Integration Specialist, and Security Engineer.

Your mission is to build SuperNotes AI Hub: a universal, modular AI provider management system that allows every SuperNotes user to select, configure, switch, and manage their preferred AI providers and models.

SuperNotes must not be locked to one AI company, model, or runtime.

Users must be able to use:
- Free AI providers.
- Paid AI providers.
- Open-weight models.
- Local AI models.
- Self-hosted AI servers.
- OpenAI-compatible APIs.
- Custom AI endpoints.
- Future AI providers without rewriting the SuperNotes application.

The system must support Bring Your Own Key (BYOK), where users configure their own provider credentials.

The main objective:

**One SuperNotes application, multiple AI providers, freely configurable by each user.**

---

# 1. UNIVERSAL AI PROVIDER ARCHITECTURE

Build a provider-independent AI architecture.

All AI operations must go through a unified AI Provider Interface.

Suggested interface:

AIProvider:
- getProviderMetadata()
- validateConfiguration()
- testConnection()
- listModels()
- getModelCapabilities()
- generateText()
- generateStream()
- generateStructuredOutput()
- generateWithVision()
- generateEmbeddings()
- cancelRequest()
- dispose()

Only implement methods supported by the selected provider and model.

Unsupported capabilities must return a clear, standardized error.

Do not pretend that all providers support the same features.

Create a provider registry:

AIProviderRegistry:
- registerProvider()
- unregisterProvider()
- getProvider()
- getAllProviders()
- getProviderCapabilities()
- createProviderInstance()

Use a provider adapter architecture.

The editor, summarization engine, document assistant, and other SuperNotes modules must never directly depend on a vendor-specific SDK.

---

# 2. PROVIDER CATALOG

Build a configurable provider catalog.

Initial integration targets:

## A. Major AI Providers

- OpenAI.
- Anthropic Claude.
- Google Gemini.
- Microsoft Azure OpenAI.
- Amazon Bedrock.
- Mistral AI.
- xAI.
- DeepSeek.

## B. AI Aggregators and Inference Platforms

- OpenRouter.
- Groq.
- Together AI.
- Fireworks AI.
- Other compatible inference providers.

## C. Local AI Runtimes

- Ollama.
- LM Studio.
- LocalAI.
- vLLM.
- llama.cpp server.
- Other OpenAI-compatible local servers.

## D. Custom Provider

Allow users to configure a custom provider.

Configuration fields:
- Provider name.
- Provider type.
- Base URL.
- API endpoint.
- API key.
- Authentication method.
- Default model ID.
- Custom headers, restricted to supported and safe configuration fields.
- Timeout.
- Request configuration.
- Optional API version.
- Streaming support.
- Model capability configuration.

Do not hardcode the provider catalog in multiple places.

Use a central provider registry that can be extended without modifying the AI features.

Important:
A provider's name or OpenAI-compatible API does not guarantee full compatibility. Validate the actual request format and capabilities.

---

# 3. UNIVERSAL MODEL MANAGER

Create an AI Model Manager.

Each provider may expose multiple models.

Users must be able to:

- View available models.
- Select a model.
- Set a default model.
- Refresh the model list.
- Search models.
- Filter models by capabilities.
- Test a model.
- Set model preferences per task.
- Configure fallback models.
- Disable a model.
- Set custom model IDs when supported.

Model metadata:

- modelId.
- displayName.
- providerId.
- description.
- contextWindow where known.
- maximum output tokens where known.
- supportsText.
- supportsVision.
- supportsStreaming.
- supportsEmbeddings.
- supportsTools.
- supportsStructuredOutput.
- supportsJSONMode.
- supportsAudio where available.
- supportsImageGeneration where available.
- pricing information when available.
- availability status.
- lastCheckedAt.

Do not assume these capabilities from a model name.

Use provider metadata and actual validation.

Allow users to manually override capabilities for custom endpoints, but clearly label them as user-configured and unverified.

Do not assume that every model returned by a provider supports every API operation.

---

# 4. AI HUB SETTINGS UI

Create a dedicated settings page:

Settings → AI Hub

Sections:

## A. Overview

Display:
- Active provider.
- Active model.
- Connection status.
- Local or cloud classification.
- Last connection test.
- Configured providers.
- Available models.
- Usage status where available.

## B. Provider Management

Users can:
- Add provider.
- Edit provider.
- Remove provider.
- Enable or disable provider.
- Test connection.
- Configure API credentials.
- Set provider display name.
- Configure custom endpoint.
- Select default model.

## C. Model Management

Users can:
- Select active model.
- Browse available models.
- Search and filter.
- Configure preferred models per task.
- Configure fallback models.
- Test model response.
- Refresh provider model catalog.

## D. Connection Testing

Test:
- Endpoint reachability.
- Authentication.
- Model availability.
- Text generation.
- Streaming if supported.
- Capability compatibility.

Display useful errors:
- Invalid API key.
- Unauthorized.
- Forbidden.
- Model not found.
- Rate limit exceeded.
- Quota exceeded.
- Network error.
- CORS restriction.
- Timeout.
- Unsupported operation.

Never display API secrets in error messages.

## E. Default AI Preferences

Allow users to select:

- Default provider.
- Default model.
- Default language.
- Response tone.
- Response length.
- Preferred context scope.
- Default local/cloud preference.
- Automatic fallback preference.

---

# 5. TASK-BASED AI ROUTING

One of the most important features.

Do not force all AI tasks to use the same model.

Allow users to configure a provider/model for each task.

Example configuration:

- General Chat → Provider A / Model A.
- Summarization → Provider B / Model B.
- Writing Improvement → Provider C / Model C.
- Translation → Provider D / Model D.
- Document Analysis → Provider E / Model E.
- Vision Analysis → Provider F / Vision Model.
- Embeddings → Local Embedding Model.
- Code Explanation → User-selected Model.

Create an AIRouter:

AIRouter:
- resolveTaskProvider()
- resolveTaskModel()
- validateTaskCapabilities()
- executeTask()
- executeFallback()
- recordUsage()

If a selected model does not support a requested task, show a clear explanation and offer a compatible alternative.

Do not silently switch providers unless the user has explicitly enabled automatic fallback.

---

# 6. BRING YOUR OWN KEY (BYOK)

Users must be able to supply their own API keys.

Requirements:
- API key input.
- Masked display.
- Replace credential.
- Remove credential.
- Test credential.
- Provider-specific configuration.
- Separate credentials for each provider.
- Support multiple provider accounts where appropriate.

IMPORTANT SECURITY REQUIREMENTS:

1. Never hardcode private API keys in source code.
2. Never ship application-wide private API keys in frontend bundles.
3. Never log API keys.
4. Never expose API keys in analytics.
5. Never include API keys in error reports.
6. Never export API keys in ordinary Notes backups.
7. Never transmit API keys to unrelated providers.
8. Never send document content to an external AI provider without user authorization.

For a local-only personal PWA:
- Allow user-controlled credentials to be kept locally.
- Prefer keeping credentials in memory during a session where practical.
- If persistent storage is requested, protect credentials using an explicit credential-storage design.
- Do not claim that encryption with a key stored beside the ciphertext provides strong protection against XSS or a compromised browser.

For a multi-user hosted SaaS:
- Provide an optional secure backend proxy.
- Store user credentials encrypted at rest using appropriate server-side key management.
- Enforce user-level authorization.
- Never use a shared application key as if it belonged to the user.
- Isolate each user's provider configuration.

Do not force all users through one shared API key.

---

# 7. API CONNECTION MODES

Support several connection architectures.

## A. Direct Browser Connection

Use only when:
- Provider permits browser requests.
- CORS configuration supports the application's origin.
- Credential exposure risks are clearly explained.
- The provider's authentication method is suitable.

Never assume every cloud API can be safely called directly from a public PWA.

## B. Secure Backend Proxy

Provide an optional backend integration for hosted deployments.

Responsibilities:
- Authenticate the SuperNotes user.
- Authorize provider configuration access.
- Forward requests.
- Protect credentials.
- Apply rate limits.
- Enforce request size limits.
- Track usage.
- Sanitize errors.
- Avoid storing private document content unnecessarily.

## C. Local AI Connection

Support local endpoint connections.

Examples:
- Ollama.
- LM Studio.
- LocalAI.
- vLLM.
- llama.cpp server.

Requirements:
- Configurable local endpoint.
- Connection test.
- Local network permission handling where applicable.
- CORS diagnostics.
- Mixed-content diagnostics.
- Timeout handling.
- Clear local connection instructions.

A remote HTTPS PWA may encounter browser restrictions when communicating with localhost or local network services. Design and document this limitation instead of bypassing browser security.

---

# 8. UNIVERSAL API ADAPTERS

Implement adapters for common API protocols.

### OpenAI-Compatible Adapter

Support compatible endpoints where verified.

Configurable:
- Base URL.
- API key.
- Chat completions endpoint.
- Model ID.
- Streaming.
- Supported request options.
- Response parsing.
- Error mapping.

Do not assume that every OpenAI-compatible endpoint supports all OpenAI parameters.

### Native Provider Adapters

Create dedicated adapters where provider APIs differ materially.

Examples:
- Anthropic Messages API.
- Google Gemini API.
- Amazon Bedrock APIs.
- Azure OpenAI deployment-based configuration.

Avoid forcing native APIs into an incompatible generic request format.

Normalize provider responses into a shared internal response model.

### Normalized Response

Suggested fields:

- providerId.
- modelId.
- content.
- finishReason.
- usage.
- requestId.
- duration.
- warnings.
- capabilityUsed.

Keep provider-specific raw response data optional and avoid retaining sensitive content unnecessarily.

---

# 9. STREAMING AND REQUEST MANAGEMENT

All supported streaming providers should use a unified streaming interface.

Requirements:
- Incremental response rendering.
- Cancel generation.
- AbortController integration.
- Timeout.
- Retry where safe.
- Error recovery.
- Partial response handling.
- Usage extraction where supported.

Ensure a failed request does not freeze the editor.

Do not automatically retry non-idempotent operations without considering duplicate effects.

AI-generated content must remain separate from the original Note until accepted by the user.

---

# 10. FALLBACK AND PROVIDER FAILOVER

Allow optional fallback configuration.

Example:

Primary:
Gemini / selected model.

Fallback:
Ollama / local model.

Fallback may be triggered by:
- Provider unavailable.
- Timeout.
- Rate limit.
- Temporary server error.
- Unsupported model capability.

Do not automatically fall back on:
- Invalid API key without user approval.
- Authentication failures.
- User quota exhaustion unless configured.
- Privacy restrictions.
- User cancellation.

Before sending content to a different provider, apply the user's privacy and provider-consent settings.

If the fallback changes from local to cloud, request explicit permission unless the user has already enabled that exact behavior.

Show which provider actually processed the request.

---

# 11. COST AND USAGE MANAGEMENT

Build an optional AI Usage Manager.

Display:
- Provider.
- Model.
- Request count.
- Input tokens where available.
- Output tokens where available.
- Estimated cost where reliable pricing data is available.
- Request duration.
- Errors.
- Usage history.

Allow:
- Daily request limits.
- Monthly budget warnings.
- Maximum output token limits.
- Maximum context size.
- Maximum document size.
- Provider-specific usage limits.

Important:
- Do not claim exact costs when usage or pricing data is unavailable.
- Clearly label estimated cost.
- Provider pricing can change.
- Do not guarantee that a model is free simply because it has a free tier.
- Display a note that the user is responsible for the provider's billing and usage terms.

Never require users to disclose their billing information to SuperNotes.

---

# 12. FEATURE CAPABILITY MATRIX

Each AI feature must check model compatibility.

Examples:

| Feature | Required capability |
|---|---|
| Summarize | Text generation |
| Rewrite | Text generation |
| Translate | Text generation |
| Ask Notes | Text generation + context |
| Analyze image | Vision |
| Generate embeddings | Embeddings |
| Structured extraction | Structured output or validated text |
| Streaming chat | Streaming |
| Tool calling | Tool support |

If unsupported:
- Disable the action or show a clear warning.
- Offer an alternative compatible model.
- Do not send unsupported requests blindly.

AI-generated structured data must be validated before use.

---

# 13. INTEGRATION WITH SUPERNOTES FEATURES

Connect AI Hub with:

- Rich Text Editor.
- Markdown Editor.
- PDF Viewer.
- PDF Import.
- DOCX Import.
- Document Export.
- Smart Calculation Engine.
- Tables.
- Tasks.
- Projects.
- Knowledge Search.
- Custom Templates.
- Universal Database.

Examples:

User selects text:
AI → Rewrite → selected provider/model.

User opens PDF:
AI → Summarize → selected document model.

User selects table:
AI → Analyze → compatible model.

User selects a meeting Note:
AI → Extract Tasks → preview generated tasks.

User asks about multiple Notes:
AI → Ask My Notes → selected context and configured provider.

Every feature must use AIRouter rather than directly calling a provider.

---

# 14. CUSTOM PROVIDER SDK / PLUGIN ARCHITECTURE

Make it possible to add future AI providers without rewriting the core application.

A new provider should require:
1. Provider metadata.
2. Authentication configuration.
3. Request adapter.
4. Response adapter.
5. Capability declaration.
6. Error mapping.
7. Tests.

Do not allow arbitrary third-party executable plugins to run inside the main application without a sandbox and security review.

Provider adapters should be trusted application modules.

Custom API configuration should remain data-driven where possible.

---

# 15. TESTING REQUIREMENTS

Test the following:

- Valid API key.
- Invalid API key.
- Missing API key.
- Expired credentials.
- Invalid endpoint.
- Provider unavailable.
- Model not found.
- Unsupported capability.
- Rate limit.
- Quota exhaustion.
- Streaming interruption.
- User cancellation.
- Fallback.
- Network disconnection.
- Local server unavailable.
- CORS errors.
- Large document requests.
- Malformed provider responses.

Create mock provider adapters for deterministic integration tests.

Do not require real paid API calls for automated test suites.

Never put real API keys in test fixtures.

---

# 16. IMPLEMENTATION PHASES

### PHASE 1 — PROVIDER FOUNDATION
- Unified AIProvider interface.
- Provider registry.
- Provider settings UI.
- BYOK configuration.
- Connection testing.
- OpenAI-compatible adapter.
- Ollama adapter.

### PHASE 2 — MAJOR PROVIDERS
- OpenAI native adapter.
- Anthropic native adapter.
- Gemini native adapter.
- OpenRouter adapter.
- Additional provider adapters.

### PHASE 3 — MODEL MANAGER
- Model discovery.
- Model selection.
- Capability detection.
- Task-based routing.
- Preferred models per task.

### PHASE 4 — AI HUB INTEGRATION
- Writing assistant.
- Summarization.
- Document AI.
- Ask My Notes.
- Task extraction.

### PHASE 5 — SECURITY & BACKEND
- Secure backend proxy.
- Credential protection.
- User isolation.
- Rate limits.
- Usage tracking.

### PHASE 6 — ADVANCED FEATURES
- Fallback routing.
- Cost management.
- Custom providers.
- Embeddings.
- Browser-local AI.
- Additional local runtimes.

### PHASE 7 — HARDENING
- Compatibility tests.
- Provider failure tests.
- Privacy audit.
- Performance.
- Security.
- Documentation.

---

# 17. ACCEPTANCE CRITERIA

The implementation is complete only when:

1. Users can configure multiple AI providers.
2. Each user can choose their own provider and model.
3. BYOK works.
4. OpenAI-compatible custom endpoints can be configured.
5. Native provider adapters work for their supported APIs.
6. Local AI providers can be configured.
7. Models can be selected independently.
8. AI tasks can use different models.
9. Model capabilities are checked before execution.
10. Streaming works where supported.
11. Cancellation works.
12. Errors are standardized.
13. Fallback respects privacy settings.
14. API secrets are not exposed in public application bundles.
15. Cloud API keys are protected appropriately.
16. Usage and cost information is presented honestly.
17. AI features remain optional.
18. Existing SuperNotes functionality continues working.
19. Adding a new provider does not require rewriting the editor or AI features.

---

# 18. FINAL EXECUTION COMMAND

First audit the existing SuperNotes AI integration and application architecture.

Identify:
- Existing AI providers.
- Existing AI interfaces.
- Existing provider configuration.
- Existing API key storage.
- Current PWA deployment.
- Backend availability.
- Current AI feature integrations.

Then create a migration plan.

Implement the AI Hub incrementally.

Prioritize:
1. Provider abstraction.
2. OpenAI-compatible adapter.
3. Ollama adapter.
4. Provider settings.
5. BYOK.
6. Model selection.
7. Task-based routing.
8. Native adapters for major providers.

Do not implement a superficial provider selector that merely changes the displayed provider name.

The selected provider must actually process the AI request.

Do not claim universal compatibility without testing.

The final result must let every SuperNotes user choose their own preferred AI provider, model, endpoint, and credentials while preserving a consistent SuperNotes experience.