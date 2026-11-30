import { defineConfig } from "@bezoar/kit";

/**
 * The users preset: who a site's users are, how each signs in, and what
 * each may do. `bezoar build` writes it to `.output/users`, which the
 * package exports as `@zoobzio/database/users`.
 */
export default defineConfig({
  migrations: "src/users/migrations",
  seeds: "src/users/seeds",
  queries: "src/users/queries",
  roles: "src/users/roles",
  outDir: ".output/users",
});
