# @zoobzio/database

The database preset the foundation's apps share, as SQL built by
[bezoar](https://github.com/zoobzio/bezoar): the tables every app has, and
the queries over them. An app's own database package names the preset, and
its build carries the preset's migrations and queries beside its own, in
one typed contract.

| Part    | What it brings                                                             |
| ------- | -------------------------------------------------------------------------- |
| `users` | The users of a site, how each signs in, and the roles and scopes they hold |
| `views` | The saved views of a site's lists, each a user's own                       |

## Usage

```ts
// bezoar.config.ts of the app's database package
import { defineConfig } from "@bezoar/kit";

export default defineConfig({
  presets: ["@zoobzio/database"],
});
```

```ts
const user = await db.identities.user.first({ issuer, subject });
const views = await db.views.list({ user: user.id, surface: "orders" });
```

The migrations of the preset run before the app's, recorded under the
preset's name: `@zoobzio/database/0001`.

An app extends the preset by adding to it: a table of its own that refers to
`users`, queries of its own over the preset's tables, and the grants of its
own roles. It does not alter a table the preset made, and cannot replace a
query of it. The preset ships no role and no seed: who may run what, and
which roles and scopes there are, is each site's to say.

## users

```
users        id, email, name, picture, meta, disabled_at, created_at, updated_at
identities   issuer, subject, user_id, meta, signed_in_at, created_at
roles        name, description
user_roles   user_id, role
role_scopes  role, scope
user_scopes  user_id, scope

user_access  user_id, roles, scopes   (a view)
```

A user is a person, apart from how they sign in. An identity is one way
they do: the `subject` a provider knows them by, which is one user only
within its `issuer`, so the two together are its key. A user has an
identity for each provider they sign in with, and a user with none has
been invited and has yet to sign in.

- `id` is a UUID the database makes.
- `email` is kept as written and is one user's whatever its case. It may
  be null, for a user a provider gave no address for.
- `meta` is a JSON object the site shapes: what it keeps with a user and
  only reads back. What a site filters, joins or sorts by belongs in a
  table of its own. `identities.meta` is what the provider said of the user
  at their last sign-in. Both are `unknown` to the caller, who parses them.
- `disabled_at` shuts a user out and keeps them and what is theirs.

Roles and scopes are rows. A role grants scopes, a user holds roles, and a
user may be granted a scope of their own beside those. A grant adds;
nothing takes a role's scope away from one user. A role is named in a
table, so a role the site does not have cannot be assigned. A scope is a
name the site's code checks for, so it is text.

### Signing in

```ts
let user = await db.identities.user.first({ issuer, subject });
if (user === null && claims.email_verified) {
  // An invited user's first sign-in.
  await db.identities.claim.first({ issuer, subject, email, meta: claims });
  user = await db.identities.user.first({ issuer, subject });
}
if (user === null || user.disabled_at !== null) {
  // Refuse, or for open sign-up: `users.create`, then `identities.link`.
}
user.roles; // ["editor"]
user.scopes; // every scope of their roles and of their own, each once
```

| Query                         | Does                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------ |
| `identities.user`             | The user an identity signs in as, with `roles` and `scopes`. Read only               |
| `identities.claim`            | Links an identity to the user invited by a verified email. No row when it links none |
| `identities.link`             | Links an identity to a user by id                                                    |
| `identities.seen`             | Marks a sign-in, and stores what the provider said                                   |
| `identities.list`, `unlink`   | A user's identities, and the removal of one of theirs                                |
| `users.fetch`, `list`         | Users, each with `roles` and `scopes`                                                |
| `users.create`                | Makes a user. No row when a user has the email already                               |
| `users.update`, `meta`        | Writes what a user is known by, or replaces their `meta`, whole                      |
| `users.disable`, `enable`     | Shuts a user out, and lets them back                                                 |
| `users.delete`                | Removes a user and what is theirs                                                    |
| `users.assign`, `unassign`    | A role of a user. `assign` says whether there is such a user, and such a role        |
| `users.grant`, `revoke`       | A scope of a user's own. `grant` returns no row when there is no such user           |
| `users.roles.list`, `save`    | The site's roles, and the writing of one, each with its scopes                       |
| `users.roles.delete`          | Removes a role, from the site and from everyone who held it                          |
| `users.roles.grant`, `revoke` | A scope of a role. `grant` returns no row when there is no such role                 |

A query says what happened in what it returns, so its caller neither reads
again nor catches an error to find out. Every query that returns a user
returns the same row, with `roles` and `scopes`: a write as a read. A write
of a user that is not there returns no row, and a removal the number it
removed. The one outcome a query does not report is a `users.update` to an
email another user has, which the unique index refuses.

`user_access` is the roles and the scopes of each user, gathered once for
every query that returns them. A role of the app that reads a user's
access is granted `SELECT` on it, and needs none on the tables under it.

`identities.claim` links no one when the user is disabled, when the
identity is already someone's, or when the user already has an identity of
that issuer: an address handed to another account at the provider does not
take the user over.

The role queries are under `users` because bezoar keeps `roles` at the top
of a service for its own grants.

### Seeding roles

A site states its roles and what each grants in a seed of its own:

```sql
-- src/seeds/01_roles.sql
INSERT INTO roles (name) VALUES ('admin'), ('editor') ON CONFLICT DO NOTHING;

DELETE FROM role_scopes WHERE role IN ('admin', 'editor');
INSERT INTO role_scopes (role, scope) VALUES
  ('admin', 'content:write'), ('admin', 'users:write'),
  ('editor', 'content:write');
```

Written so, the seed owns the mapping and running it again restores it. A
site that edits roles in an admin screen inserts with `ON CONFLICT DO
NOTHING` and leaves the `DELETE` out.

## views

```
views  user_id, surface, id, name, payload, created_at, updated_at
```

One table serves every list. `surface` names the list a view is over, and
`payload` is the arrangement as that list reads it: `jsonb`, held to no
shape here, so an app that has a schema for it checks before it saves. A view is its user's own and goes when they do.

`id` is text its maker gives it, unique to the user and the surface, which
is what [`@zoobzio/views`](../../services/views/) expects of its storage: a
user's view under the id of one the app has takes its place for them.

| Query          | Does                                                     |
| -------------- | -------------------------------------------------------- |
| `views.list`   | A user's views of one surface, in the order saved        |
| `views.save`   | Writes a view, or gives one there is a new name, payload |
| `views.delete` | Removes a view                                           |

Each takes the user's id as `user`, which `identities.user` returns.

## Layout

```
bezoar.config.ts  the kit config of the preset
src/migrations/   0001 the users, 0002 the views
src/queries/      identities/, users/ and views/, a query in each file
.output/          the build (generated, not committed)
tests/            each part run through @bezoar/testing, and an app built on the preset
```

A migration that has been released is not edited: a database that applied
it would report the change as drift. The preset changes by a new migration.

## Scripts

- `pnpm build`: writes `.output`. It also runs on install via `prepare`.
- `pnpm test`: runs the queries of the preset, and builds the app fixture
  on it.
