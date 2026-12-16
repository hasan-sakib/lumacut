/**
 * M4/M5 renderer checks (Phase 0 / S2): precompose draws a nested composition like the clips
 * inline; motion blur on a still clip changes nothing; a look on a filter layer equals the look on
 * the clip; keyframed effect and colour values drive the picture; shapes fill, stroke, trim and dash.
 * Text animators are not pixel-tested here: glyph rasterisation depends on the machine's fonts.
 */
import { defaultParams, EFFECTS } from "@lumacut/effects";
import {
  createClip,
  createComposition,
  createTrack,
  type Clip,
  type ShapeData,
} from "@lumacut/schema";
import { describe, expect, it } from "vitest";
import { cardClip, diff, H, renderClips, testCard, W } from "./golden-support.ts";
import { createTestEngine, imageAsset, projectOf } from "./scene.ts";

const SEC = 1_000_000;

const blurParams = (radius: number) => ({
  ...defaultParams(EFFECTS.find((e) => e.id === "gaussianBlur")?.params ?? []),
  radius,
});

describe("precompose and motion blur", () => {
  it("a nested composition draws exactly like its clips inline", async () => {
    const card = testCard();
    const engine = await createTestEngine(
      projectOf(
        [imageAsset(card)],
        [
          createComposition({
            id: "main",
            width: W,
            height: H,
            durationUs: 2 * SEC,
            tracks: [
              createTrack({
                id: "t",
                kind: "visual",
                clips: [
                  createClip({ id: "n", type: "composition", compositionId: "inner", outUs: SEC }),
                ],
              }),
            ],
          }),
          createComposition({
            id: "inner",
            width: W,
            height: H,
            durationUs: 2 * SEC,
            tracks: [createTrack({ id: "i", kind: "visual", clips: [cardClip("c")] })],
          }),
        ],
        "main",
      ),
      [card],
    );
    const nested = await engine.engine.renderAt("main", 0, { readback: true });
    await engine.dispose();
    const inline = await renderClips([[cardClip("c")]]);
    expect(diff(nested.pixels, inline.pixels).maxDiff).toBeLessThanOrEqual(3);
  });

  it("motion blur on a clip that doesn't move leaves it unchanged", async () => {
    const plain = await renderClips([[cardClip("c")]]);
    const blurred = await renderClips([
      [cardClip("c", { motionBlur: { enabled: true, shutterAngle: 180, samples: 16 } })],
    ]);
    expect(diff(blurred.pixels, plain.pixels).maxDiff).toBeLessThanOrEqual(3);
  });
});

describe("filter layers", () => {
  it("a look on its own layer over a full-frame clip equals the look on the clip", async () => {
    const color = { ...cardClip("x").color, lut: { lutId: "builtin:teal-orange", intensity: 1 } };
    const onClip = await renderClips([[cardClip("c", { color })]]);
    const onLayer = await renderClips([
      [cardClip("c")],
      [createClip({ id: "adj", type: "adjustment", outUs: 2 * SEC, color })],
    ]);
    expect(diff(onLayer.pixels, onClip.pixels).maxDiff).toBeLessThanOrEqual(3);
  });
});

describe("keyframes drive effects and colour", () => {
  it("a keyframed blur radius is sharp at 0 and soft later", async () => {
    const clip = cardClip("c", {
      effects: [{ id: "fx", effectId: "gaussianBlur", enabled: true, params: blurParams(0) }],
      keyframes: {
        "effects.fx.params.radius": [
          { tUs: 0, value: 0, interpolation: "linear" },
          { tUs: SEC, value: 6, interpolation: "linear" },
        ],
      },
    });
    const plain = await renderClips([[cardClip("c")]]);
    const atStart = await renderClips([[clip]], 0);
    const atEnd = await renderClips([[clip]], SEC);
    expect(diff(atStart.pixels, plain.pixels).maxDiff).toBeLessThanOrEqual(3);
    expect(diff(atEnd.pixels, plain.pixels).maxDiff).toBeGreaterThan(40);
  });

  it("keyframed exposure brightens the picture over time", async () => {
    const clip = cardClip("c", {
      keyframes: {
        "color.exposure": [
          { tUs: 0, value: 0, interpolation: "linear" },
          { tUs: SEC, value: 1, interpolation: "linear" },
        ],
      },
    });
    const mean = (p: Uint8Array) => {
      let sum = 0;
      for (let i = 0; i < p.length; i += 4) sum += (p[i] ?? 0) + (p[i + 1] ?? 0) + (p[i + 2] ?? 0);
      return sum / (p.length / 4) / 3;
    };
    const a = mean((await renderClips([[clip]], 0)).pixels);
    const b = mean((await renderClips([[clip]], SEC / 2)).pixels);
    const c = mean((await renderClips([[clip]], SEC)).pixels);
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
  });
});

describe("shapes", () => {
  const red = { r: 1, g: 0, b: 0, a: 1 };
  const white = { r: 1, g: 1, b: 1, a: 1 };
  const rect = (extra: Partial<ShapeData>): Clip =>
    createClip({
      id: "s",
      type: "shape",
      outUs: SEC,
      shape: {
        // `position` is the rectangle's centre, in the clip's own pixels (origin: the frame's top-left).
        items: [{ kind: "rect", id: "r", position: [32, 18], size: [24, 12], roundness: 0 }],
        ...extra,
      },
    });
  const count = (p: Uint8Array, test: (r: number, g: number, b: number) => boolean) => {
    let n = 0;
    for (let i = 0; i < p.length; i += 4) if (test(p[i] ?? 0, p[i + 1] ?? 0, p[i + 2] ?? 0)) n += 1;
    return n;
  };
  const isRed = (r: number, g: number, b: number) => r > 200 && g < 40 && b < 40;
  const isWhite = (r: number, g: number, b: number) => r > 200 && g > 200 && b > 200;
  const solidStroke = {
    color: white,
    width: 2,
    cap: "butt" as const,
    join: "miter" as const,
    dash: [],
  };

  it("a filled rectangle covers its area", async () => {
    const out = (await renderClips([[rect({ fill: { color: red, rule: "nonzero" } })]])).pixels;
    const n = count(out, isRed);
    expect(n).toBeGreaterThan(24 * 12 * 0.8);
    expect(n).toBeLessThan(24 * 12 * 1.2);
  });

  it("a stroke outlines it; trimming to half halves it; dashes break it", async () => {
    const full = count((await renderClips([[rect({ stroke: solidStroke })]])).pixels, isWhite);
    const trimmed = count(
      (
        await renderClips([
          [rect({ stroke: solidStroke, trimPaths: { start: 0, end: 0.5, offset: 0 } })],
        ])
      ).pixels,
      isWhite,
    );
    const dashed = count(
      (await renderClips([[rect({ stroke: { ...solidStroke, dash: [3, 3] } })]])).pixels,
      isWhite,
    );
    expect(full).toBeGreaterThan(2 * (24 + 12) * 1.5); // about the perimeter × width
    expect(trimmed / full).toBeGreaterThan(0.35);
    expect(trimmed / full).toBeLessThan(0.65);
    expect(dashed).toBeLessThan(full * 0.8);
    expect(dashed).toBeGreaterThan(full * 0.25);
  });
});
