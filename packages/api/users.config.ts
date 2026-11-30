import { defineConfig } from "@open-apiary/kit";

/**
 * The users preset: the endpoints over the users of a site, their
 * identities, and the roles and scopes they hold. `apiary build` takes it
 * from the layout of `src/users` and writes it to `.output/users`, which
 * the package exports as `@zoobzio/api/users`.
 *
 * The scopes of its endpoints bind to the `bearer` scheme here, for the
 * document of the preset alone. An API that takes the preset derives its
 * own document, and binds them to the scheme of its own config.
 */
export default defineConfig({
  source: "./src/users",
  outDir: ".output/users",
  security: "bearer",
  openapi: {
    info: {
      title: "Users",
      description:
        "The users of a site, how each signs in, and the roles and scopes they hold.",
    },
    components: {
      securitySchemes: { bearer: { type: "http", scheme: "bearer" } },
    },
  },
});
