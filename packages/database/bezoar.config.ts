import { defineConfig } from "@bezoar/kit";

/**
 * The preset: who a site's users are, how each signs in, and what each may
 * do, and the saved views of its lists. `bezoar build` takes it from `src`
 * and writes it to `.output`, which the package exports as
 * `@zoobzio/database`.
 */
export default defineConfig({
  outDir: ".output",
});
