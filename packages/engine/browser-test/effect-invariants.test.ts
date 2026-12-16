/**
 * Behaviour checks that a golden can't give: a golden only says "unchanged since it was recorded".
 * Each effect at its neutral setting must leave the picture as it was; some effects have a property
 * that is easy to state (invert inverts, threshold is black and white, blur softens edges, the
 * monochrome looks are grey); every transition starts on its outgoing clip (Phase 0 / S2).
 *
 * No clean invariant, covered by goldens + review only: kaleidoscope, mirror, warp, halftone,
 * posterize (quantises even at 32 levels), edgeDetect, noise, lightLeaks, chromaKey, lumaKey,
 * tealOrange (at amount 0: see the table), letterbox (bars are the point), pixelate block grid.
 */
import { EFFECTS, TRANSITIONS, defaultParams } from "@lumacut/effects";
import type { ParamValue } from "@lumacut/schema";
import { beforeAll, describe, expect, it } from "vitest";
import { cardClip, diff, H, renderClips, W } from "./golden-support.ts";

const SEC = 1_000_000;
let plain: Uint8Array;

beforeAll(async () => {
  plain = (await renderClips([[cardClip("c")]])).pixels;
});

async function withEffect(effectId: string, overrides: Record<string, ParamValue>) {
  const def = EFFECTS.find((e) => e.id === effectId);
  if (def === undefined) throw new Error(`no effect ${effectId}`);
  return (
    await renderClips([
      [
        cardClip("c", {
          effects: [
            {
              id: "fx",
              effectId,
              enabled: true,
              params: { ...defaultParams(def.params), ...overrides },
            },
          ],
        }),
      ],
    ])
  ).pixels;
}

/** The neutral setting of each effect that should leave the picture untouched. */
const NEUTRAL: Record<string, Record<string, ParamValue>> = {
  gaussianBlur: { radius: 0 },
  directionalBlur: { length: 0 },
  radialBlur: { amount: 0 },
  zoomBlur: { amount: 0 },
  lensBlur: { radius: 0 },
  sharpen: { amount: 0 },
  chromaticAberration: { amount: 0 },
  displacement: { amount: 0 },
  wave: { amplitude: 0 },
  ripple: { amount: 0 },
  fisheye: { strength: 0 },
  twirl: { angle: 0 },
  invert: { amount: 0 },
  duotone: { amount: 0 },
  filmGrain: { amount: 0 },
  scanlines: { intensity: 0 },
  vignette: { amount: 0 },
  glow: { intensity: 0 },
  anamorphicFlare: { intensity: 0 },
  fill: { opacity: 0 },
  gradient: { opacity: 0 },
  grid: { opacity: 0 },
  letterbox: { opacity: 0 },
  dropShadow: { opacity: 0 },
  stroke: { opacity: 0 },
  innerGlow: { opacity: 0 },
  outerGlow: { opacity: 0 },
  tealOrange: { amount: 0 },
  pixelate: { cell: 1 },
  warp: { amount: 0 },
};

describe("effects at their neutral setting leave the picture unchanged", () => {
  it.each(Object.entries(NEUTRAL))("%s", async (id, overrides) => {
    const d = diff(await withEffect(id, overrides), plain);
    expect(d.maxDiff, `${id} max channel difference`).toBeLessThanOrEqual(3);
  });
});

const px = (data: Uint8Array, x: number, y: number) => {
  const i = (y * W + x) * 4;
  return [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0, data[i + 3] ?? 0] as const;
};

describe("effects with an easy-to-state property", () => {
  it("invert inverts", async () => {
    const out = await withEffect("invert", {});
    for (const [x, y] of [
      [3, 3],
      [20, 9],
      [60, 9],
      [10, 30],
      [35, 20],
    ] as const) {
      const [r, g, b] = px(out, x, y);
      const [r0, g0, b0] = px(plain, x, y);
      expect([r + r0, g + g0, b + b0].map((v) => Math.abs(v - 255) <= 3)).toEqual([
        true,
        true,
        true,
      ]);
    }
  });

  it("threshold gives only black and white", async () => {
    const out = await withEffect("threshold", { softness: 0 });
    for (let i = 0; i < out.length; i += 4) {
      const [r = 0, g = 0, b = 0] = [out[i], out[i + 1], out[i + 2]];
      expect(Math.max(Math.abs(r - g), Math.abs(g - b))).toBeLessThanOrEqual(2);
      expect(r <= 2 || r >= 253).toBe(true);
    }
  });

  it("gaussian blur softens the hard edge between the white and black patches", async () => {
    // Column 32–39 is white above row 27, black below: measure the vertical step at x = 35.
    const step = (data: Uint8Array) => Math.abs(px(data, 35, 26)[0] - px(data, 35, 27)[0]);
    expect(step(plain)).toBeGreaterThan(200);
    expect(step(await withEffect("gaussianBlur", { radius: 4 }))).toBeLessThan(120);
  });
});

describe("transitions start on the outgoing clip", () => {
  it.each(TRANSITIONS.map((t) => t.id))("%s at progress 0 shows clip A", async (id) => {
    const def = TRANSITIONS.find((t) => t.id === id);
    const out = await renderClips(
      [
        [
          cardClip("a", { outUs: SEC }),
          cardClip(
            "b",
            {
              startUs: SEC,
              outUs: SEC,
              transitionIn: {
                id: "tr",
                transitionId: id,
                durationUs: 600_000,
                alignment: "center",
                params: defaultParams(def?.params ?? []),
              },
            },
            "cardB",
          ),
        ],
      ],
      700_000,
    );
    expect(diff(out.pixels, plain).maxDiff, `${id} at progress 0`).toBeLessThanOrEqual(3);
  });
});

describe("monochrome looks", () => {
  it.each(["builtin:noir", "builtin:silver", "builtin:ink"])("%s is grey", async (lutId) => {
    const out = (
      await renderClips([
        [cardClip("c", { color: { ...cardClip("x").color, lut: { lutId, intensity: 1 } } })],
      ])
    ).pixels;
    for (let i = 0; i < W * H * 4; i += 4) {
      const [r = 0, g = 0, b = 0] = [out[i], out[i + 1], out[i + 2]];
      expect(Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b))).toBeLessThanOrEqual(3);
    }
  });
});
