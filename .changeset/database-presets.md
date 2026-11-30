---
"@zoobzio/database": patch
---

`@zoobzio/database` is the database presets the foundation's apps share, as SQL built by `@bezoar/kit`. An app's database package names a preset in the `presets` of its `bezoar.config.ts` and its build carries the preset's migrations and queries beside its own.

`@zoobzio/database/users` is the users of a site: `users`, the `identities` each signs in with, keyed by issuer and subject, and `roles`, `user_roles`, `role_scopes` and `user_scopes`, with the queries that sign a user in (`identities.user`, `identities.claim`, `identities.link`) and manage users, roles and scopes. `@zoobzio/database/views` extends it with the `views` table and `views.list`, `views.save` and `views.delete`, the storage of `@zoobzio/views`.
