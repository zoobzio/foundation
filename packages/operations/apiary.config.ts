import { defineConfig } from "@open-apiary/kit";
import { scopes } from "@zoobzio/patents";

/**
 * The preset: the endpoints over the users of a site, their identities,
 * and the roles and scopes they hold, over the saved views of its lists,
 * and over its pages. `apiary build` takes it from the layout of `src` and writes it to
 * `.output`, which the package exports as `@zoobzio/operations`.
 *
 * The scopes of its endpoints bind to the `bearer` scheme here, for the
 * document of the preset alone. An API that takes the preset derives its
 * own document, and binds them to the scheme of its own config.
 *
 * The scopes an endpoint may ask for are those of `@zoobzio/patents`: the
 * build fails for one that asks for any other.
 */
export default defineConfig({
  outDir: ".output",
  security: "bearer",
  scopes,
  openapi: {
    info: {
      title: "Foundation",
      description:
        "The users of a site, how each signs in, and the roles and scopes they hold, the saved views of its lists, each a caller's own, and its pages, as whoever keeps the site writes them and as the site shows them.",
    },
    components: {
      securitySchemes: { bearer: { type: "http", scheme: "bearer" } },
    },
  },
});
