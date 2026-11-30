# @zoobzio/api

The API presets the foundation's apps share, as endpoints built by
[open-apiary](https://github.com/zoobzio/open-apiary). Each preset is one
feature: its endpoints over the queries of the matching preset of
[`@zoobzio/database`](../database/). An app's own API package names the
presets it wants, and its build serves their endpoints beside its own, in
one manifest and one OpenAPI document.

| Preset               | What it brings                                                            |
| -------------------- | ------------------------------------------------------------------------- |
| `@zoobzio/api/users` | The users of a site, their identities, and the roles and scopes they hold |
| `@zoobzio/api/views` | The saved views of a site's lists, each a caller's own. Stands on its own |

## Usage

```ts
// apiary.config.ts of the app's API package
import { defineConfig } from "@open-apiary/kit";

export default defineConfig({
  presets: ["@zoobzio/api/users", "@zoobzio/api/views"],
  security: "session",
  openapi: {
    components: {
      securitySchemes: {
        session: { type: "apiKey", in: "cookie", name: "session" },
      },
    },
  },
});
```

The app depends on `@zoobzio/api`, and on `open-apiary`, `zod` and `bezoar`,
which the presets take as peers so the server runs one copy of each. The
scopes of the endpoints bind to the `security` scheme of the app's config.
The app's `package.json` exports what its build writes, which the build
checks: its `contracts`, `services` and `types` among them, since the
presets bring some of each.

A preset reads the database through a contract and ships no class for it.
The app fills each with a class under its `services/`, one in a file, that
holds the query groups of its own database, which has them when its
`bezoar.config.ts` names the same presets:

```ts
// src/services/users.ts
import type { UsersDatabase } from "@zoobzio/api/users/types";

import { UsersDatabaseContract } from "@zoobzio/api/users/contracts";

import { db } from "../db";

export default class Users implements UsersDatabase {
  static readonly contract = UsersDatabaseContract;

  readonly users = db.users;
  readonly identities = db.identities;
}
```

```ts
// src/services/views.ts
import type { ViewsDatabase } from "@zoobzio/api/views/types";

import { ViewsDatabaseContract } from "@zoobzio/api/views/contracts";

import { db } from "../db";

export default class Views implements ViewsDatabase {
  static readonly contract = ViewsDatabaseContract;

  readonly views = db.views;
}
```

`implements` holds each class to the queries its preset runs, at compile
time: a database without them, or one scoped to a role that was not granted
them, does not fit. The server then registers nothing:

```ts
import bundle from "@acme/api";
import { makeApiary } from "open-apiary";

const apiary = makeApiary(bundle);
```

A database left unfilled is an `UnfilledContractsError` from
`apiary.check()`, which an integration runs as it mounts the API and every
call runs until it passes: the error names each open contract at once. `register` puts
a class under a contract in place of the bundle's, for a test that makes
its database as it runs.

An endpoint of the app replaces an endpoint of a preset with the same
method and route, or the same operation id. A handler of the app resolves
the contracts of a preset as the preset's handlers do.

An error is `{ error, message }`: a code to branch on, and a sentence.

What an endpoint accepts and answers with is declared in
[`@zoobzio/schema/wire`](../schema/#the-wire), where an app that calls the
API reads the same schemas. A row becomes a response, and a request the
arguments of a query, through the transforms of
[`@zoobzio/utils`](../utils/).

## users

Over [`@zoobzio/database/users`](../database/#users). A user comes back as
`{ id, email, name, picture, meta, disabledAt, createdAt, updatedAt, roles,
scopes }`, with every scope they have: those of their roles, and those
granted to them alone.

| Endpoint                              | Scope         | Does                                                              |
| ------------------------------------- | ------------- | ----------------------------------------------------------------- |
| `GET /users`                          | `users:read`  | Every user, in the order they were made                           |
| `POST /users`                         | `users:write` | Makes a user, invited by their email. 409 for an email in use     |
| `GET /users/{id}`                     | `users:read`  | One user                                                          |
| `PUT /users/{id}`                     | `users:write` | Writes the email, name and picture, each as given, null to clear  |
| `DELETE /users/{id}`                  | `users:write` | Removes a user and what is theirs                                 |
| `PUT /users/{id}/meta`                | `users:write` | Replaces what the site keeps with a user, whole                   |
| `PUT /users/{id}/disabled`            | `users:write` | Shuts a user out, and keeps them                                  |
| `DELETE /users/{id}/disabled`         | `users:write` | Lets a disabled user back in                                      |
| `GET /users/{id}/identities`          | `users:read`  | The ways a user signs in                                          |
| `DELETE /users/{id}/identities`       | `users:write` | Unlinks the identity the `issuer` and `subject` of the query name |
| `PUT /users/{id}/roles/{role}`        | `roles:write` | Gives a user a role                                               |
| `DELETE /users/{id}/roles/{role}`     | `roles:write` | Takes a role from a user                                          |
| `PUT /users/{id}/scopes/{scope}`      | `roles:write` | Grants a user a scope of their own                                |
| `DELETE /users/{id}/scopes/{scope}`   | `roles:write` | Takes back a scope granted to a user alone                        |
| `GET /roles`                          | `roles:read`  | The roles of the site, each with the scopes it grants             |
| `PUT /roles/{name}`                   | `roles:write` | Writes a role: a new one, or the description of one there is      |
| `DELETE /roles/{name}`                | `roles:write` | Removes a role, from the site and from everyone who held it       |
| `PUT /roles/{name}/scopes/{scope}`    | `roles:write` | Has a role grant a scope                                          |
| `DELETE /roles/{name}/scopes/{scope}` | `roles:write` | Has a role grant a scope no longer                                |

What a user may do is under `roles:write`, apart from `users:write`: a
caller who edits users does not thereby promote them, or themselves.

A `PUT` that adds is a 204 whether or not it changed anything. A `DELETE`
of what is not there is a 404, as is any call for a user or a role the site
does not have.

The preset has no endpoint that signs a user in. `identities.user`,
`claim`, `link` and `seen` are for the server's own sign-in, which runs
before there is a caller to authorize.

`PUT /users/{id}/meta` takes any JSON object. A site with a schema for its
meta writes that endpoint itself, which takes the place of this one.

## views

Over [`@zoobzio/database/views`](../database/#views), and the storage of
[`@zoobzio/views`](../../services/views/): a view comes back as `{ id, name,
payload, createdAt, updatedAt }`, the record its `load` takes.

| Endpoint                       | Does                                                      |
| ------------------------------ | --------------------------------------------------------- |
| `GET /views/{surface}`         | The caller's views of one list, in the order saved        |
| `PUT /views/{surface}/{id}`    | Writes a view, or gives one of theirs a new name, payload |
| `DELETE /views/{surface}/{id}` | Removes a view of theirs                                  |

No endpoint asks for a scope: a view is its caller's own, and each reaches
the views of the caller and no one else's. The server says who that is, as
`user` on the caller it builds from a request: the `id` that
`identities.user` returns. A caller without one is a 401.

```ts
const caller = { scopes: user.scopes, user: user.id };
```

The preset does not take the users preset in, as the views of the database
do. It serves no endpoint of the users, and an app names each it wants.

### Surfaces

The database holds a payload to no shape, so the API checks it before it
saves. `ViewSurfacesContract` is the contract of that: the schema of the payload
of each list, by surface. The preset ships a class that takes every surface
and any payload, and a site puts its own under `services/` to name its
lists:

```ts
// src/services/surfaces.ts
import type { ViewSurfaces } from "@zoobzio/api/views/types";

import { ViewSurfacesContract } from "@zoobzio/api/views/contracts";

const SCHEMAS: { [surface: string]: z.ZodType } = {
  orders: TABLE_VIEW_SCHEMA,
  customers: TABLE_VIEW_SCHEMA,
};

export default class Surfaces implements ViewSurfaces {
  static readonly contract = ViewSurfacesContract;

  schema = (surface: string) => SCHEMAS[surface];
}
```

A payload its schema refuses is a 400, and one it accepts is saved as the
schema returns it. A surface with no schema is a 404 at every endpoint. A
list returns each payload as stored: one saved before its schema changed is
for the client to set aside, as `@zoobzio/views` does.

## Layout

```
users.config.ts        the kit config of the users preset
views.config.ts        the kit config of the views preset
src/users/             the users preset, in the layout the kit fixes
  endpoints/           one endpoint in each file
  contracts/           UsersDatabaseContract
  types/               UsersDatabase
src/views/             the views preset
  endpoints/           one endpoint in each file
  contracts/           ViewsDatabaseContract, ViewSurfacesContract
  services/            AnyViewSurfaces, the class that fills the surfaces
  types/               ViewsDatabase, ViewSurfaces
src/lib/               the makers of the errors, the reading of a failed query,
                       and what the handlers of a preset share
.output/               each build (generated, not committed)
tests/                 each preset run over @bezoar/testing, and an app built on both
```

Each preset is the `source` of its config, so the kit takes its endpoints,
contracts, services and types from the directories of that name, and the
config names no file. `src/lib/` is outside both, and reaches a build
through the imports of its endpoints. The validators and the transforms are
not here: they are `@zoobzio/schema` and `@zoobzio/utils`.

The operation id of an endpoint is derived from its method and route, and
names its route module: `PUT /users/{id}/meta` is `putUsersByIdMeta`. An id
that has been released is not changed: a client generated from the document
follows it, and so does an app that replaces the endpoint.

## Scripts

- `pnpm build`: writes `.output/users`, then `.output/views`, and fails if
  the `exports` of `package.json` leave out a file of either. It also runs
  on install via `prepare`.
- `pnpm test`: runs the endpoints of each preset over a database of
  `@bezoar/testing`, and builds the app fixture on both.
