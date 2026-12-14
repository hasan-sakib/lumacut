# Lumacut — Target Architecture

Status: proposal, 2026-12-14.

Principle: **evolve the working system; don't rebuild it.** Every new component below states what it reuses.

## 1. Current architecture (verified)

```mermaid
flowchart LR
  subgraph Browser["Browser (apps/web)"]
    UI[React UI · Zustand stores]
    REG[Action Registry ~180 actions]
    OPS[packages/ops applyOp + inverse]
    ENG[packages/engine WebGL2 + WebCodecs + WebAudio]
    UI --> REG --> OPS
    OPS --> ENG
  end
  subgraph API["services/api (FastAPI)"]
    R[auth · assets · uploads · projects · snapshots · exports · templates · SSE]
  end
  subgraph Worker["services/worker (RQ)"]
    MP[media pipeline: probe · proxy · thumbs · waveform · image · LUT]
    EX[server export: Playwright + render-page + FFmpeg]
  end
  CORE[(services/core: DB models · storage · events)]
  PG[(Postgres 18)]
  VK[(Valkey)]
  S3[(SeaweedFS S3)]
  Browser -- REST/SSE --> API
  Browser -- presigned multipart --> S3
  API --> PG & VK & S3
  Worker --> PG & VK & S3
  API -.uses.- CORE
  Worker -.uses.- CORE
```

**Key facts:**
- **Packages:** `schema` (Zod is the source of truth, generated to JSON Schema and Pydantic), `ops`, `actions`, `engine`, `effects`, `templates`. There is no `ui-kit`.
- **Database:** `users`, `refresh_tokens`, `assets`, `projects` (document JSONB plus `version`), `exports`, `templates`, `project_snapshots`.
- **Auth:** argon2 passwords, JWT access tokens and rotating refresh tokens (`services/api/lumacut_api/auth`).
- **Concurrency:** `PUT /api/projects/{id}` uses optimistic concurrency (412/428).
- **Deployment:** `infra/docker-compose.yml`, which is dev-grade (see PROGRESS Known gaps).

## 2. Target architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (apps/web)"]
    UI[UI]
    REG[Action Registry + risk/aiExposed]
    EXE[AI Plan Executor: validate · preview · batch apply]
    QC[packages/quality pure checks]
    OPS[ops] --> ENG[engine]
    UI --> REG --> OPS
    EXE --> REG
    QC --> UI
  end
  subgraph API["services/api"]
    R[existing routes]
    AIR[ai routes: plans · runs · search]
    BIL[billing: plans · webhooks · credits]
    DNA[creative profiles]
    VAR[variants metadata]
  end
  subgraph AILIB["services/ai (library)"]
    GW[AI Gateway: providers · routing · retries · metering]
    CB[Context Builder]
    PL[Planner + Validator]
    IDX[Indexer: FTS / embeddings]
  end
  subgraph W1["worker (queue: media, export)"]
    MP[media pipeline] 
    EX[server export]
  end
  subgraph W2["worker-ai (same image, queue: ai)"]
    AN[analysis: transcript · VAD · shots · faces · colour · beats]
    EMB[embeddings]
  end
  PG[(Postgres + pgvector)]
  VK[(Valkey)]
  S3[(S3 storage)]
  LLM[[LLM / model providers]]
  PAY[[Payment provider]]
  API -.imports.- AILIB
  W2 -.imports.- AILIB
  AILIB --> LLM
  BIL --> PAY
  API & W1 & W2 --> PG & VK & S3
  MP -- enqueue on ready --> AN
```

## 3. Boundaries: modules versus deployments

| Component | Form | Lives in | Why not separate | Reuses |
|---|---|---|---|---|
| AI Gateway | library module | `services/ai/gateway` | Same process as its callers; no network hop needed | `services/core` settings/logging |
| AI Orchestrator / Planner / Validator | library module | `services/ai/planner` | Stateless request work | actions manifest, `packages/schema` JSON Schema |
| Project Context Builder | library (Python) **and** TS twin for the client summary | `services/ai/context`, `apps/web/src/ai/context.ts` | — | the project document, analysis |
| Creative Memory (DNA) | API module + table | `services/api` `routes/profiles.py` | CRUD only | schema, actions |
| Media Intelligence | **separate worker deployment** (same image, `ai` queue) | `services/worker/lumacut_worker/ai/` | Heavy CPU/GPU; must scale independently and not block media ingest | RQ, storage, pipeline probe |
| Semantic Search | API module + Postgres extension | `services/ai/index`, `routes/search.py` | pgvector keeps data local and transactional | Postgres |
| Project Versioning | API module (extend) | `projects_service.py`, `project_snapshots` | Already exists | snapshots table |
| Variant Manager | **client-side ops + schema**, with small API metadata | `packages/schema`, `packages/ops`, `apps/web/src/variants` | Variants are compositions in one document | compositions, nested clips |
| Quality Analysis | pure TS package (deterministic) plus analysis reads | `packages/quality` (new) | Must run instantly in the browser and in CI | schema, engine diagnostics |
| Billing / credits | API module | `services/api/lumacut_api/billing` | Low volume, needs DB transactions with AI runs | Postgres |

**Only one new deployment** (`worker-ai`). A separate AI service should be reconsidered only if model hosting (self-hosted GPU inference) or a different language runtime is required.

## 4. New packages
- **`services/ai`** (Python, uv workspace member like `services/core`): `gateway/`, `context/`, `planner/`, `prompts/` (versioned files, as required by CLAUDE.md conventions; the CLAUDE.md path `services/worker/ai/prompts/` should move here, see the CLAUDE.md proposal), `index/`, `evals/`.
- **`packages/quality`** (TS, pure): QC checks over the schema.
- **Schema additions** (`packages/schema`, then `make gen-schema`): `Analysis`, `EditPlan`, `CreativeProfile`, `VariantInfo` on `Composition`, an `Overrides` map, and a `Storyboard` (later).
- **Build artifact:** `packages/actions` gains a script that emits `generated/actions.json` (id, title, description, args JSON Schema, risk, aiExposed), with a drift check in `make check` like `schema-drift`.

## 5. Data model changes (Alembic migrations)

| Table | Purpose | Key columns |
|---|---|---|
| `asset_analysis` | cached per asset and analyser version | asset_id, kind (`transcript`, `vad`, `shots`, `faces`, `colour`, `beats`, `quality`), version, status, data JSONB, content_hash |
| `asset_segments` | searchable units | asset_id, kind, t_start_us, t_end_us, text, tsv (tsvector, GIN index) |
| `asset_embeddings` | semantic vectors (M16) | segment_id, model, dim, vector (pgvector, HNSW index) |
| `ai_runs` | audit and metering | id, owner_id, project_id, tool, provider, model, prompt_version, tokens_in, tokens_out, credits, status, plan JSONB, error, created_at |
| `creative_profiles` | DNA | id, owner_id, name, version, data JSONB, created_at, updated_at |
| `plans`, `subscriptions`, `credit_ledger`, `usage_storage` | billing | see FREEMIUM_MODEL §6 |
| `project_snapshots` (extend) | versioning | + `kind` (`manual`, `pre_ai`, `pre_sync`), `thumbnail_key`, `created_by` |
| `users` (extend) | accounts | + `email_verified_at`, `plan_id` (denormalised) |

Tenancy stays **per user** (`owner_id`). Teams later add `workspaces` and `workspace_members`, migrating `owner_id` to `workspace_id`. Design the new tables with an `owner_id` that can later be backfilled.

## 6. API contracts (new; REST + SSE, OpenAPI-generated types via `make gen-openapi`)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/assets/{id}/analysis` | analysis status and data by kind |
| POST | `/api/assets/{id}/analysis` | (re)request analysis; enqueues on `ai` |
| GET | `/api/search?q=&kind=` | FTS (M10) and hybrid (M16); results carry time ranges |
| POST | `/api/ai/plans` | SSE stream: `status`, `plan`, `cost`, `error`; body: request, project context summary, profile id |
| POST | `/api/ai/runs/{id}/outcome` | applied/discarded, applied step ids → settle credits |
| GET/POST/PUT/DELETE | `/api/profiles` | Creative DNA CRUD |
| GET | `/api/billing/me` | plan, balance, quotas |
| POST | `/api/billing/checkout` | returns a hosted checkout URL |
| POST | `/api/billing/webhook` | provider webhook (signature verified, idempotent) |
| GET/POST | `/api/projects/{id}/snapshots` | exists; add `kind`, restore-as-new |

SSE event types extend the existing stream (`asset`, `snapshot`, `export`) with `analysis` and `ai_run`. Note that the SSE payload types are hand-mirrored today (PROGRESS Known gaps). Add a schema for them.

## 7. Media processing
- **Unchanged:** the ingest pipeline (`services/worker/lumacut_worker/pipeline`).
- **New:** on `asset.ready`, enqueue `analysis` jobs on the `ai` queue, keyed by content hash so duplicates reuse results.
- **Analysers** (SPEC §10.1): faster-whisper (MIT), Silero VAD (MIT) or RMS, PySceneDetect (BSD-3), MediaPipe (Apache-2.0), librosa (ISC), OpenCV (Apache-2.0). **Verify every licence and model weight licence before adding** (CLAUDE.md rule 11).
- **Outputs:** JSON in `asset_analysis` plus searchable rows in `asset_segments`. Large artefacts (per-frame face tracks) go to S3, referenced by key.

## 8. Security
- **Tenancy:** every query is scoped by `owner_id` (existing pattern). Add tests that fail on any unscoped query in new modules.
- **Prompt-injection boundary:** transcripts, filenames and project text are *data*. The model's only output channel is EditPlan JSON, validated against the manifest; no tool can read other users' data; the server never executes model output, the browser executes validated actions.
- **Secrets:** provider keys live only in the API and worker environment, never in the browser. Use per-environment keys and a kill switch per provider.
- **Storage:** presigned URLs (existing). CORS origins must be pinned in production (PROGRESS Known gap).
- **Accounts:** add rate limiting, password reset and email verification before the public beta (M1 gaps).
- **Payments:** hosted checkout only; webhook signature verification.
- **Audit:** `ai_runs` stores plan JSON and outcome; structured logs (`services/core/logging.py`).

## 9. Performance budgets
- **Editor:** keep the SPEC §6 engine targets. AI preview reuses the copy-on-preview path; plans over 200 ops are previewed in summary first.
- **Context building:** under 50 ms client-side for a 30-minute project. The summary is capped by a token budget.
- **Analysis throughput:** at least real-time on CPU for transcription with `small`-class Whisper. GPU is optional and scales via `worker-ai` replicas.
- **Search:** p95 under 300 ms.

## 10. Deployment
- **Dev:** `docker compose` with services `postgres` (switch to `pgvector/pgvector:pg18` when M16 lands; **needs approval**), `valkey`, `seaweedfs`, `api`, `worker` (queues `media,export`), `export-worker`, **`worker-ai`** (new, queue `ai`), and `web`.
- **Production (not yet designed):**
  - managed Postgres with pgvector, managed Redis/Valkey, S3 or R2;
  - container hosting for the API and workers, autoscaling `worker-ai` on queue depth;
  - a CDN for the web app;
  - CI must exist first (Phase 0).
