# Lumacut — Implementation Status (by capability)

Snapshot: **2026-12-14**, from a read-only repository audit. `PROGRESS.md` remains the live log, with decisions, deviations, known gaps and licences; this file maps it onto the product strategy.

Legend: ✅ exists and verified · 🟡 exists, not verified (M4–M9) · 🔶 partial · ❌ missing

## Platform
| Capability | State | Where |
|---|---|---|
| Monorepo (pnpm + uv), `make check`, schema → JSON Schema → Pydantic | ✅ | `Makefile`, `packages/schema`, `scripts/` |
| Auth (argon2, JWT, rotating refresh) | ✅ | `services/api/lumacut_api/auth` |
| Email verification, password reset, rate limits | ❌ | PROGRESS Known gaps (M1) |
| Upload pipeline (multipart, proxy, thumbs, waveform, image, LUT) | ✅ | `services/api/.../routes/uploads.py`, `services/worker/lumacut_worker/pipeline` |
| Projects API with optimistic concurrency | ✅ | `routes/projects.py` (PUT 412/428) |
| Snapshots | 🔶 | `project_snapshots` table, `GET/POST /api/projects/{id}/snapshots`; no kinds, thumbnails or compare |
| Storage quotas | ❌ | — |
| CI | 🔶 | `.github/workflows/ci.yml` runs `make check` (added in S1, 2026-12-14; first run needs a push) |
| Production deployment | ❌ | dev compose only |

## Editor (one engine)
| Capability | State | Where |
|---|---|---|
| Engine core: decode, composite, nested, seek, audio sync | ✅ | `packages/engine` |
| Ops + undo/redo + autosave | ✅ | `packages/ops`, `apps/web/src/stores` |
| Action Registry (~180 actions), palette, shortcuts | ✅ registry / 🟡 many actions | `packages/actions`, `apps/web/src/actions` |
| Keyframes, graph editor, transitions (14), effects (40), colour, scopes, LUTs | 🟡 | M4 |
| Motion: shapes, pen, masks, mattes, animators, presets, motion blur | 🟡 | M5 |
| Photo workspace | 🟡 | M6 |
| Audio mixer, effects, loudness | 🟡 | M7 |
| Export: browser, server, image, GIF, audio | 🟡 | M8, `services/worker/lumacut_worker/export` |
| Simple mode, 20 templates, browser, workspaces, onboarding | 🟡 | M9, `packages/templates` |
| Filter layers, 20 grouped looks, user `.cube` cards | 🟡 | post-M9, `apps/web/src/editor/filter-layers.ts` |
| Landing page, start screen, branding | 🟡 | `apps/web/src/components/landing`, `.../home` |
| ~~Known bug: all-optional-args actions fail from buttons~~ | ✅ fixed in S1 | `invokeAction` (`packages/actions/src/registry.ts`), `ActionButton`, `EditingUi.notify`; guarded by `apps/web/src/actions/no-args.test.ts` |

## Strategy pillars
| Pillar / feature | What exists | What's missing | Next milestone |
|---|---|---|---|
| **A. Creative Director AI** | Typed actions with JSON Schema export (`toToolList`); ops batch and undo; preview-on-copy (`previewOps`, `setPreviewProject` in `ProjectPage.tsx`); `AiRunRecord` and `source`/`aiRunId` fields | Gateway, context builder, EditPlan schema, planner, validator, executor, Ask UI, `risk`/`aiExposed`, `ai_runs` table, evals | M10 → M11 |
| **B. Creative DNA** | All facet building blocks: LUTs/looks, text styles, presets, transitions, loudness, templates | Profile schema, table, API, `dna.*` actions, extraction, UI, override tracking | M12 |
| **C. Content Factory** | Multiple compositions per project, nested composition clips, precompose, exports API | Variant metadata, linked clips and overrides, reframe compiler, layout rules, sync, batch export UI, composition revision | M14 |
| **D. Project Intelligence** | Engine diagnostics, loudness measurement, op validation rules, export setting validation | `packages/quality`, checks, panel, pre-export gate, analysis-based checks | M15 |
| **E. Asset Library** | Asset list, kinds, renditions, SSE events | Analysis, segments, FTS, embeddings (pgvector), search UI | M10 (FTS) → M16 |
| Storyboard | Templates with slot APIs | Everything else | Later |
| Workflows | Action calls are serialisable | Storage, runner, headless execution | Later |
| Versioning | Snapshots table and API | Kinds, thumbnails, compare, automatic snapshots, retention | M17 |
| Billing | — | Everything | B1 |
| Multilingual captions | Caption clips and import | Transcription, translation | M10/M11, later |
| Collaboration / review | — | Everything | M17 (review links), later |
| Marketplace | Templates and LUTs as assets | Everything | Later |

## Biggest risks visible in the code today
1. **Unverified M4–M9:** about 54 shaders have never been GPU-compiled, and stale tests exist.
2. **No CI:** regressions go unnoticed.
3. **Single-owner tenancy:** teams and the marketplace will need a workspace migration. Design new tables for it.
4. **No speech fixtures:** M10 accuracy criteria can't be measured yet.
