import { defineConfig } from "@open-apiary/kit";

/**
 * The views preset: the endpoints over the saved views of a site's lists,
 * each a caller's own. `apiary build` takes it from the layout of
 * `src/views` and writes it to `.output/views`, which the package exports
 * as `@zoobzio/api/views`.
 *
 * It does not take the users preset in, as the views of
 * `@zoobzio/database` do: it serves no endpoint of the users, and an API
 * that names both would get each of those twice.
 */
export default defineConfig({
  source: "./src/views",
  outDir: ".output/views",
  openapi: {
    info: {
      title: "Views",
      description: "The saved views of a site's lists, each a caller's own.",
    },
  },
});
