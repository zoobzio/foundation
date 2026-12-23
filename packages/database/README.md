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
| `pages` | The pages of a site, a tree addressed by path, each holding its blocks     |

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
const page = await db.pages.published.resolve.first({ path: "/about" });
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

## pages

```
pages  id, parent_id, slug, position, path, title, description, nav, status,
       kind, config, regions, revision, created_at, updated_at
```

One row is a page of a site, and holds what the page is made of. The pages
are a tree, and the tree is the site's addresses: a page is under another,
its `slug` one step of its address, and its `path` the steps from the top
down to it, `/about/staff`. The preset knows nothing of what a block is:
it keeps a page's blocks as they were given, and the site draws them.

- **The root** is the one page under none: the site's home, at `/`, with an
  empty slug. The migration makes it, titled `Home`, and it is neither
  removed nor moved. Every other page is made under it or under a page
  that is.
- `slug` is its page's own among those beside it, and one step of an
  address: it holds no `/`, `\`, `?`, `#` or `%`, and is neither `.` nor
  `..`. A site that holds its slugs to more checks before it writes.
- `path` is written by a trigger whenever a page is made, renamed or
  moved, for it and for every page under it. No query writes it.
- `position` is where a page stands among those beside it, from zero.
  `pages.move` and `pages.delete` keep each level's positions in a run.
- `nav` is whether a menu of the site lists the page. The preset reads it
  nowhere: it is the site's to draw by.
- `status` is `draft` or `published`. A page is **on the site** when it and
  every page above it are published, so a draft takes what is under it
  off the site with it, and a site shows nothing until its home is
  published.

What a page is made of is a variant, three columns of it:

- `kind` names the variant: text the site's code has a variant for, as a
  scope is, so it is text here. The root is made a `stack`, the one
  the pages service to come has for blocks one under another.
- `config` is the variant's own settings: a JSON object, held to no shape
  here.
- `regions` is the blocks of the page: a JSON object of lists, each under
  the name of the part of the page it fills, as
  [`@zoobzio/blocks`](../../services/blocks/) holds a list. A variant says
  which parts it has, and a list under a name it has no part for is kept
  and not drawn.

The three are written together and whole, by `pages.write`, and `revision`
counts those writes. A caller hands back the revision it read:

```ts
const page = await db.pages.write.first({
  id,
  revision: 4,
  kind,
  config,
  regions,
});
if (page === null) {
  // No such page, or one written by someone else since revision 4.
  // Nothing was written, and `pages.fetch` says which: it returns what
  // the page holds now, at the revision it has come to.
}
```

A `revision` of `null` writes over whatever is held. What a page is known
by, where it stands and whether it is published are not what it is made
of: `pages.update`, `pages.move`, `pages.publish` and `pages.unpublish`
leave the revision as it is.

| Query                     | Does                                                                        |
| ------------------------- | --------------------------------------------------------------------------- |
| `pages.tree`              | Every page, in the order of the tree, without `config` and `regions`        |
| `pages.fetch`             | One page, whole                                                             |
| `pages.create`            | Makes a draft under a page, after those there. No row when there is no such |
| `pages.update`            | Writes the slug, title, description and `nav`. No row when there is no page |
| `pages.write`             | Writes the kind, config and regions over a revision. No row when it moved   |
| `pages.publish`           | Publishes a page. No row when there is no such page                         |
| `pages.unpublish`         | Makes a page a draft again. No row when there is no such page               |
| `pages.move`              | Moves a page under another, to an index. One row: what stood in the way     |
| `pages.delete`            | Removes a page that holds none. One row: what stood in the way              |
| `pages.published.tree`    | The pages on the site, in the order of the tree, without what they hold     |
| `pages.published.resolve` | The page on the site an address answers to, whole, with its `params`        |

`pages.move` answers `{ found, root, parent_found, within }` and moved the
page when the first and third alone are true: `within` is a move under the
page itself or one under it. `pages.delete` answers `{ found, root, held }`
and removed the page when it was found, is not the root, and holds none.

Two refusals come from the database, by the name of a constraint, as a
taken email does: `pages_path_taken`, for a slug a page beside it has
already, from `pages.create`, `pages.update` and `pages.move`; and
`pages_slug_root`, for a slug given to the root, or an empty one to any
other page.

A slug that is a parameter, `:id`, makes its page answer every address
that has one step there. `pages.published.resolve` walks the address down
from the root, a step to a level, through the pages that are on the site,
and returns the page it comes to with `params`, what the address said of
each parameter on the way: the page at `/people/:id` asked for at
`/people/ada` comes back with `{ "id": "ada" }`, and its `path` as it is
stored. A page of that very slug is taken before a parameter, at the
first step where the two part, and `params` is empty for a page whose
path holds none. It returns no row where no page answers, or the one
that would is a draft or under one.

The queries under `pages.published` read and never write, and return
neither a status nor a revision: they are what a site with no caller asks.
A role that is granted `SELECT` on `pages` alone runs them, and
`pages.tree` and `pages.fetch`, and no query that writes. Those two show
drafts, so an API over a role like that keeps them from a visitor itself.

## Layout

```
bezoar.config.ts  the kit config of the preset
src/migrations/   0001 the users, 0002 the views, 0003 the pages
src/queries/      identities/, users/, views/ and pages/, a query in each file
.output/          the build (generated, not committed)
tests/            each part run through @bezoar/testing, and an app built on the preset
```

A migration that has been released is not edited: a database that applied
it would report the change as drift. The preset changes by a new migration.

## Scripts

- `pnpm build`: writes `.output`. It also runs on install via `prepare`.
- `pnpm test`: runs the queries of the preset, and builds the app fixture
  on it.
