# @zoobzio/schema

The validators the foundation's apps share, as [zod](https://zod.dev)
schemas, and the types inferred from them. A thing has two shapes, and the
package holds each apart from the other:

- **The wire** is what the API accepts and produces: the bodies, paths and
  queries of a request, and the models of a response. These are written
  here, by hand, and the preset of [`@zoobzio/operations`](../operations/) is built on
  them.
- **The data** is what is stored: the rows the database returns and the
  arguments its queries take. These are not written here. bezoar builds
  them from the contract of [`@zoobzio/database`](../database/), and the
  package gives the common ones a name.

The two are not the same. A row is named by its columns and holds a `Date`:
`disabled_at`. A model is named as the API speaks and holds text:
`disabledAt`, an ISO date-time. The transforms of
[`@zoobzio/utils`](../utils/) turn one into the other.

A third section, **the forms**, is what a form of a thing holds: each field
as its text.

## Layout

```
src/wire/        what the API accepts and produces, one file per kind
  user.ts        a user, the path of one, the body of a write, a new one, their meta
  identity.ts    a way a user signs in, and the key of one
  role.ts        a role, the body of a write, and the paths of roles and scopes
  view.ts        a saved view, the path of one, and the body of a save
  block.ts       a block as a page stores one, a list of them, and a page's lists
  page.ts        a page, a node of the tree, both as the site reads them, and what each write carries
src/data/        what is stored, by the contract of @zoobzio/database
  schema.ts      the schema of the preset: every validator bezoar builds
  user.ts        the rows of a user, and what its writes take
  identity.ts    the row of an identity, and the key of one
  role.ts        the rows of a role, and what a save takes
  view.ts        the row of a view, and what a save takes
  page.ts        the rows of a page and of the tree, and what its writes take
src/form/        what a form holds, one file per kind
src/types.ts     the type each schema infers, and nothing else
tests/           what each accepts and rejects, and that the data is the contract's
```

A kind of thing has a file of its name in each section. A schema is a
`camelCase` value, and `types.ts` infers its type under its `PascalCase`
name. The name says which shape it is:

| Section | A schema is named                                   | As                                      |
| ------- | --------------------------------------------------- | --------------------------------------- |
| wire    | for the thing, or the part of a request it is       | `user`, `users`, `userPath`, `userBody` |
| data    | with `Row` for a row, `Arguments` for what is taken | `userRow`, `userArguments`              |
| form    | with `Form`                                         | `userForm`                              |

## The wire

```ts
import { user, userBody, userPath } from "@zoobzio/schema/wire";
import type { User, UserBody } from "@zoobzio/schema/types";
```

A model is what a response carries: `user`, `identity`, `role`, `view`,
with `users`, `identities`, `roles` and `views`, the lists. An input is one
part of a request, named for the thing and the part: `userPath` is the path
of one user, `userBody` what a write of one carries, `userDraft` a new one,
`userMeta` what the site keeps with them. `roleBody` is what a write of a
role carries.
`rolePath`, `roleScopePath`, `userRolePath` and `userScopePath` are the
paths of the roles and the scopes. `viewPath` names one view and
`viewsPath` the views of a list. The body of an error is not here: it is
the problem details object of open-apiary.

Each schema says what it is through zod's `.meta()`: a `description` and
`examples`, which reach the OpenAPI document of an API built on it.

### Pages

```ts
import { page, pageNode, publishedPage, regions } from "@zoobzio/schema/wire";
```

A page has two models for each of its two readers. `page` is one whole,
as the admin reads it, and `pageNode` one in the tree: what it is known
by, without what it is made of, and its `children`, each a node in turn,
in their order. `publishedPage` and `publishedNode` are the same two as
the site reads them, with no status and no revision. `publishedPage`
carries `params`, `pageParams`: what the address it was asked for at says
of the parameters its path holds, each as text. The tree is nested
on the wire: the model of a response is the root, and
[`@zoobzio/utils`](../utils/) nests the rows of the database into it.
The two nodes refer to themselves, so each is named in an OpenAPI
document, `PageNode` and `PublishedNode`, and written there once.

The inputs are `pagePath`, the id of one page in a route; `pageDraft`, a
new page; `pageBody`, what a page is known by; `pageContent`, what it is
made of, with the revision it is written over; `pageMove`, where it is
moved to; and `pageAddress`, the path of a page on the site, as a query
names it. `pageSlug` is one step of an address, held to what the database
holds a slug to.

What a page is made of is open, and checked here as far as the preset can
know it:

| Member    | Is held to                                                                |
| --------- | ------------------------------------------------------------------------- |
| `kind`    | text that is not empty: which kinds there are is the site's to say        |
| `config`  | a JSON object: its shape is the kind's                                    |
| `regions` | lists of blocks under names that are not empty, each block to `block`     |
| `block`   | its envelope: an `id`, one block's in its list, a `type`, and a `payload` |

`block` is the config [`@zoobzio/blocks`](../../services/blocks/) holds
a list of, `{ id, type, payload, draw, settings }`. Its `type` is any
text and its `payload` any JSON value: which adapters a site has, and
what a payload of each holds, are in the site's own code. An API that
holds a page to its kinds and its adapters replaces the endpoint that
saves one with its own, which checks first, as one does for the payload
of a view.

This entry imports zod and nothing else, so an app that checks what the API
answered carries no contract of the database.

## The data

```ts
import { userRow, userArguments, databaseSchema } from "@zoobzio/schema/data";
import type { UserRow, UserArguments } from "@zoobzio/schema/types";
```

A row belongs to a query, not to a table, so a name here is one query's:

| Schema                   | Is                                                      |
| ------------------------ | ------------------------------------------------------- |
| `userRow`                | the row of every query of the users, a read or a write  |
| `userDraftArguments`     | what `users.create` takes                               |
| `userArguments`          | what `users.update` takes                               |
| `userMetaArguments`      | what `users.meta` takes                                 |
| `identityRow`            | the row of `identities.list`                            |
| `identityKeyArguments`   | what `identities.unlink` takes                          |
| `roleRow`                | the row of `users.roles.list` and of `users.roles.save` |
| `roleArguments`          | what `users.roles.save` takes                           |
| `viewRow`                | the row of `views.list` and of `views.save`             |
| `viewArguments`          | what `views.save` takes                                 |
| `pageRow`                | the row of `pages.fetch`, and of every write of a page  |
| `pageNodeRow`            | a row of `pages.tree`                                   |
| `publishedPageRow`       | the row of `pages.published.resolve`                    |
| `publishedNodeRow`       | a row of `pages.published.tree`                         |
| `pageMovedRow`           | what `pages.move` says stood in the way                 |
| `pageRemovedRow`         | what `pages.delete` says stood in the way               |
| `pageDraftArguments`     | what `pages.create` takes                               |
| `pageArguments`          | what `pages.update` takes                               |
| `pageContentArguments`   | what `pages.write` takes                                |
| `pageMoveArguments`      | what `pages.move` takes                                 |
| `publishedPageArguments` | what `pages.published.resolve` takes                    |

`databaseSchema` is the whole of the preset, as `defineSchema` of bezoar
returns it. A query with no name above is reached through it:
`databaseSchema.validators.queries["identities.claim"].arguments`.

Nothing here can drift from the database: a change of a query changes its
validator. A bezoar service already holds each call to these, so a handler
does not parse a row again. They are here for whoever needs the schema or
its type: a transform, a test, a job that reads rows from elsewhere.

A site with tables of its own does the same over its own contract, in its
own schema package.

## The forms

```ts
import { userForm } from "@zoobzio/schema/form";
```

`userForm` and `roleForm` hold each field as text, empty for one that is
cleared. `pageForm` holds what a page is known by: its slug, one step of
an address or empty for the root, its title, its description as text, and
whether a menu lists it. `@zoobzio/utils/vm` turns a record into one, and
one into the body of a write.

## Exports

- `@zoobzio/schema/wire`, `@zoobzio/schema/data`, `@zoobzio/schema/form`:
  the schemas of each section.
- `@zoobzio/schema/types`: the type each schema infers. Nothing here
  reaches a bundle.

There is no root entry: one that held both sections would hand the
database's contract to every reader of the wire.

`zod` and `bezoar` are peer dependencies, so an app runs one copy of each.

## Scripts

- `pnpm build`: writes `.dist`. It also runs on install via `prepare`,
  since the build of `@zoobzio/operations` reads it.
- `pnpm test`: checks what each schema accepts and rejects, and holds the
  types of the data to those of the contracts.
