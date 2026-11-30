import { defineConfig } from "@open-apiary/kit";

/**
 * A site's API as an app would write it: both presets, each by the name
 * the package exports it under, and endpoints of its own beside them,
 * under `src/endpoints`. Its `package.json` exports what the build writes,
 * which the build checks.
 */
export default defineConfig({
  presets: ["@zoobzio/api/users", "@zoobzio/api/views"],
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
