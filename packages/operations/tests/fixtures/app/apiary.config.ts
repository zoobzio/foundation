import { defineConfig } from "@open-apiary/kit";

/**
 * A site's API as an app would write it: the preset, by the name of
 * the package, and endpoints of its own beside its,
 * under `src/endpoints`. Its `package.json` exports what the build writes,
 * which the build checks.
 */
export default defineConfig({
  presets: ["@zoobzio/operations"],
  outDir: ".output",
  security: "session",
  openapi: {
    info: { title: "Fixture app" },
    components: {
      securitySchemes: {
        session: { type: "apiKey", in: "cookie", name: "session" },
      },
    },
  },
});
