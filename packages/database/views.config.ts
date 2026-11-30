import { defineConfig } from "@bezoar/kit";

/**
 * The views preset: the saved views of a site's lists, each a user's own.
 * It extends the users preset, named as the package exports it so that an
 * app which lists both takes the users once. `bezoar build` writes it to
 * `.output/views`, exported as `@zoobzio/database/views`.
 */
export default defineConfig({
  presets: ["@zoobzio/database/users"],
  migrations: "src/views/migrations",
  seeds: "src/views/seeds",
  queries: "src/views/queries",
  roles: "src/views/roles",
  outDir: ".output/views",
});
