# @zoobzio/patents

The authorization preset the foundation's apps share, built by
[letters-patent](https://github.com/zoobzio/letters-patent): the scopes the
endpoints of [`@zoobzio/operations`](../operations/) check, and the claims a
user of [`@zoobzio/database`](../database/) is known by. An app's own
contract package names the preset, and its build carries the preset's
scopes and claims ahead of its own, in one typed contract.

| Part     | What it brings                                                                        |
| -------- | ------------------------------------------------------------------------------------- |
| `scopes` | `users:read`, `users:write`, `roles:read`, `roles:write`, `pages:read`, `pages:write` |
| `claims` | `email`, `email_verified`, `name`, `picture`, each only requested                     |

## Usage

```ts
// patent.config.ts of the app's contract package
import { defineConfig } from "@letters-patent/kit";

export default defineConfig({
  presets: ["@zoobzio/patents"],
  resource: "./src/resource.json",
  claims: "./src/claims.json",
  issuers: { google: "./src/issuers/google.json" },
});
```

The app depends on `@zoobzio/patents` and on `letters-patent`, which the
preset takes as a peer, and builds with `@letters-patent/kit` 0.0.5 or
later: the release that has `presets`.

The output is one flat build: the app's `Scope` union, its `contract`, its
manifest and the `resource.json` it serves each hold the scopes of the
preset, then its own. Nothing in the build imports the preset.

```ts
import { scopes } from "@acme/patents";
// ["users:read", "users:write", "roles:read", "roles:write", "pages:read", "pages:write", "content:read", …]
```

An app extends the preset by adding to it, and takes nothing away: the
endpoints of `@zoobzio/operations` were written against these scopes.

- **Scopes** of its own go in its `resource.json`. One the preset names
  already may be listed there too, and is in the build once.
- **Claims** of its own go in its `claims.json`. One the preset requests
  may be made `essential` there, as a site that invites its users by email
  does with `email`. It cannot be given `values` or another type.
- **Descriptions** of its own replace the preset's, scope by scope, under
  `describe` in its config.

The preset names no role, no issuer and no resource. The roles of a site
are rows of its database, and the ones its code checks for are its own to
list under `roles` in its claims request; who it signs in with, and the URL
it is served at, are its own too.

## scopes

| Scope         | Covers                                                       |
| ------------- | ------------------------------------------------------------ |
| `users:read`  | The users of the site, and how each signs in                 |
| `users:write` | Adding, changing, disabling and removing users               |
| `roles:read`  | The roles of the site, and the scopes each grants            |
| `roles:write` | The roles of the site, and the roles and scopes a user holds |
| `pages:read`  | Every page of the site, the drafts among them                |
| `pages:write` | Adding, changing, moving, publishing and removing pages      |

These are every scope an endpoint of `@zoobzio/operations` asks for, which
its tests hold it to. The endpoints over the saved views ask for none: a
view is its caller's own. Nor do the two that serve the pages that are on
the site: a visitor reads those, and is no caller.

`pages:write` covers publishing: what a page holds is on the site the
moment it is written, once the page is published, so whoever may write a
page may already change the site. A site that puts a scope on them, in endpoints of
its own that take their place, names that scope itself.

A scope here is one the site's code checks for. Which role grants it is a
row of `role_scopes`, written by the site's seed or its admin screen.

## claims

The standard claims a `users` row is written from at sign-in, as an OpenID
Connect claims request:

| Claim            | Is                                                               |
| ---------------- | ---------------------------------------------------------------- |
| `email`          | The address a user is invited by, and `users.email`              |
| `email_verified` | What `identities.claim` waits on before it links an invited user |
| `name`           | `users.name`                                                     |
| `picture`        | `users.picture`                                                  |

None is essential: `users.email` may be null, for a user a provider gave no
address for. Each is a member of the `User` of letters-patent already, so
none becomes a meta field, and the `meta` of the preset's contract is
empty. Naming them has the app's build check that each of its issuers
publishes them, and warn of one that does not.

## Exports

- `@zoobzio/patents`: `type Scope`, `scopes`, `isScope`.
- `@zoobzio/patents/config`: the `contract`, and the `Contract` and `User`
  types.
- `@zoobzio/patents/manifest`: each scope and claim with a name and a
  description.
- `@zoobzio/patents/issuers`: an empty list, which a kit build has to have.

## Layout

```
patent.config.ts  the kit config of the preset: its scopes, and what each is for
src/claims.json   the claims request (OIDC Core §5.5)
.output/          the build (generated, not committed)
tests/            the built modules, and an app built on the preset
```

A scope that has been released is not renamed or removed: an app's seed
grants it, and its endpoints check for it. The preset changes by adding.

## Scripts

- `pnpm build`: writes `.output`.
- `pnpm test`: checks the built modules, and builds the app fixture on
  them.
