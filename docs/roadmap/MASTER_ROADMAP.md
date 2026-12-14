# Lumacut — Master Roadmap

Status: **proposal, 2026-12-14.** Until approved, `SPEC.md §13` remains the authoritative milestone list (see `../architecture/SPEC_CHANGES_PROPOSAL.md`).

## Numbering and traceability
- **M0–M9** keep their numbers and history (PROGRESS.md).
- **Phase 0 (S1–S3)** is new. It is the test debt from M4–M9 plus the essential parts of the old **M13 Hardening**, pulled forward.
- **M10, M11 and M12** keep their SPEC meaning (analysis, AI tools, auto-edit + Ask), regrouped:
  - Ask moves into M11 with the plan/preview/apply infrastructure;
  - Creative DNA joins M12.
- **B1** (beta launch: accounts, quotas, billing) is new.
- **M13 Hardening** is **split:** essentials in Phase 0, the remainder (memory soak, unsupported-browser screen, README diagram) in **M13** before public launch.
- **M14 and later** are new.

Complexity: S (≤ 1 week), M (1–3 weeks), L (3–6 weeks), XL (> 6 weeks), for one engineer with Claude Code. These are rough estimates.

```mermaid
flowchart LR
  S1[S1 Bug fixes + CI] --> S2[S2 M4–M9 verification]
  S2 --> S3[S3 Export / persistence / perf]
  S3 --> M10[M10 AI foundation]
  M10 --> M11[M11 Creative Director v1]
  M11 --> M12[M12 Auto-edit + Creative DNA]
  M10 --> B1[B1 Beta: accounts + billing]
  M11 --> B1
  B1 --> M13[M13 Launch hardening]
  M12 --> M14[M14 Content Factory]
  M10 --> M15[M15 Project Intelligence]
  M10 --> M16[M16 Semantic library]
  M13 --> M17[M17 Versioning + review]
  M14 --> L[Later: storyboard · workflows · collab · marketplace]
```

---

## Phase 0: Stabilise

### S1: Bug fixes and CI (S–M)
- **Objectives:** make the existing editor trustworthy and checkable.
- **Deliverables:**
  - Fix `ActionRegistry.execute` optional-args parsing (`args ?? {}` for object schemas). Surface errors from `runFromUi` (`apps/web/src/editor/useEditingHost.ts`) as notices. A failing test first (CLAUDE.md bug rule).
  - Audit all ~180 actions: invoke each with no args where `when` passes, in a jsdom harness.
  - CI pipeline (GitHub Actions or equivalent; a git remote is needed) running `make check`.
  - Update the stale tests listed in PROGRESS: `colour.test.ts`, `editing.test.ts`, smoke/auth e2e, `project-assets.test.ts`, effect tests.
- **Dependencies:** none.
- **Risks:** the test debt may hide many failures. Timebox and triage.
- **Testing:** `make check` green locally and in CI.
- **Done when:** CI is green on main, and no action button silently fails.

### S2: Verify M4–M9 (L)
- **Objectives:** run the acceptance criteria of SPEC §13 M4–M9 and the PROGRESS "what to test" lists.
- **Deliverables:**
  - GPU compile of all 54 effect/transition shaders, plus mask, matte and accumulate shaders.
  - Golden tests (still-image test card) for every effect and transition.
  - Keyframe, preset and ops unit tests.
  - e2e for the M4, M5, M6, M7 and M9 acceptance scripts.
  - Filter-layer and LUT flows (post-M9 work).
- **Dependencies:** S1.
- **Risks:** shader typos; the `view` engine change (M6) can regress every render.
- **Done when:** every acceptance row for M4–M9 in `docs/quality/ACCEPTANCE_CRITERIA.md` passes. PROGRESS marks M4–M9 "verified".

### S3: Export, persistence, performance (M)
- **Deliverables:**
  - The `make parity` browser/server SSIM test (≥ 0.98).
  - Worker image build check.
  - Project save/reload round-trip fuzzing (schema migrations).
  - `make perf` for the SPEC §6 scenario.
  - A 1 h playback memory soak (from M13).
- **Done when:** parity, perf and soak pass; numbers are recorded in PROGRESS.

---

## M10: AI foundation (L)
- **Objectives:** media understanding plus the AI plumbing every later feature needs.
- **Deliverables:**
  - **Schemas:** `Analysis` in `packages/schema` (transcript with word timings, VAD/silence spans, shots, colour stats, beats, face tracks summary), then `make gen-schema`.
  - **Worker:** `worker-ai` deployment (same image, `ai` queue). Analysers: faster-whisper, VAD, PySceneDetect, colour stats; faces with MediaPipe (if the licence is OK). Content-hash caching.
  - **Database:** `asset_analysis`, `asset_segments` (FTS), `ai_runs`. Alembic migrations.
  - **API:** `GET/POST /api/assets/{id}/analysis`, `GET /api/search` (FTS), SSE `analysis` events.
  - **`services/ai`:** gateway with mock, Anthropic and OpenAI-compatible adapters; settings; metering hooks (credits stubbed to 0 until B1).
  - **Context builder:** Python and TS, snapshot tested.
  - **Actions manifest:** `generated/actions.json` with drift check; `risk` and `aiExposed` on actions.
  - **UI:** analysis status on asset cards; transcript viewer; library search.
- **Dependencies:** S1–S3. **Licensed speech fixtures** (known gap #35).
- **Risks:** Whisper CPU speed; model licences; sample footage.
- **Done when:** SPEC M10 criteria pass (transcript timing ±100 ms, shot cuts on fixtures), and FTS finds a spoken phrase with the right timestamp.

## M11: Creative Director v1 (L)
- **Deliverables:**
  - `EditPlan` schema.
  - `POST /api/ai/plans` (SSE) and the outcome endpoint.
  - Planner prompts (versioned).
  - Validator (server and client).
  - Executor with preview, per-step toggles and batch apply.
  - Ask panel and palette mode; "show me" spotlight.
  - Deterministic tools: **auto-captions from transcript**, **silence and filler removal** (ripple delete batch).
  - Evaluation harness (mock snapshot tests in `make check`, nightly model evals).
- **Dependencies:** M10.
- **Risks:** plan quality, latency, context size; destructive edits.
- **Done when:** the acceptance criteria for feature 1 and the SPEC M11 rows for captions and silence pass.

## M12: Auto-edit and Creative DNA v1 (L)
- **Deliverables:**
  - Auto-edit agent (SPEC §10.3) with EditPlan compilers (cuts snapped to words/beats, punch-ins, titles, transitions, ducking) and style presets.
  - Creative DNA: schema, table, API, `dna.*` actions, extraction, UI.
- **Dependencies:** M11.
- **Done when:** the SPEC M12 run (3-minute talking head → ~45 s styled reel) succeeds, and the DNA acceptance criteria pass.

## B1: Beta launch readiness (M)
- **Deliverables:**
  - Accounts: email verification, password reset, login rate limiting (M1 gaps).
  - Storage quotas.
  - Billing: `plans`, `subscriptions`, `credit_ledger`, webhooks, hosted checkout.
  - Credit holds and settlement in the gateway.
  - Pricing page on the landing site.
  - Terms and privacy pages.
- **Dependencies:** M10 gateway (metering), M11 (paid value). **Payment provider approval.**
- **Done when:** the billing acceptance criteria pass, and a test user upgrades, spends and sees the right balance.

## M13: Launch hardening (M)
- **Deliverables:**
  - Remaining SPEC M13: error, empty and loading states; unsupported-browser screen; README with architecture diagram.
  - Production deployment design (managed DB, storage, CDN, pinned CORS).
  - Monitoring and error reporting.
- **Done when:** SPEC M13 criteria pass, and there is a staging environment.

## M14: Content Factory (XL)
- Per `CONTENT_FACTORY_SPEC.md`: variant schema, `variant.*` actions, reframe compiler, layout rules, sync with overrides, batch export.
- **Dependencies:** M10 faces; M12 DNA captions.

## M15: Project Intelligence (M)
- `packages/quality` deterministic checks, the "Check project" panel and pre-export gate, analysis-based checks, then optional model suggestions.
- **Dependencies:** M10.

## M16: Semantic library (M)
- pgvector (Postgres image switch: **needs approval**), embeddings for transcript chunks and sampled frames, hybrid search, "add range to timeline".
- **Dependencies:** M10.

## M17: Versioning and client review (M)
- Snapshot `kind`, thumbnails, restore-as-new, compare summary, automatic `pre_ai` / `pre_sync` snapshots.
- Then **read-only review links** with timestamped comments (no real-time editing).

## Later (re-evaluate after beta data)
- AI Storyboard.
- Reusable workflows (needs headless execution, AI_ARCHITECTURE §8).
- Multilingual translation of captions.
- Generative tools from SPEC §10.2 (background/object removal, upscale, denoise), with licences verified.
- Real-time collaboration (SPEC v2).
- Creator marketplace (templates, LUTs, DNA packs), which needs moderation, payouts and tax.

## Scope discipline
The first public beta is **S1–S3, M10, M11 and B1** (with M13 essentials). Everything after is driven by beta data.
