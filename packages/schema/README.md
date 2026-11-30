# @zoobzio/schema

The validators the foundation's apps share, as [zod](https://zod.dev)
schemas, and the types inferred from them. A thing has two shapes, and the
package holds each apart from the other:

- **The wire** is what the API accepts and produces: the bodies, paths and
  queries of a request, and the models of a response. These are written
  here, by hand, and the presets of [`@zoobzio/api`](../api/) are built on
  them.
- **The data** is what is stored: the rows the database returns and the
  arguments its queries take. These are not written here. bezoar builds
  them from the contracts of [`@zoobzio/database`](../database/), and the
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
  problem.ts     the body of an error
src/data/        what is stored, by the contracts of @zoobzio/database
  schema.ts      the schema of each preset: every validator bezoar builds
  user.ts        the rows of a user, and what its writes take
  identity.ts    the row of an identity, and the key of one
  role.ts        the rows of a role, and what a save takes
  view.ts        the row of a view, and what a save takes
src/form/        what a form holds, one file per kind
src/types.ts     the type each schema infers, and nothing else
tests/           what each accepts and rejects, and that the data is the contract's
```

A kind of thing has a file of its name in each section. A schema is a
`camelCase` value, and `types.ts` infers its type under its `PascalCase`
name. The name says which shape it is:

| Section | A schema is named                                   | As                                        |
| ------- | --------------------------------------------------- | ----------------------------------------- |
| wire    | for the thing, or the part of a request it is       | `user`, `users`, `userPath`, `userBody`   |
| data    | with `Row` for a row, `Arguments` for what is taken | `userRow`, `userBareRow`, `userArguments` |
| form    | with `Form`                                         | `userForm`                                |

## The wire

```ts
import { user, userBody, userPath } from "@zoobzio/schema/wire";
import type { User, UserBody } from "@zoobzio/schema/types";
```

A model is what a response carries: `user`, `identity`, `role`, `view`,
with `users`, `identities`, `roles` and `views`, the lists. An input is one
part of a request, named for the thing and the part: `userPath` is the path
of one user, `userBody` what a write of one carries, `userDraft` a new one,
`userMeta` what the site keeps with them. `roleRecord` is a role as it is
written, with no scopes, and `roleBody` what a write of one carries.
`rolePath`, `roleScopePath`, `userRolePath` and `userScopePath` are the
paths of the roles and the scopes. `viewPath` names one view and
`viewsPath` the views of a list. `problem` is the body of every error.

Each schema says what it is through zod's `.meta()`: a `description` and
`examples`, which reach the OpenAPI document of an API built on it.

This entry imports zod and nothing else, so an app that checks what the API
answered carries no contract of the database.

## The data

```ts
import { userRow, userArguments, usersSchema } from "@zoobzio/schema/data";
import type { UserRow, UserArguments } from "@zoobzio/schema/types";
```

A row belongs to a query, not to a table, so a name here is one query's:

| Schema                 | Is                                                           |
| ---------------------- | ------------------------------------------------------------ |
| `userRow`              | the row of `users.fetch` and of `users.list`: with roles     |
| `userBareRow`          | the row of `users.create` and `users.update`: the table only |
| `userDraftArguments`   | what `users.create` takes                                    |
| `userArguments`        | what `users.update` takes                                    |
| `userMetaArguments`    | what `users.meta` takes                                      |
| `identityRow`          | the row of `identities.list`                                 |
| `identityKeyArguments` | what `identities.unlink` takes                               |
| `roleRow`              | the row of `users.roles.list`: with scopes                   |
| `roleBareRow`          | the row of `users.roles.save`                                |
| `roleArguments`        | what `users.roles.save` takes                                |
| `viewRow`              | the row of `views.list` and of `views.save`                  |
| `viewArguments`        | what `views.save` takes                                      |

`usersSchema` and `viewsSchema` are the whole of each preset, as
`defineSchema` of bezoar returns it. A query with no name above is reached
through them: `usersSchema.validators.queries["identities.claim"].arguments`.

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
cleared. `@zoobzio/utils/vm` turns a record into one, and one into the body
of a write.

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
  since the build of `@zoobzio/api` reads it.
- `pnpm test`: checks what each schema accepts and rejects, and holds the
  types of the data to those of the contracts.
