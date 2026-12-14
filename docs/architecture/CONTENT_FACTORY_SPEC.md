# Content Factory (One Project → Every Platform) — Specification

Status: proposal, 2026-12-14. Milestone: **M14**. Depends on M10 (face/subject analysis), M12 (DNA caption style, optional), Phase 0, and versioning snapshots (`pre_sync`).

## 1. Goal
From one **master** composition, produce connected **variants** (16:9, 9:16, 1:1, 4:5) that:
- follow the subject;
- keep captions and text in safe areas;
- **receive later master edits**, without overwriting the user's manual changes to a variant.

## 2. Design decision: variants are compositions in the same project
The schema already supports **multiple compositions per project** and **nested `composition` clips** (precompose exists, M5). Making a variant a separate project would duplicate assets and break sync, so variants live in the same document.

```mermaid
flowchart TB
  P[Project]
  P --> M[Master comp 1920×1080]
  P --> V1[Variant 9:16 1080×1920]
  P --> V2[Variant 1:1 1080×1080]
  V1 -- "content track: nested clip → Master (reframe keyframes)" --> M
  V1 -- "overlay tracks: adapted captions/titles (linked copies)" --> M
```

Each variant composition has:
1. **A content track:** one nested `composition` clip referencing the master, with a **reframe** transform (scale and position keyframes from subject tracking). Picture edits in the master (cuts, colour, effects) propagate automatically through nesting, with no sync needed.
2. **Overlay tracks:** **linked copies** of the master's text, caption, logo and graphic clips, re-laid out for the aspect ratio. Nesting can't adapt text layout, which is why these are copies.

## 3. Schema additions (`packages/schema`)
```ts
Composition.variant?: {
  of: Id,                         // master composition id
  aspect: "16:9" | "9:16" | "1:1" | "4:5",
  syncedAtVersion: int,           // master revision last synced
}
Clip.link?: {
  sourceClipId: Id,               // the master clip this copy follows
  overrides: PropertyPath[],      // properties edited in the variant: never overwritten by sync
}
```
Master revision: `Composition.revision: int`, incremented by `applyOp` when an op touches that composition (a `packages/ops` change, with tests).

## 4. Operations and actions
| Action | Behaviour |
|---|---|
| `variant.create {aspect, reframe: "subject" \| "center" \| "manual"}` | Adds the composition, the content nested clip and reframe keyframes (compiler §5), and linked overlay copies laid out by rules (§6) |
| `variant.sync {variantId}` | Computes the diff of linked master clips since `syncedAtVersion`; for each changed property not in `overrides` emits `setProps` / add / remove ops; shows conflicts (overridden properties whose master value changed) in preview |
| `variant.syncAll` | Batch over all variants, one undo step |
| `variant.detachClip` | Removes `link` (the clip becomes independent) |
| `variant.resetOverride {clipId, path}` | Takes the master value again |
| `export.variants {ids, settings}` | One server or browser export per variant through the existing exports API |

**Override tracking:** any user op on a linked clip property in a variant adds that path to `link.overrides`. This is done in the action layer through a wrapper on property-setting actions, not in `applyOp`, which stays pure.

## 5. Reframe compiler (deterministic)
- **Input:** face/subject tracks from analysis (`asset_analysis.kind = "faces"`, smoothed boxes per frame, M10), mapped through the master timeline (clip in/out, speed) to master time.
- **Output:** position and scale keyframes on the nested clip at about 4 keys per second, spring-smoothed (SPEC §10.2), clamped so the frame is always covered (no letterbox unless `fit`).
- **Fallback:** if there are no subjects, centre crop; if there are several, frame the largest or the active speaker (later, with audio diarisation).

## 6. Layout adaptation rules (overlays)
- **Platform safe areas** for 9:16 (top ~14%, bottom ~20% reserved for platform UI; configurable presets).
- **Captions:** apply the DNA caption style if present; re-wrap to max characters per line for the width; position in the safe bottom band; avoid the face box from analysis.
- **Titles and logos:** anchor-preserving placement (corners stay in corners); scale by `min(wRatio, hRatio)`; never outside the safe area.
- Rules are pure functions (`packages/ops` or `apps/web/src/variants/layout.ts`) with snapshot tests.

## 7. UI
- **Variants strip** in the editor header: master plus variant tabs, each with an "out of date" badge when the master revision is newer than `syncedAtVersion`.
- **Sync preview:** a list of changes and a conflicts section (keep mine / take master per property).
- **Batch export dialog:** tick the variants, then one click.

## 8. API
No new tables: variants live in the project document. Exports reuse `POST /api/exports` (one per variant). Optionally `POST /api/exports/batch` as a thin wrapper.

## 9. Risks
- **Nested composition rendering cost:** the engine already supports nesting; measure perf for a 9:16 variant of a 1080p master (should be similar to the master).
- **Op-diff for sync:** needs a stable clip identity (`link.sourceClipId`) and property diffs. Keep v1 to text, caption, logo and graphic clips. Adding new master overlay clips in sync adds copies; removed master clips remove their unmodified copies.
- **Captions-over-faces** depends on face analysis quality.

## 10. Acceptance criteria (M14)
1. A 60 s talking-head 16:9 master yields 9:16, 1:1 and 4:5 variants. The subject box stays inside the frame in ≥ 95% of sampled frames, and captions stay inside the safe area in 100%.
2. Editing a caption in the master and syncing updates all variants except a caption overridden in one variant, which keeps its value and is listed as a conflict.
3. `variant.syncAll` is one undo step; undo restores the byte-identical document.
4. A batch export produces one file per variant, each passing the existing export checks.

## 11. Tests
- Reframe compiler unit tests (synthetic tracks → keyframes, coverage, smoothing).
- Layout rule snapshots per aspect.
- Sync diff and override tests in the ops/actions layer.
- An e2e variant flow.
- A perf scenario in `make perf`.
