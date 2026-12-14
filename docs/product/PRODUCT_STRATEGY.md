# Lumacut — Product Strategy

Status: **proposal, 2026-12-14.** It complements `SPEC.md`, which remains the authoritative build specification until the edits proposed in `docs/architecture/SPEC_CHANGES_PROPOSAL.md` are approved.

## 1. Positioning

> Lumacut is the AI creative studio that turns ideas and raw media into professional, editable, multi-platform content without forcing creators to sacrifice creative control.

- **Category:** AI-native creative production studio. It is browser-based and has one engine for video, motion graphics and photo.
- **Primary audience:** individual content creators: short-form social, YouTube, podcasters, and small brands run by one person.
- **Secondary audience:** freelancers and small creative teams (2–10 people) who deliver to clients.
- **Business model:** freemium SaaS with subscription tiers plus AI usage credits (`FREEMIUM_MODEL.md`).
- **Market:** global from day one.
  - The UI is English first, with localisation in mind.
  - Captions are multilingual; Bangla filler words are already planned in SPEC §10.1.

### Core philosophy
**AI does repetitive work; humans make creative decisions.** Every AI result:
- is ordinary, editable project content (ops on the document, never baked pixels; generative tools output a *new* asset);
- is previewed before it applies;
- can be undone in one step.

This is already a non-negotiable principle in `SPEC.md §1` and `CLAUDE.md` rule 10. The strategy builds on it rather than replacing it.

## 2. What Lumacut already is (verified, see `docs/roadmap/IMPLEMENTATION_STATUS.md`)

A working browser studio with:
- a shared WebGL2 engine (`packages/engine`);
- one project schema (`packages/schema`);
- one undoable edit path (`packages/ops`);
- about 180 registered actions (`packages/actions` + `apps/web/src/actions`) that drive every menu, shortcut and the command palette;
- video, motion and photo workspaces, 40 effects and 14 transitions, 20 built-in looks plus `.cube` import, 20 templates, an audio mixer, and browser and server export.

The backend is FastAPI with Postgres, Valkey/RQ and SeaweedFS.

**There is no AI code yet**, but the schema and the action registry were designed for it: `AiRunRecord`, `source: "ai"` and `aiRunId` on clips and assets, and the action → JSON Schema tool export.

The honest caveat: **milestones M4–M9 (most of the editor) are built but untested.** A strategy that piles AI onto an unverified editor will fail on trust. Stabilisation is therefore Phase 0, not optional.

## 3. The five pillars

| # | Pillar | One-line promise | Why it's credible on this codebase |
|---|---|---|---|
| A | **Creative Director AI** | "Tell it what you want; see the edit; approve it; undo it." | The action registry is already the single, typed, AI-exposable command surface, and ops already give exact undo. |
| B | **Creative DNA** | "Your look, captions, rhythm and brand, applied everywhere in one click." | Colour (LUTs, grading), text styles, templates, motion presets and loudness targets already exist as data; DNA is a saved bundle applied through actions. |
| C | **One Project → Every Platform** | "Edit once; get connected 16:9, 9:16, 1:1 and 4:5 versions that respect your manual tweaks." | A project already holds many compositions, and nested composition clips exist; variants are compositions linked to a master. |
| D | **Project Intelligence & QC** | "Catch the mistakes before your audience does." | The engine already produces diagnostics (render errors, audio diagnostics), loudness measurement exists, and export validates settings. |
| E | **Intelligent Asset Library** | "Find the moment, not the file." | The asset pipeline, renditions and SSE events exist; analysis and indexing are the missing layer (M10). |

## 4. Capability prioritisation

Scored on user value, technical dependency, running cost and build complexity, each 1 (low) to 5 (high). Higher priority means do it sooner.

| Capability | Value | Depends on | Cost to run | Complexity | Priority |
|---|---|---|---|---|---|
| Stabilise the existing editor (Phase 0) | 5 | — | 1 | 3 | **P0** |
| Media understanding (transcript, shots, silence) | 5 | P0 | 3 | 3 | **P1** |
| Creative Director v1 (Ask + preview/apply) | 5 | media understanding, gateway | 3 | 4 | **P1** |
| Auto-captions and silence/filler removal | 5 | media understanding | 2 | 2 | **P1** |
| Freemium billing and credit ledger | 5 (business) | AI gateway (metering) | 1 | 3 | **P1**, before charging |
| Creative DNA v1 | 4 | actions, P0 | 1 | 3 | P2 |
| Auto-edit agent | 4 | Creative Director, analysis | 3 | 4 | P2 |
| Content Factory (connected variants, reframe) | 5 | analysis (subjects), DNA (caption styles) | 2 | 5 | P2 |
| Project Intelligence / QC | 4 | analysis | 1–2 | 3 | P2 |
| Multilingual captions and translation | 4 | captions | 2 | 2 | P2 |
| Semantic asset search | 3 | analysis, pgvector | 2 | 3 | P3 |
| Creative versioning (named versions, compare) | 3 | `project_snapshots` exists | 1 | 2 | P3 |
| Client review links | 3 | versioning, sharing auth | 1 | 3 | P3 |
| AI storyboard | 3 | Creative Director, templates | 2 | 3 | P3 |
| Reusable workflows / automation | 3 | Creative Director, actions | 1 | 3 | P3 |
| Real-time collaboration | 2 for the primary audience | CRDT/locking, sharing | 2 | 5 | Later (SPEC v2) |
| Creator marketplace | 2 early, 4 at scale | payments, moderation, templates | 2 | 5 | Later |

**Rule:** ship a small, coherent product to real users before widening. The first public beta is *editor + captions/silence removal + Ask + billing*, not all five pillars.

## 5. Non-goals (for now)
- Generative video or text-to-video. It is expensive, the space is crowded, and it is outside our wedge.
- Becoming a stock media library.
- Mobile apps (SPEC v2). Desktop Chrome and Edge only, per SPEC §2.
- Plugin SDK or marketplace before there is a user base.
- Any AI path that mutates a project without preview and approval.

## 6. Success metrics (beta)
- **Activation:** first export within the first session; median time from upload to first export.
- **AI usefulness:**
  - share of AI runs applied rather than discarded;
  - one-step undo rate after apply (high means poor proposals);
  - plan-validity rate (plans that pass validation first time).
- **Retention:** 4-week retention among creators who used an AI feature, versus those who didn't.
- **Unit economics:** AI cost per active user stays below the plan's credit revenue (see `FREEMIUM_MODEL.md`).
- **Quality:** crash-free sessions, export success rate, and browser/server export parity (SSIM ≥ 0.98, SPEC §11).

## 7. Related documents
`COMPETITIVE_DIFFERENTIATION.md` · `PRODUCT_REQUIREMENTS.md` · `FREEMIUM_MODEL.md` · `../architecture/TARGET_ARCHITECTURE.md` · `../architecture/AI_ARCHITECTURE.md` · `../roadmap/MASTER_ROADMAP.md`
