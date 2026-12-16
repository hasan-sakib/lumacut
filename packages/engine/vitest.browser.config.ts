import { playwright } from "@vitest/browser-playwright";
import { defineProject } from "vitest/config";

// Browser tests run the real engine (WebGL2, WebCodecs, Workers, Web Audio) in Chromium. The test
// server is cross-origin isolated like the app, and autoplay is allowed so AudioContext can run.
export default defineProject({
  // Golden images: `make golden-update` rewrites them, `make golden-sheet` also draws a review sheet.
  define: {
    __GOLDEN_UPDATE__: JSON.stringify(process.env.GOLDEN_UPDATE === "1"),
    __ENGINE_GPU__: JSON.stringify(process.env.ENGINE_GPU === "1"),
    __GOLDEN_SHEET__: JSON.stringify(
      process.env.GOLDEN_SHEET === "1" || process.env.GOLDEN_UPDATE === "1",
    ),
  },
  // Pre-bundle up front so Vite doesn't reload the page mid-run when it first sees the dependency.
  optimizeDeps: { include: ["mediabunny"] },
  server: {
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    },
  },
  test: {
    name: "engine-browser",
    include: ["browser-test/**/*.test.ts"],
    testTimeout: 60_000,
    // The live playback tests measure real time against SwiftShader rendering: files running side by
    // side in other tabs would starve them, so browser test files run one after another.
    fileParallelism: false,
    // On installed Chrome (real audio device) the first playback sometimes starts ~2 s late, which
    // the live-playback timing test catches (PROGRESS, S2 known gaps). One retry there only.
    ...(process.env.ENGINE_GPU === "1" ? { retry: 1 } : {}),
    browser: {
      enabled: true,
      headless: true,
      // ENGINE_GPU=1 (`make test-engine-gpu`): installed Google Chrome on the real GPU (Metal on a
      // Mac), as M2's `make perf`; otherwise Playwright's Chromium with SwiftShader (CI).
      provider: playwright({
        launchOptions: {
          args: ["--autoplay-policy=no-user-gesture-required"],
          ...(process.env.ENGINE_GPU === "1" ? { channel: "chrome" } : {}),
        },
      }),
      instances: [{ browser: "chromium" }],
    },
  },
});
