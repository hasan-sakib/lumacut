# Creative DNA — Specification

Status: proposal, 2026-12-14. Milestone: **M12** (v1). Depends on Phase 0, the action contract additions (AI_ARCHITECTURE §4), and analysis (for rhythm extraction).

## 1. Purpose
A **Creative DNA profile** is a user's reusable creative identity:
- how their content looks: colour, type, logo;
- how it moves: motion presets, transitions;
- how it's cut: rhythm;
- how captions behave;
- how it sounds: loudness, music ducking.

Profiles are **data applied through registered actions**. There is no separate style engine, and every application is previewable and undoable.

## 2. What already exists to reuse
| DNA facet | Existing building block |
|---|---|
| Colour look | `ColorSettings` incl. `lut` (built-in looks `builtin:*`, user `.cube` assets), `color.applyLut` (adds a filter layer), grading ops |
| Typography | `TextData` styles on text and caption clips; fonts as assets (`AssetKind` `font`) |
| Logos / brand assets | assets (`image`), stickers/overlays (M9 simple actions) |
| Motion | `MOTION_PRESETS` (`packages/ops`), `preset.apply` |
| Transitions | `TRANSITIONS` (`packages/effects`), `transition.add` |
| Loudness | export loudness target (−14 / −23 LUFS), `audio.measureLoudness` |
| Captions | caption clips and caption import (M4) |
| Templates | `packages/templates` slot APIs (`setTextOps`, `setColorOps`, `replaceMediaOps`) |

## 3. Schema (`packages/schema`, new `CreativeProfile`)
```ts
CreativeProfile {
  id, name, version: int, updatedAt,
  palette: { primary: Color, secondary: Color, accent: Color, text: Color, background: Color, extra: Color[] },
  typography: { heading: FontRef, body: FontRef, captions: FontRef },   // FontRef = system family | font asset id
  logo?: { assetId, placement: "tl"|"tr"|"bl"|"br", scale, opacity, safeMarginPct },
  look?: { lutId: LutId, intensity: number },                             // built-in or user LUT
  captions?: { style: TextStyle, position: "lowerThird"|"center"|"safeBottom", maxWordsPerLine, highlightActiveWord: boolean },
  motion?: { titleIn?: PresetId, titleOut?: PresetId, emphasis?: PresetId, defaultTransition?: { id, durationUs } },
  rhythm?: { targetShotLengthUs: { min, max }, cutOnBeats: boolean, removeSilencesOverUs?: number },
  audio?: { loudnessTarget: -14 | -23, duckMusicDb?: number },
}
```
Stored server-side in `creative_profiles` (data JSONB, validated by the generated Pydantic model). The **project** stores only `meta.profileId` and `meta.profileVersion`, plus clip property values, so projects stay portable even if a profile is deleted.

## 4. Actions (registered, `risk: "structural"` unless noted)
| Action | Effect (ops) |
|---|---|
| `dna.apply {profileId, facets?}` | Runs the facet actions below as one batch |
| `dna.applyLook` | `color.applyLut` (filter layer above the main composition) |
| `dna.applyTypography` | Restyles text/caption clips whose style isn't user-overridden |
| `dna.applyCaptionStyle` | Restyles caption clips and repositions them to the safe area |
| `dna.addLogo` | Adds a logo layer (image clip) at the placement |
| `dna.applyMotion` | `preset.apply` on titles (text clips) |
| `dna.applyAudio` | Sets the export loudness target and ducking keyframes (deterministic compiler) |
| `dna.extractFromProject {name}` | Creates a profile draft (server call; no project ops, `risk: "safe"`) |

**Idempotency:** each facet compares its current values with the target and emits ops only for differences, so a second apply produces 0 ops.

**Overrides:** properties edited by the user after an apply are recorded in `clip.dnaOverrides?: PropertyPath[]` (a schema addition), and re-applying skips them unless `force`.

## 5. Extraction (draft profile from a project)
Deterministic first:
- the most-used text style;
- the dominant LUT or grade;
- colours from text, shape and solid clips (k-means over used colours);
- the presets used;
- the median shot length from analysis;
- the export loudness.

An optional model call names the profile and fills gaps. The user always reviews before saving.

## 6. UI
- **Start screen and editor:** a "Creative DNA" panel lists profiles with swatches, fonts and a sample caption.
- In a project: Apply, with a facet checkbox list and a preview, as with AI plans.
- The AI planner receives the active profile, so "add captions" uses the DNA caption style.

## 7. API
`GET/POST /api/profiles`, `GET/PUT/DELETE /api/profiles/{id}` (owner-scoped; PUT uses optimistic `version`), `POST /api/profiles/extract` (body: project id; returns a draft).

## 8. Errors and edge cases
- **Missing font asset:** fall back to a system family with a warning finding (Project Intelligence).
- **Missing LUT asset:** skip the facet with a notice.
- **Deleted profile:** projects keep their values; the link shows "profile removed".
- **Plan limits:** profile count per tier (FREEMIUM_MODEL §2).

## 9. Acceptance criteria
1. Applying a profile to each of the 20 templates changes only declared properties (property-level diff test) and is a single undo step.
2. A second apply emits 0 ops.
3. User-overridden properties survive re-apply.
4. Extraction from a fixture project yields the expected palette, font and look within tolerance.

## 10. Tests
- Schema round trip (TS ↔ Pydantic).
- Unit tests per facet action (ops snapshot, idempotency, overrides).
- API CRUD with ownership tests.
- e2e: create, apply, undo.
