import {
  createComposition,
  createProject,
  createTrack,
  type TransitionInstance,
} from "@lumacut/schema";
import { describe, expect, it } from "vitest";
import { applyOp } from "../src/index.ts";
import { SEC, clip, errorCode, getClip, videoAsset } from "./helpers.ts";

/** V1: a [0, 1 s), b [1 s, 4 s) touching; c [6 s, 8 s) after a gap. */
function project() {
  return createProject({
    id: "p",
    now: "2026-12-17T00:00:00Z",
    assets: [videoAsset],
    compositions: [
      createComposition({
        id: "main",
        width: 1920,
        height: 1080,
        durationUs: 10 * SEC,
        tracks: [
          createTrack({
            id: "V1",
            kind: "visual",
            clips: [clip("a", 0, 1), clip("b", 1, 3), clip("c", 6, 2)],
          }),
        ],
      }),
    ],
    mainCompositionId: "main",
  });
}

const transition = (
  durationSec: number,
  alignment: TransitionInstance["alignment"],
): TransitionInstance => ({
  id: "t",
  transitionId: "crossDissolve",
  durationUs: Math.round(durationSec * SEC),
  alignment,
  params: {},
});

const set = (clipId: string, t: TransitionInstance) =>
  applyOp(project(), { type: "setTransition", clipId, transition: t });

describe("setTransition rules (M4)", () => {
  it("needs a clip that touches this one on its left", () => {
    expect(errorCode(() => set("a", transition(0.5, "start")))).toBe("not_adjacent");
    expect(errorCode(() => set("c", transition(0.5, "start")))).toBe("not_adjacent");
    expect(getClip(set("b", transition(0.5, "center")).project, "b").transitionIn?.id).toBe("t");
  });

  it("must fit: start inside this clip, end inside the previous one, centre half in each", () => {
    // b is 3 s long, a (before it) 1 s.
    expect(errorCode(() => set("b", transition(2.5, "center")))).toBe("invalid_range");
    expect(errorCode(() => set("b", transition(1.5, "end")))).toBe("invalid_range");
    expect(() => set("b", transition(2.5, "start"))).not.toThrow();
    expect(() => set("b", transition(2, "center"))).not.toThrow();
    expect(() => set("b", transition(1, "end"))).not.toThrow();
  });

  it("can't be longer than the clip itself", () => {
    expect(errorCode(() => set("b", transition(3.5, "start")))).toBe("invalid_range");
  });
});
