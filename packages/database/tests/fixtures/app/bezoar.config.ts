import { defineConfig } from "@bezoar/kit";

/**
 * A site's database as an app would write it: the preset, and a table, a
 * query, and a role of its own over it.
 */
export default defineConfig({
  presets: ["@zoobzio/database"],
  outDir: ".output",
});
