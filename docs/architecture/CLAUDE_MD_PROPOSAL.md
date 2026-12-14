# Proposed changes to `CLAUDE.md` (not applied, needs owner approval)

The existing `CLAUDE.md` is good and stays. Its 11 architecture rules are kept verbatim. Below are **additions and three edits**, shown as a diff.

## Edits
```diff
 ## Every session
-- Start by reading PROGRESS.md (Current focus, Known gaps) and the relevant SPEC.md sections before doing anything.
+- Start by reading PROGRESS.md (Current focus, Known gaps) and the relevant SPEC.md sections before doing anything.
+- For work on a strategy pillar, also read the matching doc: docs/product/PRODUCT_REQUIREMENTS.md,
+  docs/architecture/{TARGET_ARCHITECTURE,AI_ARCHITECTURE,CREATIVE_DNA_SPEC,CONTENT_FACTORY_SPEC}.md,
+  and docs/roadmap/MASTER_ROADMAP.md for milestone scope.

 ## How to work
-- One milestone (SPEC §13) at a time. ...
+- One milestone (docs/roadmap/MASTER_ROADMAP.md, once approved; SPEC §13 until then) at a time. ...

 ## Conventions
-- Shaders in `packages/effects/<effect>/*.glsl`; LLM prompts in `services/worker/ai/prompts/` (versioned files).
+- Shaders in `packages/effects/<effect>/*.glsl`; LLM prompts in `services/ai/prompts/<tool>/<version>.md` (versioned files).
```

## Additions
```markdown
## Scope and change discipline
- Never implement features outside the requested milestone or task. If you notice one, note it in PROGRESS.md "Known gaps" or suggest it; don't build it.
- No new dependency (npm, Python, Docker image, AI model) without approval in the plan; record its licence (code + weights) in PROGRESS.md.
- Respect existing decisions in PROGRESS.md "Decisions". To change one, propose it with reasons; don't silently diverge.
- Prefer extending existing modules (actions, ops, schema, services/core, services/ai) over new packages or services. A new deployment needs a written justification.

## Compatibility
- Schema changes need a migration in `packages/schema/src/migrations.ts` and a test loading old documents.
- Database changes go through Alembic; never edit an applied migration.
- Keep generated artefacts in sync: `make gen-schema`, `make gen-openapi`, `gen:actions` (drift-checked).
- Users must always be able to open and export their projects; never gate access to existing work behind billing.

## Actions and AI
- Every action declares `risk` ("safe" | "structural" | "destructive") and `aiExposed`.
- AI plans run only through ActionRegistry validation → preview → approval → one batch op. No AI code may call applyOp/dispatch directly or touch engine/WebGL state.
- Provider keys never reach the browser. Every AI run is metered and logged (ai_runs + meta.aiRuns).
- Tests for AI use the mock provider; `make check` must not call the network.

## Tests
- Every milestone ships with its tests and acceptance criteria (docs/quality/ACCEPTANCE_CRITERIA.md). Bugs: failing test first.

## Services
- Do not start, stop or rebuild Docker services, or start dev servers, unless the user asks for it in this session.
- Never stage or commit unless asked; the owner commits.
```

## Conflict that needs an explicit decision
The owner's standing instruction in this workspace has been **"features first, tests after all milestones"** (and Claude must not run tests). The additions above make tests part of every milestone again, as SPEC §13 and the original CLAUDE.md require. **Recommendation:** adopt it from Phase 0 onwards. The AI milestones (M10+) can't be built safely on unverified foundations.
