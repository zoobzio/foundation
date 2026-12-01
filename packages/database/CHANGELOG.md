# @zoobzio/database

## 0.1.15

## 0.1.14

### Patch Changes

- [`7b6043f`](https://github.com/zoobzio/foundation/commit/7b6043f750b2884c073268d13aec80e667f69ebd) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/database` is the database preset the foundation's apps share, as SQL built by `@bezoar/kit`. An app's database package names it in the `presets` of its `bezoar.config.ts` and its build carries the preset's migrations and queries beside its own.

  The preset is the users of a site: `users`, the `identities` each signs in with, keyed by issuer and subject, and `roles`, `user_roles`, `role_scopes` and `user_scopes`, with the queries that sign a user in (`identities.user`, `identities.claim`, `identities.link`) and manage users, roles and scopes. With them is the `views` table and `views.list`, `views.save` and `views.delete`, the storage of `@zoobzio/views`.
