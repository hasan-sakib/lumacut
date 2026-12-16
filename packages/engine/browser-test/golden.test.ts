/**
 * Every effect, transition, look, mask mode, matte mode and motion blur: the shader compiles and
 * renders (no error diagnostics, a non-empty picture) and matches its golden image (Phase 0 / S2).
 */
import { BUILTIN_LUTS } from "../src/color/index.ts";
import { EFFECTS, TRANSITIONS, defaultParams } from "@lumacut/effects";
import type { Clip, Mask } from "@lumacut/schema";
import { afterAll, describe, expect, it } from "vitest";
import type { ReadbackRenderResult } from "../src/index.ts";
import {
  cardClip,
  checkGolden,
  nonDefaultParams,
  renderClips,
  writeSheet,
} from "./golden-support.ts";

const SEC = 1_000_000;
declare const __ENGINE_GPU__: boolean;

afterAll(async () => {
  await writeSheet();
});

/** Why a render isn't acceptable, or null: errors reported, or an all-transparent picture. */
function problem(name: string, result: ReadbackRenderResult): string | null {
  const errors = result.diagnostics.filter((d) => d.level === "error");
  if (errors.length > 0) {
    return `${name}: ${errors.map((d) => `${d.code}: ${d.message}`).join("; ")}`;
  }
  if (!result.pixels.some((v, i) => i % 4 === 3 && v > 0)) return `${name}: empty picture`;
  return null;
}

async function verify(name: string, tracks: Clip[][], tUs = 0): Promise<string[]> {
  const result = await renderClips(tracks, tUs);
  const bad = problem(name, result);
  if (bad !== null) return [bad];
  const mismatch = await checkGolden(name, result);
  return mismatch === null ? [] : [mismatch];
}

describe("the backend", () => {
  // `make test-engine-gpu` must really run on the GPU, not fall back to the software renderer.
  it("is the real GPU when asked for it", async () => {
    const result = await renderClips([[cardClip("c")]]);
    expect(result.width).toBe(64);
    const { createTestEngine, projectOf } = await import("./scene.ts");
    const probe = await createTestEngine(projectOf([], []));
    const renderer = probe.engine.caps.renderer;
    await probe.dispose();
    if (__ENGINE_GPU__) expect(renderer).not.toMatch(/swiftshader/i);
    else expect(renderer.length).toBeGreaterThan(0);
    expect(renderer).toBeTruthy();
  });
});

describe("effects", () => {
  it.each(EFFECTS.map((e) => [e.id, e] as const))(
    "%s compiles, renders and matches",
    async (id, def) => {
      const failures = [
        ...(await verify(`effect-${id}-default`, [
          [
            cardClip("c", {
              effects: [
                { id: "fx", effectId: id, enabled: true, params: defaultParams(def.params) },
              ],
            }),
          ],
        ])),
        ...(await verify(`effect-${id}-alt`, [
          [
            cardClip("c", {
              effects: [
                { id: "fx", effectId: id, enabled: true, params: nonDefaultParams(def.params) },
              ],
            }),
          ],
        ])),
      ];
      expect(failures).toEqual([]);
    },
  );
});

describe("transitions", () => {
  // A (the card) 0–1 s, B (the inverted card) 1–2 s, a 0.6 s transition centred on the cut.
  const cut = (id: string): Clip[] => [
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
          params: defaultParams(TRANSITIONS.find((t) => t.id === id)?.params ?? []),
        },
      },
      "cardB",
    ),
  ];
  it.each(TRANSITIONS.map((t) => t.id))(
    "%s compiles, renders and matches at 0, ½ and ~1",
    async (id) => {
      const failures = [
        ...(await verify(`transition-${id}-0`, [cut(id)], 700_000)),
        ...(await verify(`transition-${id}-50`, [cut(id)], SEC)),
        ...(await verify(`transition-${id}-97`, [cut(id)], 1_280_000)),
      ];
      expect(failures).toEqual([]);
    },
  );
});

describe("built-in looks", () => {
  it.each(BUILTIN_LUTS.map((l) => l.id))("%s renders and matches", async (id) => {
    const failures = await verify(`look-${id.replace("builtin:", "")}`, [
      [
        cardClip("c", {
          color: {
            ...cardClip("x").color,
            lut: { lutId: id, intensity: 1 },
          },
        }),
      ],
    ]);
    expect(failures).toEqual([]);
  });
});

describe("masks, mattes and motion blur", () => {
  const box = (mode: Mask["mode"], feather = 0): Mask => ({
    kind: "path",
    id: `m-${mode}`,
    mode,
    feather,
    expansion: 0,
    opacity: 1,
    inverted: false,
    path: {
      closed: true,
      vertices: [
        [12, 6],
        [52, 6],
        [52, 30],
        [12, 30],
      ].map(([x = 0, y = 0]) => ({ point: [x, y], inTangent: [0, 0], outTangent: [0, 0] })),
    },
  });

  it.each(["add", "subtract", "intersect"] as const)(
    "mask %s compiles, renders and matches",
    async (mode) => {
      const failures = [
        ...(await verify(`mask-${mode}`, [[cardClip("c", { masks: [box(mode)] })]])),
        ...(await verify(`mask-${mode}-feather`, [[cardClip("c", { masks: [box(mode, 4)] })]])),
      ];
      expect(failures).toEqual([]);
    },
  );

  it.each(["alpha", "alphaInverted", "luma", "lumaInverted"] as const)(
    "track matte %s compiles, renders and matches",
    async (mode) => {
      const failures = await verify(`matte-${mode}`, [
        [cardClip("fill", {}, "cardB")],
        [cardClip("matte", { masks: [box("add")] })],
        [cardClip("c", { trackMatte: { sourceClipId: "matte", mode } })],
      ]);
      expect(failures).toEqual([]);
    },
  );

  it("motion blur accumulates a moving clip, and matches", async () => {
    const moving = cardClip("c", {
      motionBlur: { enabled: true, shutterAngle: 180, samples: 8 },
      keyframes: {
        "transform.x": [
          { tUs: 0, value: -20, interpolation: "linear" },
          { tUs: SEC, value: 20, interpolation: "linear" },
        ],
      },
    });
    expect(await verify("motion-blur", [[moving]], 500_000)).toEqual([]);
  });
});
