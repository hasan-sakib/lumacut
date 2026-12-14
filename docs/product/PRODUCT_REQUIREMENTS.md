# Lumacut — Product Requirements (feature specifications)

Status: proposal, 2026-12-14.

Conventions:
- **Must / Should / May** follow RFC 2119.
- Times are integer microseconds (CLAUDE.md rule 5).
- Every user-facing capability is an Action (rule 3).
- AI never mutates a project directly (rule 10).
- Milestone ids refer to `docs/roadmap/MASTER_ROADMAP.md`.

The two largest features are summarised here and fully specified in:
- `../architecture/CREATIVE_DNA_SPEC.md`
- `../architecture/CONTENT_FACTORY_SPEC.md`

The AI execution pipeline shared by features 1, 4, 6 and 7 is in `../architecture/AI_ARCHITECTURE.md`.

---

## 1. Creative Director AI (Ask + plans) · M11, auto-edit in M12

**User stories**
- As a creator, I type "tighten the pauses and add captions in my channel style", see what will change, and apply or discard it.
- As a creator, I ask "why does the audio jump at 0:42?" and get an explanation with a link to the control that fixes it.
- As a creator, I undo the whole AI change in one step.

**Functional requirements**
- **Input:** text plus the current context (selection, playhead, mode, active composition).
- **Plan:** the model returns an **EditPlan** of ordered steps. Each step is `{ actionId, args, rationale }`, or a deterministic *tool* call (captions, silence removal) that compiles to action calls.
- **Validation:**
  - Every step must pass manifest validation on the server and Zod validation in the client (`ActionRegistry.execute` path).
  - `when` is checked against a simulated context.
  - Risk classification is applied.
- **Preview:** the plan applies to a project copy. The UI shows a step list with per-step on/off, a timeline highlight of changed clips, and a before/after scrubber.
- **Apply:** all enabled steps commit as **one `batch` op**, one undo step. The result is recorded in `meta.aiRuns` (exists) and the `ai_runs` table (new).
- **Destructive steps** (`risk: "destructive"`, e.g. delete or ripple-delete beyond a threshold) need explicit per-step confirmation.
- **Unanswerable requests** get an explanation plus a "show me" spotlight on the relevant control (SPEC §10.4).
- **Questions** (no edit intent) are answered from the project context with no plan.

**Non-functional**
- First token in under 2 s; plan in under 10 s at p95 for typical projects.
- Context fits a ≤ 16k-token budget (compact summariser).
- Provider-independent.
- No PII in prompts beyond the project's own text.

**UI/UX**
- An "Ask" panel in the editor: a palette mode plus a docked panel.
- Streaming status: Understanding → Planning → Validating → Preview ready.
- AI-created clips keep `source: "ai"` and get a subtle badge until edited.

**Technical design**
- `services/ai` holds the gateway, context builder, planner and validator.
- `POST /api/ai/plans` streams over SSE.
- The client executor is `apps/web/src/ai/executePlan.ts`, which reuses `previewOps` and `runAction`.

**Data model**
- New table `ai_runs` (id, owner, project, tool, provider, model, prompt_version, input_tokens, output_tokens, credits, status, plan JSONB, created_at).
- New schema `EditPlan` in `packages/schema`.
- `AiRunRecord` gains optional `planHash`.

**API**
- `POST /api/ai/plans` (SSE events `status`, `plan`, `error`).
- `POST /api/ai/runs/{id}/outcome` with body `{applied|discarded, appliedSteps}`.

**Dependencies:** M10 (analysis, gateway, context builder, actions manifest), Phase 0 bug fix (optional args).

**Errors**
- Model timeout: one retry, then a readable error.
- Invalid plan: one repair attempt with validation errors fed back, then the failing steps are shown greyed out with reasons.
- Insufficient credits: blocked before calling the model.

**Security**
- Project text is treated as untrusted (prompt-injection boundary: the model can only output plan JSON, and actions are allow-listed by the manifest).
- Per-user rate limits. Credit check before the call.

**Acceptance**
- 20 scripted requests on fixture projects produce valid plans in at least 90% of cases on the reference model.
- Every applied plan undoes to a byte-identical document.
- Destructive steps always ask.

**Tests**
- Mock-provider snapshot tests (deterministic).
- Validator unit tests (unknown action, bad args, unavailable `when`, risk).
- An e2e "ask → preview → apply → undo".
- An evaluation set run nightly against the real provider (not in `make check`).

---

## 2. Creative DNA · M12 (detailed in `CREATIVE_DNA_SPEC.md`)

**User stories**
- Save my look (palette, fonts, LUT, caption style, motion presets, cut rhythm, loudness) as a profile.
- Apply it to a new project in one click.
- Keep several profiles (one per client).

**Key requirements**
- `creative_profiles` table plus a `CreativeProfile` schema.
- Extract a draft profile from an existing project.
- Apply through registered actions (`dna.apply`, `dna.applyCaptionStyle`, `dna.applyLook`…) that emit ops. Preview before apply.
- The AI planner receives the active profile as context.

**Acceptance:** applying a profile to a template project changes only the declared properties, is one undo step, and re-applying is idempotent (no extra ops).

---

## 3. Content Factory (connected variants) · M14 (detailed in `CONTENT_FACTORY_SPEC.md`)

**User stories**
- From my 16:9 master, generate 9:16, 1:1 and 4:5 versions that follow the speaker, move captions into safe areas, and stay linked.
- When I fix a typo in the master, the variants update, but my manual reframe in the 9:16 version stays.

**Key requirements**
- A variant is a **composition in the same project** with `variantOf: { compositionId, aspect }` and an `overrides` set (property paths edited by the user).
- **Sync:** apply master ops to variants except overridden paths, with a preview of the conflicts.
- **Reframe:** keyframed transform from subject-tracking analysis, with spring smoothing (SPEC §10.2).
- **Batch export** through the existing exports API, one job per variant.

**Acceptance:** a 60 s talking-head master produces 3 variants with the subject kept in the safe area in at least 95% of frames. A master edit propagates, overridden properties are untouched, and the whole operation is one undo step.

---

## 4. Project Intelligence (QC) · M15

**User stories**
- Before export, show me problems: silent gaps, loudness off target, captions outside safe areas or overlapping faces, missing fonts or media, black frames, jump cuts, inconsistent colour between shots.

**Functional**
- **Deterministic checks first:**
  - from the schema and engine: missing assets, offline fonts, clips beyond the composition, transitions not adjacent (existing op rule), and engine diagnostics;
  - audio: loudness target (existing measurement) and clipping;
  - timeline: gaps, overlaps, captions outside safe area, text below a minimum size;
  - export: resolution or fps mismatches and duration limits (GIF ≤ 15 s).
- **Analysis-based checks:** shot colour mismatch (Lab statistics, M10), blur and shake (OpenCV metrics), faces covered by captions.
- **Model recommendations (optional):** pacing and hook strength, always labelled as suggestions.
- Each finding has severity, location (composition, clip, time), an explanation, and **a fix as an action or plan**.

**UI:** a "Check project" panel and a pre-export gate (warn, never block, except on hard errors). Clicking a finding jumps to it.

**Technical:** check functions live in `packages/ops`-style pure TypeScript (`packages/quality`, new, pure) so they run in the browser instantly and in CI on fixtures. Analysis-based checks read cached analysis.

**Acceptance:** fixture projects with seeded faults are each detected, with no false positives on clean fixtures. Each fix action resolves its finding.

**Tests:** a unit test per check, a fixture corpus, and e2e for the pre-export gate.

---

## 5. Intelligent Asset Library · M10 (text search) → M16 (semantic)

**User stories**
- Search "laptop on a desk", "beach walk", or "where I talk about pricing", and get assets **with timestamps**.

**Functional**
- **M10:** Postgres full-text search over transcript segments and analysis labels (shot descriptions are not required).
- **M16:** pgvector embeddings for transcript chunks (text model) and sampled frames (image–text model), with hybrid ranking (FTS + vector). Results are `{assetId, tStartUs, tEndUs, snippet, thumbnail}`. "Add to timeline at playhead" uses the existing `timeline.addAssetAtPlayhead` action with in/out points.

**Non-functional:** indexing runs in the `ai` worker queue after the media pipeline. Search returns in under 300 ms at p95 for libraries up to 10k assets per user.

**Data model:**
- `asset_segments` (asset_id, kind, t_start_us, t_end_us, text, tsv)
- `asset_embeddings` (segment_id, model, vector)

**Security:** all queries are scoped by `owner_id`. Embeddings are never shared across tenants.

**Acceptance:** on a labelled fixture library, top-5 recall ≥ 0.8 for transcript queries and ≥ 0.6 for visual queries (M16).

---

## 6. AI Storyboard · later (P3)

**User stories:** give an idea and duration, get a scene list (shots, on-screen text, suggested assets from my library, music mood) that becomes a rough timeline using a template.

**Design:** the planner produces a `Storyboard` (scenes with intent, duration, text and asset queries). A deterministic compiler maps it to template slots (`packages/templates` slot APIs: `replaceMediaOps`, `setTextOps`) and placeholder clips. No generated pixels in v1.

**Dependencies:** Creative Director, asset search, templates.

**Acceptance:** a 30 s storyboard compiles to a valid project with placeholders. Every scene is editable and the whole thing is one undo step.

---

## 7. Reusable Workflows · later (P3)

**User stories:** "Every podcast episode: remove silences, add captions in DNA style, make a 9:16 variant, export both."

**Design:**
- A workflow is a saved, parameterised list of **action calls and tool calls** (the same EditPlan format), stored per user.
- Running it produces a plan that goes through the normal validator, preview and approval path.
- There is no unattended mutation in v1.
- Batch over several projects comes later and requires server-side headless execution (see AI_ARCHITECTURE §8).

**Acceptance:** a recorded workflow replays to the same document on the same input (determinism).

---

## 8. Creative Versioning · M17

**What exists:** the `project_snapshots` table (version, label, doc) plus `GET/POST /api/projects/{id}/snapshots`, and optimistic concurrency on `PUT /api/projects/{id}` (412/428).

**Additions:**
- Named versions with a thumbnail.
- Restore as a new version (never destructive).
- A "compare" summary (op-level diff: clips added/removed/changed per composition).
- Automatic snapshots before every AI apply and before variant sync.
- Retention limits per plan.

**Acceptance:** restoring any version reproduces the stored document exactly. Pre-AI snapshots are created automatically and pruned per plan limits.

---

## 9. Freemium Billing · B1 (detailed in `FREEMIUM_MODEL.md`)

**User stories:** upgrade, see remaining credits, see what an AI action will cost before running it, and get a receipt.

**Functional**
- Plans and entitlements.
- Payment provider checkout and webhooks.
- An **append-only `credit_ledger`**: grants, purchases, debits and refunds, each with idempotency keys.
- Pre-flight cost estimates and debit on completion.
- Storage quotas.

**Non-functional:** ledger writes are transactional, webhooks are idempotent, and nothing double-charges on retries.

**Security:** card data never touches our servers (hosted checkout). Webhook signatures are verified.

**Acceptance:** replaying any webhook N times yields one state change. The balance equals the ledger sum. A failed AI run refunds its hold.
