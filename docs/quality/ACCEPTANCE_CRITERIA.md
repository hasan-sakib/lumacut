# Lumacut — Acceptance Criteria (per milestone)

Status: proposal, 2026-12-14. M0–M13 criteria come from `SPEC.md §13` (unchanged wording in quotes). Every milestone also requires: `make check` green, PROGRESS.md updated, and a commit by the owner.

| Milestone | Criteria |
|---|---|
| M0–M3 | Per SPEC §13; **verified** (PROGRESS). |
| M4 | "Golden tests for every effect/transition; keyframe eval unit tests incl. bezier easing." Plus: all 54 shaders compile on GPU and SwiftShader; e2e: animate with ◆ and a graph ease, reload identical. **S2a (2026-12-17): goldens, compile on both backends, sanity rules: done; e2e: S2b.** |
| M5 | "e2e: build an animated lower-third from scratch; preset applies editable keyframes." |
| M6 | "Edit a 6000 px photo with 5 layers smoothly and export PNG/JPG correctly." Plus: a render with no `view` is bit-identical to pre-M6 goldens. **S2a: view/scale/tile equivalence tested (one known gap: window edges of adjustment effects); the 6000 px e2e is S2b.** |
| M7 | "Mix of voice + music exports at target LUFS ±1." True peak ≤ −1 dBTP. |
| M8 | "Files play in VLC/QuickTime; A/V sync; SSIM parity" (≥ 0.98, A/V offset ≤ 1 frame). |
| M9 | "A new user makes a captioned 9:16 reel from a template in < 5 min" (scripted e2e plus one moderated run). |
| Post-M9 | Filter layers: each look and effect adds its own layer at the documented position and span; clip-only effects stay on the clip; one undo step. User `.cube` import → card → apply works in photo and video. All-optional-arg action buttons work (S1 fix). |
| **S1** | CI green on main; a no-args invocation harness passes for every action whose `when` holds on a fixture context. |
| **S2** | Every M4–M9 row above passes. |
| **S3** | Parity, perf (SPEC §6 targets) and 1 h soak with no memory growth (heap and GPU textures flat within 5%). |
| **M10** | "Fixture accuracy checks for transcript timing (±100 ms) and shot cuts." Shot F1 ≥ 0.9 on fixtures; analysis cached by content hash (a second upload of the same file does no work); FTS returns the right asset and time range for 10 spoken-phrase queries; actions manifest drift check in `make check`. |
| **M11** | "Each tool yields valid, undoable ops/assets; e2e per tool." Plus: ≥ 90% plan validity on the eval set (reference model); apply then undo is byte-identical; destructive steps always need confirmation; prompt-injection fixtures pass; captions align to word timings ±1 frame; silence removal keeps all transcript words. |
| **M12** | "Mock-LLM snapshot tests deterministic; real run turns a 3-min talking-head into a ~45 s styled reel." Plus the Creative DNA criteria (`../architecture/CREATIVE_DNA_SPEC.md §9`). |
| **B1** | Webhook replay ×N gives one state change; balance = ledger sum; a failed AI run releases its hold; quota blocks upload creation with a clear message; verified email required for free AI; password reset works end to end. |
| **M13** | "All green; no memory growth." Error, empty and loading states for every page; unsupported-browser screen; README with architecture diagram; staging deployed. |
| **M14** | `../architecture/CONTENT_FACTORY_SPEC.md §10`. |
| **M15** | Each seeded fault in the fixture set is detected; 0 findings on clean fixtures; each fix action resolves its finding; the pre-export gate never blocks except on hard errors. |
| **M16** | Top-5 recall ≥ 0.8 (transcript queries) and ≥ 0.6 (visual queries) on the labelled library; p95 search under 300 ms at 10k assets; strict tenant isolation test. |
| **M17** | Restore reproduces the stored document exactly; automatic `pre_ai`/`pre_sync` snapshots exist and prune per plan; review link is read-only and expires; comments anchor to time ranges. |
