import { applyOp } from "@lumacut/ops";
import {
  createClip,
  createComposition,
  createProject,
  createTrack,
  type Composition,
} from "@lumacut/schema";
import { describe, expect, it } from "vitest";
import {
  effectAppliesToClip,
  filterLayerClip,
  filterLayerOps,
  filterName,
} from "./filter-layers.ts";

const SEC = 1_000_000;
const ids = { clipId: "fc", trackId: "ft", effectId: "fe" };

function comp(): Composition {
  return createComposition({
    id: "main",
    width: 1920,
    height: 1080,
    durationUs: 10 * SEC,
    tracks: [
      createTrack({
        id: "V1",
        kind: "visual",
        clips: [
          createClip({ id: "a", type: "solid", startUs: 2 * SEC, outUs: 3 * SEC }),
          createClip({ id: "b", type: "solid", startUs: 6 * SEC, outUs: 1 * SEC }),
        ],
      }),
      createTrack({ id: "V2", kind: "visual" }),
      createTrack({ id: "A1", kind: "audio" }),
    ],
  });
}

const video = (selected: string[], playheadUs = 0) => ({
  photo: false,
  selectedClipIds: selected,
  playheadUs,
  defaultUs: 5 * SEC,
});

/** The added track and its clip, after applying the ops to a real project. */
function apply(c: Composition, ops: ReturnType<typeof filterLayerOps>) {
  let project = createProject({
    id: "p",
    now: "2026-12-14T00:00:00Z",
    compositions: [c],
    mainCompositionId: "main",
  });
  for (const op of ops) project = applyOp(project, op).project;
  const tracks = project.compositions[0]?.tracks ?? [];
  const index = tracks.findIndex((t) => t.id === "ft");
  return { index, track: tracks[index], clip: tracks[index]?.clips[0] };
}

describe("filter layers", () => {
  it("goes directly above the selected clip and spans the selection", () => {
    const c = comp();
    const { index, track, clip } = apply(
      c,
      filterLayerOps(c, { lookId: "builtin:noir", intensity: 0.5 }, video(["a", "b"]), ids),
    );
    expect(index).toBe(1); // above V1 (the clips' track), below V2
    expect(track?.name).toBe("Look: Noir");
    expect(clip).toMatchObject({ type: "adjustment", startUs: 2 * SEC, outUs: 5 * SEC });
    expect(clip?.color.lut).toEqual({ lutId: "builtin:noir", intensity: 0.5 });
  });

  it("goes on top at the playhead when nothing is selected", () => {
    const c = comp();
    const { index, clip } = apply(
      c,
      filterLayerOps(c, { effectId: "gaussianBlur" }, video([], 1 * SEC), ids),
    );
    expect(index).toBe(3);
    expect(clip).toMatchObject({ startUs: 1 * SEC, outUs: 5 * SEC });
    expect(clip?.effects.map((e) => [e.id, e.effectId])).toEqual([["fe", "gaussianBlur"]]);
  });

  it("covers a photo's frame from 0 whatever is selected", () => {
    const c = comp();
    const { clip } = apply(
      c,
      filterLayerOps(
        c,
        { lookId: "lut1", name: "Teal grade" },
        { photo: true, selectedClipIds: ["b"], playheadUs: 9 * SEC, defaultUs: 5 * SEC },
        ids,
      ),
    );
    expect(clip).toMatchObject({ startUs: 0, outUs: 5 * SEC });
  });

  it("names layers after the look or effect", () => {
    expect(filterName({ lookId: "builtin:sepia" })).toBe("Look: Sepia");
    expect(filterName({ lookId: "lut1", name: "Teal grade" })).toBe("Look: Teal grade");
    expect(filterName({ lookId: "lut1" })).toBe("Look");
    expect(filterName({ effectId: "vignette" })).toBe("Vignette");
    expect(filterName({ effectId: "nope" })).toBe("Effect");
  });

  it("recognises only one-look or one-effect adjustment layers as filter layers", () => {
    const c = comp();
    const { track } = apply(c, filterLayerOps(c, { effectId: "vignette" }, video([]), ids));
    expect(track && filterLayerClip(track)?.id).toBe("fc");
    expect(
      filterLayerClip(c.tracks[0] ?? createTrack({ id: "x", kind: "visual" })),
    ).toBeUndefined();
    const two = createTrack({
      id: "t",
      kind: "visual",
      clips: [createClip({ id: "adj", type: "adjustment" })],
    });
    expect(filterLayerClip(two)).toBeUndefined(); // no look, no effect
  });

  it("keeps keying and shape effects on the clip", () => {
    for (const id of [
      "chromaKey",
      "lumaKey",
      "dropShadow",
      "stroke",
      "outerGlow",
      "innerGlow",
      "fill",
    ]) {
      expect(effectAppliesToClip(id), id).toBe(true);
    }
    expect(effectAppliesToClip("gaussianBlur")).toBe(false);
  });
});
