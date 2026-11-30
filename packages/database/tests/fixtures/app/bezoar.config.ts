import { defineConfig } from "@bezoar/kit";

/**
 * A site's database as an app would write it: both presets, and a table,
 * a query, and a role of its own over them.
 */
export default defineConfig({
  presets: ["@zoobzio/database/users", "@zoobzio/database/views"],
  outDir: ".output",
});
