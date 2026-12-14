# Proposed changes to `SPEC.md` (not applied, needs owner approval)

`SPEC.md` stays the authoritative build spec. These edits align it with the new product strategy without contradicting decisions already built. They are listed by section, with reasons.

## §1 Product vision
- **Add** the positioning line and the five pillars as a short paragraph linking to `docs/product/PRODUCT_STRATEGY.md`.
- **Keep** the three pillars (Power, Discoverability, AI assistance) and every non-negotiable principle unchanged.

## §2 Scope
- **v1 AI list:** move background/object removal, upscale and denoise (generative tools) from "v1 includes" to "after beta". *Reason:* licence verification and GPU cost; captions, silence removal, reframe and auto-edit deliver more creator value first.
- **Add to v1:** Creative DNA v1, the beta billing (credits, plans, quotas), and the Ask/plan/preview pipeline as the single AI execution path.
- **Add to v2:** Content Factory sync beyond overlays, semantic visual search, marketplace, workflows. *Keep* real-time collaboration in v2 (unchanged).

## §3 Architecture & repo layout
- Correct the stack table to what was built and recorded in PROGRESS Decisions: React 19 (not 18), Valkey (not Redis), SeaweedFS (not MinIO).
- **Add** `services/core` (exists) and **`services/ai`** (new library), the `worker-ai` deployment (same image, `ai` queue), and `packages/quality` (new, pure).
- **Remove** `packages/ui-kit` from the layout, or mark it "not created" (PROGRESS Known gaps).

## §4 Data model
- **Add** schemas: `Analysis`, `EditPlan`, `CreativeProfile`, `Composition.variant`, `Composition.revision`, `Clip.link`, `Clip.dnaOverrides`, `Project.meta.profileId/profileVersion`.

## §5.1 Action Registry
- **Add** `risk` and `aiExposed` fields, and the generated `actions.json` manifest.

## §8 Backend API
- **Add** the route groups `ai`, `search`, `profiles`, `billing`, and the analysis endpoints (see `TARGET_ARCHITECTURE §6`).

## §10 AI system
- **§10.4 Ask:** replace with the execution pipeline from `AI_ARCHITECTURE §1` (validate server and client, preview, approval, one batch op, metering).
- **§10.5 LLM layer:** move to `services/ai`; add metering and credits, a mock provider, and the eval harness.
- **Add §10.6** Creative DNA and **§10.7** Content Factory, both summarised with links to their specs.

## §13 Milestones
Replace the table with the one from `docs/roadmap/MASTER_ROADMAP.md`:
- keep M0–M9;
- insert Phase 0 S1–S3;
- regroup M10–M12;
- add B1;
- split M13;
- add M14–M17.

PROGRESS "Status" gets the new rows.
