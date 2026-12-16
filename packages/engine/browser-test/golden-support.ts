/**
 * Golden-image support for the engine's browser tests: a procedural test card, rendering one clip
 * (or a cut) on it, and comparing the result with a PNG stored under `packages/engine/golden/`.
 * `make golden-update` rewrites the PNGs (GOLDEN_UPDATE=1); `make golden-sheet` also writes a
 * labelled contact sheet of every golden for review by eye.
 */
import { defaultParams, type ParamDef } from "@lumacut/effects";
import {
  createClip,
  createComposition,
  createTrack,
  type Clip,
  type ParamValue,
} from "@lumacut/schema";
import { commands } from "vitest/browser";
import type { ReadbackRenderResult } from "../src/index.ts";
import { createTestEngine, imageAsset, projectOf, type Rgba8, type TestImage } from "./scene.ts";

declare const __GOLDEN_UPDATE__: boolean;
declare const __GOLDEN_SHEET__: boolean;
export const GOLDEN_UPDATE = __GOLDEN_UPDATE__;
export const GOLDEN_SHEET = __GOLDEN_SHEET__;

export const W = 64;
export const H = 36;
const SEC = 1_000_000;

const BARS: Rgba8[] = [
  [235, 235, 235, 255],
  [235, 235, 16, 255],
  [16, 235, 235, 255],
  [16, 235, 16, 255],
  [235, 16, 235, 255],
  [235, 16, 16, 255],
  [16, 16, 235, 255],
  [16, 16, 16, 255],
];

/**
 * Opaque 64×36 card: colour bars (top half), a grey ramp (bottom left), a white and a black
 * patch, and a hard diagonal edge (bottom right). Opaque so PNG round trips are exact.
 */
export function testCard(id = "card", invert = false): TestImage {
  const pixel = (x: number, y: number): Rgba8 => {
    if (y < 18) return BARS[Math.min(7, Math.floor(x / 8))] ?? [0, 0, 0, 255];
    if (x < 32) {
      const v = Math.round((x / 31) * 255);
      return [v, v, v, 255];
    }
    if (x < 40) return y < 27 ? [255, 255, 255, 255] : [0, 0, 0, 255];
    return x - 40 > (y - 18) * 1.3 ? [200, 90, 30, 255] : [30, 90, 200, 255];
  };
  return {
    id,
    width: W,
    height: H,
    pixel: invert
      ? (x, y) => {
          const [r, g, b] = pixel(x, y);
          return [255 - r, 255 - g, 255 - b, 255];
        }
      : pixel,
  };
}

const CARD = testCard();
const CARD_B = testCard("cardB", true);

/** A media clip showing the card, filling the frame. */
export function cardClip(id: string, extra: Partial<Clip> = {}, assetId = "card"): Clip {
  return createClip({ id, type: "media", assetId, outUs: 2 * SEC, ...extra });
}

/** Renders the clips (one track each, bottom first) at `tUs`. */
export async function renderClips(tracks: Clip[][], tUs = 0): Promise<ReadbackRenderResult> {
  const comp = createComposition({
    id: "main",
    width: W,
    height: H,
    durationUs: 4 * SEC,
    tracks: tracks.map((clips, i) => createTrack({ id: `t${String(i)}`, kind: "visual", clips })),
  });
  const engine = await createTestEngine(projectOf([imageAsset(CARD), imageAsset(CARD_B)], [comp]), [
    CARD,
    CARD_B,
  ]);
  try {
    return await engine.engine.renderAt("main", tUs, { readback: true });
  } finally {
    await engine.dispose();
  }
}

/** One parameter set that differs from the defaults in every parameter. */
export function nonDefaultParams(defs: readonly ParamDef[]): Record<string, ParamValue> {
  const out: Record<string, ParamValue> = defaultParams(defs);
  for (const d of defs) {
    switch (d.type) {
      case "number":
      case "int": {
        const span = d.max - d.min;
        let v = d.min + span * 0.75;
        if (Math.abs(v - d.default) < span * 0.05) v = d.min + span * 0.25;
        out[d.id] = d.type === "int" ? Math.round(v) : v;
        break;
      }
      case "boolean":
        out[d.id] = !d.default;
        break;
      case "enum": {
        const other = d.options.find((o) => o.value !== d.default);
        if (other !== undefined) out[d.id] = other.value;
        break;
      }
      case "color":
        out[d.id] = { r: 0.9, g: 0.3, b: 0.6, a: 1 };
        break;
      case "vec2":
        out[d.id] = [d.min + (d.max - d.min) * 0.3, d.min + (d.max - d.min) * 0.7];
        break;
    }
  }
  return out;
}

// ---- PNG read / write -----------------------------------------------------------------------------

async function toPngBase64(pixels: Uint8Array, width: number, height: number): Promise<string> {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("no 2d context");
  ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0);
  const bytes = new Uint8Array(
    await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer(),
  );
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

async function fromPngBase64(
  base64: string,
): Promise<{ pixels: Uint8Array; width: number; height: number }> {
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }), {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("no 2d context");
  ctx.drawImage(bitmap, 0, 0);
  const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
  bitmap.close();
  return { pixels: new Uint8Array(data), width: canvas.width, height: canvas.height };
}

// Relative to the engine package root (where the browser test project runs from).
const goldenPath = (name: string) => `golden/${name}.png`;

/** How far an image is from its golden: the worst channel difference and the share of pixels off. */
export interface GoldenDiff {
  maxDiff: number;
  offShare: number;
}

declare const __ENGINE_GPU__: boolean;

/**
 * Goldens are recorded on SwiftShader (what CI runs). On a real GPU (`make test-engine-gpu`) the
 * same pictures differ by float rounding: feathered mask edges by up to ~20 levels, and the edge
 * columns of rotated/zoomed frames. So the GPU run allows more, and still catches real breakage.
 */
export const TOLERANCE = __ENGINE_GPU__
  ? { channel: 24, share: 0.04 }
  : { channel: 3, share: 0.005 };

/** The worst channel difference and the share of pixels beyond `TOLERANCE.channel`. */
export function diff(a: Uint8Array, b: Uint8Array): GoldenDiff {
  let maxDiff = 0;
  let off = 0;
  for (let i = 0; i < a.length; i += 4) {
    let px = 0;
    for (let c = 0; c < 4; c += 1) px = Math.max(px, Math.abs((a[i + c] ?? 0) - (b[i + c] ?? 0)));
    maxDiff = Math.max(maxDiff, px);
    if (px > TOLERANCE.channel) off += 1;
  }
  return { maxDiff, offShare: off / (a.length / 4) };
}

/** Collected renders for the contact sheet (update/sheet mode only). */
export const sheet: { name: string; pixels: Uint8Array }[] = [];

/**
 * Compares a render with its golden. In update mode, writes the golden instead. Returns null when
 * it matches (or was written), else a description of the mismatch.
 */
export async function checkGolden(
  name: string,
  result: ReadbackRenderResult,
): Promise<string | null> {
  if (GOLDEN_SHEET) sheet.push({ name, pixels: result.pixels });
  if (GOLDEN_UPDATE) {
    await commands.writeFile(
      goldenPath(name),
      await toPngBase64(result.pixels, result.width, result.height),
      "base64",
    );
    return null;
  }
  let stored: string;
  try {
    stored = await commands.readFile(goldenPath(name), "base64");
  } catch {
    return `${name}: no golden (run make golden-update and review the sheet)`;
  }
  const golden = await fromPngBase64(stored);
  if (golden.width !== result.width || golden.height !== result.height) {
    return `${name}: size ${String(result.width)}×${String(result.height)} vs golden ${String(golden.width)}×${String(golden.height)}`;
  }
  const d = diff(result.pixels, golden.pixels);
  if (d.offShare <= TOLERANCE.share) return null;
  // Keep what was rendered next to the golden, to look at side by side (git-ignored).
  await commands.writeFile(
    `golden/_actual/${name}.png`,
    await toPngBase64(result.pixels, result.width, result.height),
    "base64",
  );
  return `${name}: ${(d.offShare * 100).toFixed(1)}% of pixels differ (max ${String(d.maxDiff)}); see golden/_actual/${name}.png`;
}

/** Writes every collected render into one labelled grid (golden/_sheet.png). */
export async function writeSheet(): Promise<void> {
  if (!GOLDEN_SHEET || sheet.length === 0) return;
  const cols = 8;
  const scale = 2;
  const cw = W * scale;
  const ch = H * scale + 14;
  const rows = Math.ceil(sheet.length / cols);
  const canvas = new OffscreenCanvas(cols * cw, rows * ch);
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("no 2d context");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.font = "9px sans-serif";
  for (const [i, item] of sheet.entries()) {
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    const tile = new OffscreenCanvas(W, H);
    tile
      .getContext("2d")
      ?.putImageData(new ImageData(new Uint8ClampedArray(item.pixels), W, H), 0, 0);
    ctx.drawImage(tile, x, y, cw, H * scale);
    ctx.fillStyle = "#000";
    ctx.fillText(item.name.slice(0, 24), x + 2, y + H * scale + 10);
  }
  const bytes = new Uint8Array(
    await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer(),
  );
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  await commands.writeFile(goldenPath("_sheet"), btoa(binary), "base64");
}
