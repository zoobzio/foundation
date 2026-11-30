import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    coverage: {
      // The tests run the built presets, so the source is not what loads.
      include: [],
      reportsDirectory: ".coverage",
    },
  },
});
