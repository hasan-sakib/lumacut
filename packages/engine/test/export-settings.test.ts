import { describe, expect, it } from "vitest";
import {
  estimateBytes,
  framePlan,
  loudnessTarget,
  outputSize,
  videoBitrate,
  type ExportSettings,
} from "../src/export/settings.ts";
import { planTiles } from "../src/export/tiles.ts";

const settings = (over: Partial<ExportSettings>): ExportSettings => ({
  format: "mp4",
  resolution: "1080p",
  quality: "high",
  fps: 30,
  fromUs: 0,
  toUs: 10_000_000,
  loudness: "social",
  ...over,
});

describe("export settings (M8)", () => {
  it("sets the short side for 720p/1080p, keeps even sizes, caps GIFs at 720 px", () => {
    expect(outputSize({ width: 1920, height: 1080 }, settings({ resolution: "720p" }))).toEqual({
      width: 1280,
      height: 720,
    });
    expect(outputSize({ width: 1080, height: 1920 }, settings({}))).toEqual({
      width: 1080,
      height: 1920,
    });
    expect(outputSize({ width: 1001, height: 501 }, settings({ resolution: "source" }))).toEqual({
      width: 1002,
      height: 502,
    });
    const gif = outputSize({ width: 1920, height: 1080 }, settings({ format: "gif" }));
    expect(Math.max(gif.width, gif.height)).toBe(720);
  });

  it("plans whole frames at exact times", () => {
    const plan = framePlan(1_000_000, 3_000_000, 30);
    expect(plan.count).toBe(60);
    expect(plan.timeOf(0)).toBe(1_000_000);
    expect(plan.timeOf(30)).toBe(2_000_000);
    expect(plan.timestampOf(15)).toBeCloseTo(0.5);
    expect(framePlan(5, 5, 30).count).toBe(1);
  });

  it("bitrates, loudness and size estimates follow the settings", () => {
    const hd = { width: 1920, height: 1080 };
    expect(videoBitrate(hd, 30, settings({ quality: "high" }))).toBeGreaterThan(
      videoBitrate(hd, 30, settings({ quality: "small" })),
    );
    expect(videoBitrate(hd, 30, settings({ format: "webm" }))).toBeLessThan(
      videoBitrate(hd, 30, settings({})),
    );
    expect(videoBitrate({ width: 2, height: 2 }, 1, settings({}))).toBe(500_000);
    expect([loudnessTarget("social"), loudnessTarget("broadcast"), loudnessTarget("none")]).toEqual(
      [-14, -23, null],
    );
    expect(estimateBytes(hd, settings({ toUs: 20_000_000 }))).toBeGreaterThan(
      estimateBytes(hd, settings({})),
    );
    expect(estimateBytes(hd, settings({ format: "mp3" }))).toBe(Math.round((10 * 190_000) / 8));
  });
});

describe("export tiles (M6)", () => {
  it.each([
    [100, 60, 1, 32, 4],
    [101, 37, 1, 16, 3],
    [640, 480, 0.5, 64, 8],
  ])("cover a %i×%i picture (scale %f) exactly once", (w, h, scale, side, margin) => {
    const outW = Math.round(w * scale);
    const outH = Math.round(h * scale);
    const covered = new Uint8Array(outW * outH);
    for (const tile of planTiles(w, h, scale, side, margin)) {
      expect(tile.window.width * scale).toBeLessThanOrEqual(side + 1e-9);
      expect(tile.window.height * scale).toBeLessThanOrEqual(side + 1e-9);
      for (let y = tile.out.y; y < tile.out.y + tile.out.height; y += 1)
        for (let x = tile.out.x; x < tile.out.x + tile.out.width; x += 1)
          covered[y * outW + x] = (covered[y * outW + x] ?? 0) + 1;
    }
    expect(covered.every((c) => c === 1)).toBe(true);
  });
});
