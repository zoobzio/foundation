import { defineConfig } from "@letters-patent/kit";

/**
 * A site's contract as an app would write it: the preset, and a resource,
 * scopes, roles, and a claim of its own over it.
 */
export default defineConfig({
  presets: ["@zoobzio/patents"],
  resource: "./src/resource.json",
  claims: "./src/claims.json",
  describe: {
    scopes: {
      "content:write": "Edit the site's pages",
      "users:read": "View who may sign in to the admin",
    },
    roles: { admin: "Full control of the admin" },
  },
  outDir: ".output",
});
