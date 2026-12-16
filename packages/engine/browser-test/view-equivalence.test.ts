/**
 * M6's `view` rendering (draw only a window of a composition, at a scale) is used by the photo
 * canvas and by tiled export. It must agree with the full render: a window equals the crop of the
 * full picture, a scaled render equals the full picture resized, and tiles stitched together equal
 * one full render (Phase 0 / S2; PROGRESS "What to test for M6", item 1).
 */
import { defaultParams, EFFECTS } from "@lumacut/effects";
import {
  createClip,
  createComposition,
  createTrack,
  type Clip,
  type Composition,
} from "@lumacut/schema";
import { describe, expect, it } from "vitest";
import { planTiles } from "../src/export/tiles.ts";
import type { ReadbackRenderResult } from "../src/index.ts";
import { cardClip, diff, H, testCard, W } from "./golden-support.ts";
import { createTestEngine, imageAsset, projectOf } from "./scene.ts";

const CARD = testCard();
const SEC = 1_000_000;

const blur = (radius: number) => ({
  id: "fx",
  effectId: "gaussianBlur",
  enabled: true,
  params: { ...defaultParams(EFFECTS.find((e) => e.id === "gaussianBlur")?.params ?? []), radius },
});

/** The scenes to check, as compositions (main first). */
const SCENES: Record<string, () => Composition[]> = {
  plain: () => [main([[cardClip("c")]])],
  "blur on the clip": () => [main([[cardClip("c", { effects: [blur(4)] })]])],
  "feathered mask": () => [
    main([
      [
        cardClip("c", {
          masks: [
            {
              kind: "path",
              id: "m",
              mode: "add",
              feather: 4,
              expansion: 0,
              opacity: 1,
              inverted: false,
              path: {
                closed: true,
                vertices: [
                  [10, 6],
                  [54, 6],
                  [54, 30],
                  [10, 30],
                ].map(([x = 0, y = 0]) => ({
                  point: [x, y] as [number, number],
                  inTangent: [0, 0] as [number, number],
                  outTangent: [0, 0] as [number, number],
                })),
              },
            },
          ],
        }),
      ],
    ]),
  ],
  "adjustment layer with blur": () => [
    main([
      [cardClip("c")],
      [createClip({ id: "adj", type: "adjustment", outUs: 2 * SEC, effects: [blur(3)] })],
    ]),
  ],
  "nested composition": () => [
    main([[createClip({ id: "n", type: "composition", compositionId: "inner", outUs: 2 * SEC })]]),
    createComposition({
      id: "inner",
      width: W,
      height: H,
      durationUs: 2 * SEC,
      tracks: [createTrack({ id: "i", kind: "visual", clips: [cardClip("c")] })],
    }),
  ],
};

function main(tracks: Clip[][]): Composition {
  return createComposition({
    id: "main",
    width: W,
    height: H,
    durationUs: 2 * SEC,
    tracks: tracks.map((clips, i) => createTrack({ id: `t${String(i)}`, kind: "visual", clips })),
  });
}

async function render(
  comps: Composition[],
  view?: { x: number; y: number; width: number; height: number; scale: number },
): Promise<ReadbackRenderResult> {
  const engine = await createTestEngine(projectOf([imageAsset(CARD)], comps, "main"), [CARD]);
  try {
    return await engine.engine.renderAt("main", 0, { readback: true, ...(view ? { view } : {}) });
  } finally {
    await engine.dispose();
  }
}

function crop(full: ReadbackRenderResult, x: number, y: number, w: number, h: number): Uint8Array {
  const out = new Uint8Array(w * h * 4);
  for (let row = 0; row < h; row += 1) {
    const from = ((y + row) * full.width + x) * 4;
    out.set(full.pixels.subarray(from, from + w * 4), row * w * 4);
  }
  return out;
}

/** 2× box downscale of an RGBA image. */
function half(src: ReadbackRenderResult): Uint8Array {
  const w = Math.floor(src.width / 2);
  const h = Math.floor(src.height / 2);
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      for (let c = 0; c < 4; c += 1) {
        let sum = 0;
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ] as const) {
          sum += src.pixels[((y * 2 + dy) * src.width + (x * 2 + dx)) * 4 + c] ?? 0;
        }
        out[(y * w + x) * 4 + c] = Math.round(sum / 4);
      }
    }
  }
  return out;
}

describe.each(Object.entries(SCENES))("view rendering: %s", (name, scene) => {
  // Known gap (PROGRESS, S2): an adjustment layer's spreading effect (blur, glow) in a window can't
  // see the composite outside the window, so its outer pixels (the blur radius) differ. Tiled
  // export adds margins and is right; the zoomed photo canvas shows it at the viewport edge.
  const windowCase = name === "adjustment layer with blur" ? it.fails : it;
  windowCase("a window equals the crop of the full render", async () => {
    const full = await render(scene());
    const win = await render(scene(), { x: 16, y: 8, width: 32, height: 18, scale: 1 });
    expect([win.width, win.height]).toEqual([32, 18]);
    expect(diff(win.pixels, crop(full, 16, 8, 32, 18)).maxDiff).toBeLessThanOrEqual(3);
  });

  it("a half-scale render equals the full render resized", async () => {
    const full = await render(scene());
    const small = await render(scene(), { x: 0, y: 0, width: W, height: H, scale: 0.5 });
    expect([small.width, small.height]).toEqual([W / 2, H / 2]);
    // Rendering at half size and box-filtering the full render resample differently: blur kernels
    // on fewer pixels (~20 levels) and hard edges (up to ~60 on a few pixels). A wrongly scaled
    // effect (an adjustment blur at full radius was 81 levels on 88% of pixels) is far beyond.
    const a = small.pixels;
    const b = half(full);
    let far = 0;
    for (let i = 0; i < a.length; i += 4) {
      let m = 0;
      for (let c = 0; c < 4; c += 1) m = Math.max(m, Math.abs((a[i + c] ?? 0) - (b[i + c] ?? 0)));
      if (m > 24) far += 1;
    }
    expect(far / (a.length / 4)).toBeLessThan(0.05);
  });

  it("tiles (with margins) stitch into the full render", async () => {
    const full = await render(scene());
    const stitched = new Uint8Array(full.pixels.length);
    for (const tile of planTiles(W, H, 1, 24, 8)) {
      const part = await render(scene(), { ...tile.window, scale: 1 });
      for (let row = 0; row < tile.out.height; row += 1) {
        const from = ((tile.inside.y + row) * part.width + tile.inside.x) * 4;
        stitched.set(
          part.pixels.subarray(from, from + tile.out.width * 4),
          ((tile.out.y + row) * W + tile.out.x) * 4,
        );
      }
    }
    expect(diff(stitched, full.pixels).maxDiff).toBeLessThanOrEqual(3);
  });
});
