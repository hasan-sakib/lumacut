import { runAction } from "@lumacut/actions";
import { applyOp } from "@lumacut/ops";
import {
  createClip,
  createComposition,
  createProject,
  createTrack,
  neutralColor,
  type Asset,
  type Project,
} from "@lumacut/schema";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "./colour.ts";
import { editingActions, type EditingContext } from "./editing.ts";

const SEC = 1_000_000;
const lut: Asset = {
  id: "lut1",
  kind: "lut",
  name: "Teal grade.cube",
  mimeType: "text/plain",
  sizeBytes: 1,
  source: "user",
};
const video: Asset = {
  id: "v1",
  kind: "video",
  name: "clip.mp4",
  mimeType: "video/mp4",
  sizeBytes: 1,
  source: "user",
  video: { width: 1280, height: 720, fps: { num: 30, den: 1 }, durationUs: 4 * SEC, codec: "avc1" },
  audio: { sampleRate: 48_000, channels: 2, durationUs: 4 * SEC, codec: "aac" },
};

let project: Project;
beforeEach(() => {
  const media = (id: string) =>
    createClip({
      id,
      type: "media",
      assetId: "v1",
      outUs: 2 * SEC,
      color: { ...neutralColor(), exposure: 1 },
    });
  project = createProject({
    id: "p",
    now: "2026-11-07T00:00:00Z",
    assets: [video],
    compositions: [
      createComposition({
        id: "main",
        width: 1920,
        height: 1080,
        durationUs: 4 * SEC,
        tracks: [
          createTrack({ id: "V1", name: "V1", kind: "visual", clips: [media("p1")] }),
          createTrack({ id: "A1", name: "A1", kind: "audio", clips: [media("s1")] }),
        ],
      }),
    ],
    mainCompositionId: "main",
  });
});

let counter = 0;
const selectClips = vi.fn();
function ctx(selected: string[]): EditingContext {
  return {
    project,
    compositionId: "main",
    selectedClipIds: selected,
    selectedTrackId: null,
    playheadUs: 0,
    canUndo: false,
    canRedo: false,
    hasClipboard: false,
    hasAttributes: false,
    clipboard: null,
    attributes: null,
    services: {
      newId: () => `n${String(++counter)}`,
      undo: vi.fn(),
      redo: vi.fn(),
      resolveAsset: (query, want) =>
        want === "lut" && (query === "lut1" || query === "Teal grade")
          ? { asset: lut }
          : { error: `No ready asset matches “${query}”.` },
      clipboard: { setClips: vi.fn(), setAttributes: vi.fn() },
      openPalette: vi.fn(),
      showShortcuts: vi.fn(),
      playback: { togglePlay: vi.fn(), seek: vi.fn() },
      editor: {
        setTool: vi.fn(),
        zoomBy: vi.fn(),
        zoomFit: vi.fn(),
        toggleSnapping: vi.fn(),
        selectClips,
        setBottomPanel: vi.fn(),
      },
    },
  };
}
async function perform(id: string, c: EditingContext, args?: unknown) {
  await runAction(editingActions, id, c, args, (op) => {
    project = applyOp(project, op).project;
  });
}
const colorOf = (id: string) =>
  project.compositions[0]?.tracks.flatMap((t) => t.clips).find((c) => c.id === id)?.color;

describe("colour actions", () => {
  it("reset clears the grade on picture clips only", async () => {
    await perform("color.reset", ctx(["p1", "s1"]));
    expect(colorOf("p1")).toEqual(neutralColor());
    expect(colorOf("s1")?.exposure).toBe(1); // sound has no picture to grade
  });

  it("adds a look as its own layer above the selected clip, as long as it (filter layers)", async () => {
    await perform("color.applyLut", ctx(["p1"]), { look: "builtin:noir", intensity: 60 });
    const tracks = project.compositions[0]?.tracks ?? [];
    expect(tracks.map((t) => t.name)).toEqual(["V1", "Look: Noir", "A1"]);
    const layer = tracks[1]?.clips[0];
    expect(layer).toMatchObject({ type: "adjustment", startUs: 0, outUs: 2 * SEC });
    expect(layer?.color.lut).toEqual({ lutId: "builtin:noir", intensity: 0.6 });
    expect(colorOf("p1")?.lut).toBeUndefined(); // the clip itself keeps its own grade
    expect(colorOf("p1")?.exposure).toBe(1);
    expect(selectClips).toHaveBeenLastCalledWith([layer?.id]);
  });

  it("removes the look from the selected look layer", async () => {
    await perform("color.applyLut", ctx(["p1"]), { look: "builtin:noir" });
    const layerId = project.compositions[0]?.tracks[1]?.clips[0]?.id ?? "";
    await perform("color.removeLut", ctx([layerId]));
    expect(colorOf(layerId)?.lut).toBeUndefined();
  });

  it("defaults to full strength and refuses an unknown built-in look", async () => {
    await perform("color.applyLut", ctx([]), { look: "builtin:vivid" });
    const layer = project.compositions[0]?.tracks.at(-1)?.clips[0];
    expect(layer?.color.lut?.intensity).toBe(1);
    await expect(perform("color.applyLut", ctx([]), { look: "builtin:nope" })).rejects.toThrow(
      /no built-in look/,
    );
  });

  it("applies your own .cube by id or name, adding it to the project first", async () => {
    await perform("color.applyLut", ctx(["p1"]), { look: "Teal grade" });
    expect(project.assets.map((a) => a.id)).toContain("lut1");
    const layer = project.compositions[0]?.tracks[1];
    expect(layer?.name).toBe("Look: Teal grade");
    expect(layer?.clips[0]?.color.lut?.lutId).toBe("lut1");
    await expect(perform("color.applyLut", ctx([]), { look: "nothing" })).rejects.toThrow(
      /No ready asset/,
    );
  });

  it("are unavailable without a picture clip selected", () => {
    expect(editingActions.get("color.reset").when(ctx([]))).toBe(false);
    expect(editingActions.get("color.reset").when(ctx(["s1"]))).toBe(false);
    expect(editingActions.get("color.removeLut").when(ctx(["p1"]))).toBe(false);
  });
});
