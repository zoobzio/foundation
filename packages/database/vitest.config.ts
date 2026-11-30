import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    coverage: {
      // The package is SQL and its build: there is no source to cover.
      include: [],
      reportsDirectory: ".coverage",
    },
  },
});
