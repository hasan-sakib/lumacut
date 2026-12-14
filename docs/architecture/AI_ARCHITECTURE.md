# Lumacut — AI Architecture

Status: proposal, 2026-12-14. This implements SPEC §10 and CLAUDE.md rule 10 ("AI never mutates projects directly… LLMs decide *what*; deterministic code computes timings and keyframes").

## 1. Execution pipeline

```
User instruction
 → Intent interpretation      (gateway, planner prompt)
 → Project context            (context builder: compact summary + analysis + profile)
 → Structured plan            (EditPlan JSON, provider structured output)
 → Schema validation          (server: actions.json manifest; client: Zod via ActionRegistry)
 → Permission + risk check    (risk class, entitlement/credits, when())
 → Preview                    (apply to project copy: existing previewOps/setPreviewProject)
 → User approval              (per-step toggles; destructive steps confirmed)
 → Registered actions         (ActionRegistry.execute → ops)
 → Transactional execution    (one `batch` op = one undo step)
 → Operation history          (undo stack + meta.aiRuns + ai_runs table)
```

```mermaid
sequenceDiagram
  participant U as User
  participant W as Web (executor)
  participant A as API /api/ai/plans
  participant G as AI Gateway
  participant M as Model provider
  U->>W: "tighten pauses, add captions"
  W->>W: build client context (selection, comp, playhead)
  W->>A: POST plan request (SSE)
  A->>A: credits hold, rate limit
  A->>G: plan(intent, server context, manifest subset)
  G->>M: structured-output call
  M-->>G: EditPlan JSON
  G->>G: validate vs manifest (+1 repair attempt)
  G-->>A: plan + usage
  A-->>W: SSE plan, cost
  W->>W: Zod validate · when() · risk
  W->>W: preview on copy
  U->>W: approve (steps)
  W->>W: execute actions → one batch op
  W->>A: outcome(applied steps)
  A->>A: settle credits, ai_runs row
```

## 2. Components

| Component | Where | Responsibility |
|---|---|---|
| **AI Gateway** | `services/ai/gateway` | Provider adapters behind `LLMProvider` (SPEC §10.5: Anthropic, OpenAI-compatible, Ollama for local dev, plus a **mock**). Structured output, timeouts, retries with jitter, model routing per tool, token and cost accounting, kill switches. |
| **Orchestrator** | `services/ai/planner/orchestrator.py` | Classifies intent (question / edit / tool), picks the prompt version and tool subset, runs the plan → validate → repair loop. |
| **Context Builder** | server `services/ai/context`, client `apps/web/src/ai/context.ts` | Compact, token-budgeted project summary: compositions, tracks, clip list with times, text content, effects and looks, selection and playhead, plus per-asset analysis digests (transcript excerpt near the playhead, shot list, silence spans) and the active Creative DNA profile. Deterministic; a snapshot-tested format. |
| **Planner** | `services/ai/planner` | Prompt (versioned file) plus manifest subset → `EditPlan`. Never sees secrets or other tenants. |
| **Plan Validator** | server (manifest JSON Schema) **and** client (Zod) | Unknown action → reject. Args invalid → reject with the path. `aiExposed=false` → reject. Risk → flag. Duplicate step ids → reject. Plan size limit. |
| **Deterministic tools/compilers** | TypeScript in `apps/web/src/ai/tools` (and `packages/ops` helpers) | `captions.fromTranscript`, `silence.remove`, `autoEdit.compile` (cuts snapped to words/beats, motion, transitions, ducking), `reframe.compile`. They emit action calls or ops; the model only chooses parameters and segments. |
| **Executor** | `apps/web/src/ai/executePlan.ts` | Resolves each step through `ActionRegistry.execute` on a context derived from a *preview project copy*, accumulates ops, renders the preview, and on approval dispatches a single `batch` with label "AI: …" and `coalesceKey`. |
| **Creative Memory** | `creative_profiles` (see `CREATIVE_DNA_SPEC.md`) | Supplies style constraints to the context and the compilers. |
| **Evaluation harness** | `services/ai/evals` + `apps/web/src/ai/__fixtures__` | See §7. |

## 3. EditPlan schema (to add to `packages/schema`)
```ts
EditPlan {
  id: Id, intent: "edit" | "question" | "tool",
  summary: string,                    // shown to user
  steps: PlanStep[],                  // ≤ 50 in v1
  answer?: string,                    // for questions / not-possible
  spotlight?: { actionId: string },   // "show me"
}
PlanStep {
  id: Id, kind: "action" | "tool",
  actionId?: string, toolId?: string,
  args: unknown,                      // validated per action/tool schema
  rationale: string,
  dependsOn?: Id[],
}
```
The server Pydantic model is generated (`make gen-schema`). The plan hash (`sha256` of canonical JSON) gives **idempotency**: re-submitting an outcome for the same run and hash is a no-op, and the executor refuses to apply the same run twice.

## 4. Action contract additions (`packages/actions`)
- `risk: "safe" | "structural" | "destructive"` (default `"safe"`).
  - Destructive covers deleting clips, tracks, compositions or assets, ripple deletes over N seconds, `canvas.*` crops, and project-wide resets.
- `aiExposed: boolean` (default `true`). False for UI-only actions: panel resize, tour, theme, workspace switching, export downloads.
- **Phase 0 bug fix** (prerequisite): `ActionRegistry.execute` must parse `args ?? {}` for object schemas, and `runFromUi` must surface errors as a notice. Today, buttons for all-optional actions silently fail. The AI would hit the same bug whenever a model omits empty args.
- **Manifest generation:** `pnpm --filter @lumacut/web gen:actions` writes `generated/actions.json` using the existing `ActionRegistry.toToolList()` (`packages/actions/src/registry.ts`, which already exports id, title, description, keywords, category, shortcut and args JSON Schema), extended with `risk` and `aiExposed`. Registration is import-side-effect based, so the script imports the same action modules as `apps/web/src/editor/useEditingHost.ts`. A drift check goes in `make check`.

## 5. Transactions, rollback, idempotency
- **Atomicity:** all approved steps' ops go into one `batch` op through `projectStore.dispatch`. If any step throws during execution, nothing is dispatched: the preview copy is discarded and the error is shown per step.
- **Rollback:** the batch's inverse is the existing undo. A `pre_ai` snapshot is also written (versioning) for plans flagged structural or destructive.
- **Compensation for assets:** generative tools create *new* assets (originals untouched). Discarding a run deletes its unreferenced new assets after a grace period.
- **Concurrency:** the plan carries `baseVersion` (the project document version). If the document changed since planning, the executor re-validates; if any step's target clip or track has gone, those steps are disabled.

## 6. Metering and cost control
1. **Pre-flight:** estimate tokens from context size and the tool table, then place a credit **hold** (`credit_ledger` hold row, idempotency key = run id).
2. **Settle:** after the provider responds, debit the actual cost and release the remainder. On provider failure, release everything.
3. Analysis jobs debit per media minute when enqueued; the cost is shown on the upload card.
4. **Global safety:** per-provider daily budget, per-user daily cap, and a circuit breaker on error rates.

## 7. Evaluation framework
- **Offline, deterministic (in `make check`):**
  - mock provider returning recorded plans;
  - snapshot tests of the context builder output on fixture projects;
  - validator unit tests;
  - compiler tests (captions timing ±1 frame against word timings, silence removal keeps speech).
- **Model evals (nightly / manual, not in `make check`):**
  - a scripted request set (≥ 50) over fixture projects;
  - metrics: plan-validity rate, step precision against a reference plan, applied-and-kept rate (human-rated), cost per request, latency p95;
  - results stored as JSON under `services/ai/evals/results/` (git-ignored), with a summary in PROGRESS.
- **Analysis accuracy** (SPEC §13 M10): transcript timing ±100 ms, shot cuts F1 on labelled fixtures. This needs **licensed speech and talking-head samples**, a known gap.
- **Regression gate:** a prompt or model change ships only if validity and precision don't drop more than 2 points.

## 8. Server-side headless execution (deferred)
Workflows over many projects and batch variant generation need actions to run without a browser tab. Options, to decide later:
- **(a)** Run the actions bundle in Node with a stubbed `EditingServices`. Actions are mostly pure over the document, but some use DOM or engine services.
- **(b)** Drive `apps/render-page`-style headless Chromium, as server export already does.

Recommendation: (a) for pure actions, tagging actions `headless: true`. Do not build this before M14.

## 9. Model independence
All provider specifics stay in adapters. Prompts are versioned files (`services/ai/prompts/<tool>/<version>.md`). Tool and model routing is configured by environment and settings. Every run records `provider`, `model` and `promptVersion` (already in `AiRunRecord`).

## 10. Failure handling summary
| Failure | Behaviour |
|---|---|
| Provider timeout or 5xx | 1 retry (jittered), then a user message; hold released |
| Invalid plan JSON | 1 repair call with validation errors; then show the valid subset with the invalid steps greyed out |
| Step invalid at execution (stale doc) | Step disabled, reason shown; the others can still apply |
| Insufficient credits | Blocked before the call, with an upsell |
| Analysis missing | Planner told "transcript unavailable"; tools needing it are disabled with a "run analysis" action |
