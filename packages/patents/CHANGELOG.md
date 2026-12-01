# @zoobzio/patents

## 0.1.15

### Patch Changes

- [`71aa382`](https://github.com/zoobzio/foundation/commit/71aa3823e064ebe7a4c158b8127c2b5c0d05f13a) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/patents` is the authorization preset the foundation's apps share, built by `@letters-patent/kit`. An app's contract package names it in the `presets` of its `patent.config.ts` and its build carries the preset's scopes and claims ahead of its own, in one contract and one `resource.json`.

  The preset is the four scopes the endpoints of `@zoobzio/operations` check, `users:read`, `users:write`, `roles:read` and `roles:write`, each described for a consent screen or an admin console, and the claims a user of `@zoobzio/database` is known by: `email`, `email_verified`, `name` and `picture`, each requested and none required. It names no role, no issuer and no resource: those are each site's to say. It needs `@letters-patent/kit` 0.0.5 or later in the app that extends it.
