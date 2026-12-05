import { defineConfig } from "@letters-patent/kit";

/**
 * The preset: the scopes the endpoints of `@zoobzio/operations` check, and
 * the claims a user of `@zoobzio/database` is known by. `patent build`
 * takes it from here and `src` and writes it to `.output`, which the
 * package exports as `@zoobzio/patents`.
 *
 * It is no resource of its own, so it has no resource document: the scopes
 * are named here, and the app that extends the preset lists them in its
 * own `resource.json`. It names no role and no issuer: which roles a site
 * has, and who it signs in with, is each site's to say.
 */
export default defineConfig({
  scopes: [
    "users:read",
    "users:write",
    "roles:read",
    "roles:write",
    "pages:read",
    "pages:write",
  ],
  claims: "./src/claims.json",
  describe: {
    scopes: {
      "users:read": "View the users of the site, and how each signs in",
      "users:write": "Add, change, disable and remove users",
      "roles:read": "View the roles of the site, and the scopes each grants",
      "roles:write":
        "Change the roles of the site, and the roles and scopes a user holds",
      "pages:read": "View every page of the site, the drafts among them",
      "pages:write":
        "Add, change, move, publish and remove the pages of the site",
    },
    claims: {
      email: "The address a user is invited by, and known by",
      email_verified:
        "Whether the issuer has verified the address: an invited user is signed in by a verified one alone",
      name: "The name a user is shown by",
      picture: "The picture a user is shown by",
    },
  },
  outDir: ".output",
});
