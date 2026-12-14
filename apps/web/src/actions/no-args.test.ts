/**
 * Every action, run with no arguments the way a button, menu item or shortcut runs it, must either
 * work (ops that apply cleanly) or refuse with a readable ActionError. A TypeError, a ZodError or an
 * op the project rejects means a control that fails silently (Phase 0 / S1).
 */
import { ActionError, runAction, type AnyAction } from "@lumacut/actions";
import { OpError, applyOp } from "@lumacut/ops";
import {
  createClip,
  createComposition,
  createProject,
  createTrack,
  type Asset,
  type Project,
} from "@lumacut/schema";
import { describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import "./audio.ts";
import "./canvas.ts";
import "./canvasEdit.ts";
import "./colour.ts";
import "./compositions.ts";
import { editingActions, type EditingContext, type EditingServices } from "./editing.ts";
import "./effects.ts";
import "./export.ts";
import "./keyframes.ts";
import "./layers.ts";
import { libraryActions, type LibraryContext, type LibraryServices } from "./library.ts";
import "./marquee.ts";
import "./masks.ts";
import "./media.ts";
import "./paint.ts";
import "./photoLayers.ts";
import "./photoTools.ts";
import "./presets.ts";
import "./shapes.ts";
import "./simple.ts";
import "./templates.ts";
import "./text.ts";
import "./transitions.ts";
import "./workspaces.ts";
import { defaultTextData } from "../text/defaults.ts";

const SEC = 1_000_000;

const video: Asset = {
  id: "v1",
  kind: "video",
  name: "clip.mp4",
  mimeType: "video/mp4",
  sizeBytes: 1,
  source: "user",
  video: {
    width: 1920,
    height: 1080,
    fps: { num: 30, den: 1 },
    durationUs: 8 * SEC,
    codec: "avc1",
  },
  audio: { sampleRate: 48_000, channels: 2, durationUs: 8 * SEC, codec: "aac" },
};

function videoProject(): Project {
  return createProject({
    id: "p",
    kind: "video",
    now: "2026-12-14T00:00:00Z",
    assets: [video],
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
            clips: [
              createClip({ id: "m1", type: "media", assetId: "v1", outUs: 3 * SEC }),
              createClip({
                id: "m2",
                type: "media",
                assetId: "v1",
                startUs: 3 * SEC,
                outUs: 3 * SEC,
              }),
            ],
          }),
          createTrack({
            id: "V2",
            kind: "visual",
            clips: [
              createClip({
                id: "t1",
                type: "text",
                outUs: 2 * SEC,
                text: defaultTextData({ height: 1080 }, "Hello"),
              }),
            ],
          }),
          createTrack({
            id: "A1",
            kind: "audio",
            clips: [createClip({ id: "s1", type: "media", assetId: "v1", outUs: 3 * SEC })],
          }),
        ],
      }),
    ],
    mainCompositionId: "main",
  });
}

function photoProject(): Project {
  return createProject({
    id: "ph",
    kind: "photo",
    now: "2026-12-14T00:00:00Z",
    compositions: [
      createComposition({
        id: "main",
        width: 1200,
        height: 800,
        durationUs: 5 * SEC,
        tracks: [
          createTrack({
            id: "L1",
            kind: "visual",
            clips: [createClip({ id: "solid", type: "solid", outUs: 5 * SEC })],
          }),
        ],
      }),
    ],
    mainCompositionId: "main",
  });
}

/**
 * Services the actions call: a deep stand-in where every function is a spy returning undefined,
 * plus the few with a meaningful answer. A crash caused only by this stand-in is a test artefact,
 * so those calls return realistic values below.
 */
function services(): EditingServices {
  let n = 0;
  const known: Partial<EditingServices> = {
    newId: () => `id${String(++n)}`,
    resolveAsset: () => ({ error: "No ready asset matches." }),
  };
  // Audio services answer with a short silent stereo mix, as the real offline renderer would.
  const audio = {
    renderMix: () =>
      Promise.resolve({
        channels: [new Float32Array(4800), new Float32Array(4800)],
        sampleRate: 48_000,
      }),
  };
  const deep = (path: string): unknown =>
    new Proxy(vi.fn(), {
      get(target, key) {
        if (key === "then") return undefined; // not a promise
        if (typeof key === "symbol") return Reflect.get(target, key) as unknown;
        if (key in target) return Reflect.get(target, key) as unknown;
        return deep(`${path}.${key}`);
      },
    });
  const withDefaults = (base: object, path: string): unknown =>
    new Proxy(base, {
      get(target, key: string) {
        return key in target ? (target as Record<string, unknown>)[key] : deep(`${path}.${key}`);
      },
    });
  return new Proxy(known as EditingServices, {
    get(target, key: string) {
      if (key === "audio") return withDefaults(audio, "audio");
      return key in target ? target[key as keyof EditingServices] : deep(key);
    },
  });
}

function context(project: Project, selected: string[]): EditingContext {
  return {
    project,
    compositionId: "main",
    selectedClipIds: selected,
    selectedTrackId: null,
    playheadUs: SEC,
    mode: "pro",
    canUndo: true,
    canRedo: true,
    hasClipboard: false,
    hasAttributes: false,
    clipboard: null,
    attributes: null,
    services: services(),
  };
}

/** Runs `action` with no args; returns why it failed silently, or null. */
async function tryRun(action: AnyAction<EditingContext>, ctx: EditingContext) {
  let project = ctx.project;
  try {
    await runAction(editingActions, action.id, ctx, undefined, (op) => {
      if (project !== null) project = applyOp(project, op).project;
    });
    return null;
  } catch (error) {
    // A readable refusal is fine: the action's own reason, or the edit validator's (e.g. a copy
    // that would overlap the next clip). Both reach the user through the host's notice.
    if (error instanceof ActionError || error instanceof OpError) return null;
    const kind = error instanceof ZodError ? "ZodError" : (error as Error).name;
    return `${action.id}: ${kind}: ${(error as Error).message.split("\n")[0] ?? ""}`;
  }
}

/** Does an empty argument list pass the action's schema (or does it take none)? */
const takesNoArgs = (action: AnyAction<EditingContext>) =>
  action.argsSchema === undefined || action.argsSchema.safeParse({}).success;

const CASES: { name: string; project: () => Project; selected: string[] }[] = [
  { name: "video, media clip selected", project: videoProject, selected: ["m1"] },
  { name: "video, text clip selected", project: videoProject, selected: ["t1"] },
  { name: "video, sound clip selected", project: videoProject, selected: ["s1"] },
  { name: "video, nothing selected", project: videoProject, selected: [] },
  { name: "photo, layer selected", project: photoProject, selected: ["solid"] },
];

describe("every editing action works or refuses clearly when run with no arguments", () => {
  it.each(CASES)("$name", async ({ project, selected }) => {
    const failures: string[] = [];
    let ran = 0;
    for (const action of editingActions.list()) {
      const ctx = context(project(), selected);
      if (!takesNoArgs(action) || !action.when(ctx)) continue;
      ran += 1;
      const failure = await tryRun(action, ctx);
      if (failure !== null) failures.push(failure);
    }
    expect(ran).toBeGreaterThan(10);
    expect(failures.join("\n")).toBe("");
  });
});

describe("every library action works or refuses clearly when run with no arguments", () => {
  it("on the start screen", async () => {
    const svc = new Proxy({} as LibraryServices, {
      get: () => vi.fn(() => Promise.resolve()),
    });
    const ctx: LibraryContext = { asset: null, uploadKey: null, view: "grid", services: svc };
    const failures: string[] = [];
    for (const action of libraryActions.list()) {
      const noArgs = action.argsSchema === undefined || action.argsSchema.safeParse({}).success;
      if (!noArgs || !action.when(ctx)) continue;
      try {
        await libraryActions.execute(action.id, ctx);
      } catch (error) {
        if (!(error instanceof ActionError)) failures.push(`${action.id}: ${String(error)}`);
      }
    }
    expect(failures.join("\n")).toBe("");
  });
});
