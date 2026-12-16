import { describe, expect, it } from "vitest";
import { dragCrop, fitAspect } from "./crop.ts";
import { FIT_VIEW, MAX_ZOOM, MIN_ZOOM } from "./types.ts";
import { canvasToScreen, fitZoom, panBy, screenToCanvas, zoomAbout } from "./view.ts";

const canvas = { width: 4000, height: 3000 };
const viewport = { width: 1200, height: 800 };

describe("photo view (M6)", () => {
  it("fits the canvas with a margin and clamps the zoom", () => {
    expect(fitZoom(canvas, viewport)).toBeCloseTo((800 - 48) / 3000);
    expect(fitZoom({ width: 1, height: 1 }, viewport)).toBe(MAX_ZOOM);
    expect(fitZoom({ width: 1e7, height: 1e7 }, viewport)).toBe(MIN_ZOOM);
  });

  it("screen ↔ canvas round-trips", () => {
    const view = { zoom: 0.5, centerX: 1000, centerY: 900 };
    const p = { x: 1234, y: 567 };
    const back = screenToCanvas(view, canvas, viewport, canvasToScreen(view, canvas, viewport, p));
    expect(back.x).toBeCloseTo(p.x);
    expect(back.y).toBeCloseTo(p.y);
  });

  it("zooming keeps the pixel under the pointer in place; panning moves by screen pixels", () => {
    const focus = { x: 300, y: 200 };
    const before = screenToCanvas(FIT_VIEW, canvas, viewport, focus);
    const zoomed = zoomAbout(FIT_VIEW, canvas, viewport, 3, focus);
    const after = screenToCanvas(zoomed, canvas, viewport, focus);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
    const panned = panBy(zoomed, canvas, viewport, 100, 0);
    const moved = canvasToScreen(panned, canvas, viewport, before);
    expect(moved.x).toBeCloseTo(focus.x + 100);
  });
});

describe("crop box (M6)", () => {
  const box = { x: 100, y: 100, width: 400, height: 300 };
  it("moves inside the canvas and resizes from a handle", () => {
    expect(dragCrop(box, "move", -500, 0, canvas, null).x).toBe(0);
    expect(dragCrop(box, "se", 50, 20, canvas, null)).toEqual({
      x: 100,
      y: 100,
      width: 450,
      height: 320,
    });
    expect(dragCrop(box, "w", 1000, 0, canvas, null).width).toBe(8); // never thinner than 8 px
  });

  it("keeps the proportion when one is set", () => {
    const out = dragCrop(box, "e", 100, 0, canvas, 16 / 9);
    expect(out.width / out.height).toBeCloseTo(16 / 9);
    const fitted = fitAspect(canvas, 1);
    expect(fitted).toEqual({ x: 500, y: 0, width: 3000, height: 3000 });
  });
});
