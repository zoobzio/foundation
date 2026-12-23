# @zoobzio/operations

The API preset the foundation's apps share, as endpoints built by
[open-apiary](https://github.com/zoobzio/open-apiary): the endpoints every
app has, over the queries of the preset of
[`@zoobzio/database`](../database/). An app's own API package names the
preset, and its build serves the preset's endpoints beside its own, in one
manifest and one OpenAPI document.

| Part    | What it brings                                                            |
| ------- | ------------------------------------------------------------------------- |
| `users` | The users of a site, their identities, and the roles and scopes they hold |
| `views` | The saved views of a site's lists, each a caller's own                    |
| `pages` | The pages of a site: the tree whoever keeps it writes, and what it shows  |

## Usage

```ts
// apiary.config.ts of the app's API package
import { defineConfig } from "@open-apiary/kit";

export default defineConfig({
  presets: ["@zoobzio/operations"],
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

The app depends on `@zoobzio/operations`, and on `open-apiary`, `zod` and `bezoar`,
which the preset takes as peers so the server runs one copy of each. The
scopes of the endpoints bind to the `security` scheme of the app's config.
The app's `package.json` exports what its build writes, which the build
checks: its `contracts`, `exceptions`, `providers` and `types` among them, since the
preset brings some of each.

### Providers

An endpoint of the preset holds no logic of its own: it resolves a provider
and returns what a method of it does. A provider answers with what the API
answers with, and throws the exception of what is not there.

| Contract                 | Interface                | Class of the preset      | Lifetime  | Is                                           |
| ------------------------ | ------------------------ | ------------------------ | --------- | -------------------------------------------- |
| `UsersContract`          | `UsersProvider`          | `DatabaseUsers`          | singleton | The users, their identities, roles, scopes   |
| `RolesContract`          | `RolesProvider`          | `DatabaseRoles`          | singleton | The roles, and the scopes each grants        |
| `ViewsContract`          | `ViewsProvider`          | `CallerViews`            | lifetime  | The views of the caller, and no one else's   |
| `PagesContract`          | `PagesProvider`          | `DatabasePages`          | singleton | The pages of the site, the drafts among them |
| `PublishedPagesContract` | `PublishedPagesProvider` | `DatabasePublishedPages` | singleton | The pages that are on the site, read alone   |
| `DatabaseContract`       | `Database`               | none                     | singleton | The query groups of the app's database       |

`CallerViews` is per lifetime: each call builds its own from the context of the
call, so it knows the caller and no method takes a user. It throws an
`UnauthorizedException` when built for a call with no caller.

Each class extends the `Provider` of open-apiary, which gives it the
context it was built with as `this.ctx` and the log of the API as
`this.log`. Each reaches the database on its own, by a resolve of
`DatabaseContract`, and throws an exception class directly, the same one its
endpoints declare in `withExceptions`:

```ts
if (row === null) {
  throw new UserNotFound({ id }, `no user with id ${id}`);
}
```

What the providers write to `this.log`:

| Level   | Line                                                 | When                                                                      |
| ------- | ---------------------------------------------------- | ------------------------------------------------------------------------- |
| `debug` | `users.fetch`, `views.save`, …                       | Each call of a method, with the ids it was given                          |
| `info`  | `users.created`, `roles.granted`, `pages.written`, … | Each change to a user, a role, what either may do, or a page              |
| `warn`  | `views.anonymous`                                    | The views built for a call with no caller: an endpoint without `withAuth` |

A line carries ids, role names and scopes, and no email, meta or payload.
The views write `debug` lines alone: a view is its caller's own, and saved
often. The log is that of open-apiary, under its `LogContract`: its
`StdoutLog` writes no line under `info`, and an app puts its own class
under the contract to set a level or to write elsewhere.

A handler of the app resolves the same providers, and a class of the app
under its `providers/` with one of these contracts replaces the preset's,
for every endpoint that resolves it:

```ts
const user = await ctx.resolve(UsersContract).fetch(id);
```

The providers read the database through one contract, and the preset ships
no class for it. The app fills it with a class under its `providers/` that holds the
query groups of its own database, which has them when its
`bezoar.config.ts` names `@zoobzio/database`:

```ts
// src/providers/database.ts
import type { Database } from "@zoobzio/operations/types";

import { DatabaseContract } from "@zoobzio/operations/contracts";

import { db } from "../db";

export default class AppDatabase implements Database {
  static readonly contract = DatabaseContract;

  readonly users = db.users;
  readonly identities = db.identities;
  readonly views = db.views;
  readonly pages = db.pages;
}
```

`implements` holds the class to the queries the preset runs, at compile
time: a database without them, or one scoped to a role that was not granted
them, does not fit. The server then registers nothing:

```ts
import bundle from "@acme/operations";
import { makeApiary } from "open-apiary";

const apiary = makeApiary(bundle);
```

A database left unfilled is an `UnfilledContractsError` from
`apiary.check()`, which an integration runs as it mounts the API and every
call runs until it passes: the error names the open contract. `register` puts
a class under a contract in place of the bundle's, for a test that makes
its database as it runs.

An endpoint of the app replaces an endpoint of the preset with the same
method and route, or the same operation id. A handler of the app resolves
the contracts of the preset as the preset's handlers do.

An exception is a problem details object, as open-apiary answers with it:
`{ type, title, status, detail, code }`, with `code` to branch on and
`detail` a sentence. The preset has three classes of its own, under
`src/exceptions/`, for what a client tells apart:

| Class          | Status | `code`           | Carries | Is                               |
| -------------- | ------ | ---------------- | ------- | -------------------------------- |
| `UserNotFound` | 404    | `user_not_found` | `id`    | No user has the id               |
| `RoleNotFound` | 404    | `role_not_found` | `name`  | The site has no role of the name |
| `EmailTaken`   | 409    | `email_taken`    | nothing | A user has the email already     |

`PUT /users/{id}/roles/{role}` answers with either of the first two, and
the code says which the site does not have. Every other 404 is the
`not_found` of open-apiary: an identity, a grant or a view that is not
there, at a route that names it. An API imports the classes from
`@zoobzio/operations/exceptions`, to throw one in a handler of its own or to declare
it in `withExceptions`.

Every endpoint requires a caller, and a request with none is a 401. The
preset declares what it reads of one, the id of the user who calls, on the
`Caller` of open-apiary, so the server that builds a caller is held to it:

```ts
const caller = { scopes: user.scopes, user: user.id };
```

What an endpoint accepts and answers with is declared in
[`@zoobzio/schema/wire`](../schema/#the-wire), where an app that calls the
API reads the same schemas. A row becomes a response, and a request the
arguments of a query, through the transforms of
[`@zoobzio/utils`](../utils/).

## users

Over the [users](../database/#users) of the database. A user comes back as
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
| `GET /users/{id}/identities`          | `users:read`  | The ways a user signs in. Empty for an id no user has             |
| `DELETE /users/{id}/identities`       | `users:write` | Unlinks the identity the `issuer` and `subject` of the query name |
| `PUT /users/{id}/roles/{role}`        | `roles:write` | Gives a user a role                                               |
| `DELETE /users/{id}/roles/{role}`     | `roles:write` | Takes a role from a user                                          |
| `PUT /users/{id}/scopes/{scope}`      | `roles:write` | Grants a user a scope of their own                                |
| `DELETE /users/{id}/scopes/{scope}`   | `roles:write` | Takes back a scope granted to a user alone                        |
| `GET /roles`                          | `roles:read`  | The roles of the site, each with the scopes it grants             |
| `PUT /roles/{name}`                   | `roles:write` | Writes a role, new or described again, and answers with it whole  |
| `DELETE /roles/{name}`                | `roles:write` | Removes a role, from the site and from everyone who held it       |
| `PUT /roles/{name}/scopes/{scope}`    | `roles:write` | Has a role grant a scope                                          |
| `DELETE /roles/{name}/scopes/{scope}` | `roles:write` | Has a role grant a scope no longer                                |

What a user may do is under `roles:write`, apart from `users:write`: a
caller who edits users does not thereby promote them, or themselves.

The four scopes are those of the preset of
[`@zoobzio/patents`](../patents/): an app whose letters-patent contract
extends it has them in its `Scope` union and its `resource.json`, each
with a description.

The preset is held to them twice. `src/vocabulary.d.ts` declares them as
the `Vocabulary` of open-apiary, so `withScopes` takes no other in the
source, and `apiary.config.ts` lists them as its `scopes`, so the build
fails for an endpoint that asks for one the patents do not name. The
declaration is outside the layout of the kit and is not shipped: an app
declares the vocabulary of its own contract, and lists its own `scopes`,
which its build checks the endpoints of the preset against too.

A `PUT` that adds is a 204 whether or not it changed anything. A `DELETE`
of what is not there is a 404, as is any call for a user or a role the site
does not have, but for the list of identities, which is empty.

The preset has no endpoint that signs a user in. `identities.user`,
`claim`, `link` and `seen` are for the server's own sign-in, which runs
before there is a caller to authorize.

`PUT /users/{id}/meta` takes any JSON object. A site with a schema for its
meta writes that endpoint itself, which takes the place of this one.

## views

Over the [views](../database/#views) of the database, and the storage of
[`@zoobzio/views`](../../services/views/): a view comes back as `{ id, name,
payload, createdAt, updatedAt }`, the record its `load` takes.

| Endpoint                       | Does                                                      |
| ------------------------------ | --------------------------------------------------------- |
| `GET /views/{surface}`         | The caller's views of one list, in the order saved        |
| `PUT /views/{surface}/{id}`    | Writes a view, or gives one of theirs a new name, payload |
| `DELETE /views/{surface}/{id}` | Removes a view of theirs                                  |

No endpoint asks for a scope: a view is its caller's own, and each reaches
the views of the caller and no one else's, by the `user` of the caller.
Each requires a caller all the same, and is a 401 without one.

### Lists and payloads

The preset takes any name for a list and any JSON value for a payload,
and the database holds a payload to no shape. `GET` answers a list no one
saved a view of with none. A site that names its lists, or has a schema
for the payload of each, writes the `PUT` itself, which takes the place of
the preset's, and saves through the same provider:

```ts
// src/endpoints/putViewsBySurfaceById.ts
import { ViewsContract } from "@zoobzio/operations/contracts";
import { view, viewBody, viewId } from "@zoobzio/schema/wire";

const PAYLOADS = { orders: TABLE_VIEW, customers: TABLE_VIEW };

const path = z.object({ surface: z.enum(["orders", "customers"]), id: viewId });

export default apiary
  .PUT("/views/{surface}/{id}", { path, body: viewBody }, view)
  .withAuth()
  .handle((ctx, input) => {
    const payload = PAYLOADS[input.path.surface].safeParse(input.body.payload);
    if (!payload.success) {
      throw new BadRequestException(z.prettifyError(payload.error));
    }
    return ctx
      .resolve(ViewsContract)
      .save(input.path, { ...input.body, payload: payload.data });
  })
  .withExceptions(BadRequestException);
```

A list returns each payload as stored: one saved before its schema changed
is for the client to set aside, as `@zoobzio/views` does.

## pages

Over the [pages](../database/#pages) of the database: a tree of pages,
each addressed by its path and holding the blocks it is made of. Two sets
of endpoints read it, for its two readers.

### Keeping the site

| Endpoint                       | Scope         | Does                                                             |
| ------------------------------ | ------------- | ---------------------------------------------------------------- |
| `GET /pages`                   | `pages:read`  | The tree: the root, every page nested under the one it is under  |
| `POST /pages`                  | `pages:write` | Makes a draft under a page, after those there. The status is 201 |
| `GET /pages/{id}`              | `pages:read`  | One page, with what it is made of                                |
| `PUT /pages/{id}`              | `pages:write` | Writes the slug, title, description and whether a menu lists it  |
| `DELETE /pages/{id}`           | `pages:write` | Removes a page that holds none. The status is 204                |
| `PUT /pages/{id}/content`      | `pages:write` | Writes the kind, config and blocks, whole, over a revision       |
| `PUT /pages/{id}/published`    | `pages:write` | Publishes a page                                                 |
| `DELETE /pages/{id}/published` | `pages:write` | Makes a page a draft again, and takes all under it off the site  |
| `PUT /pages/{id}/position`     | `pages:write` | Moves a page under another, to an index, with all under it       |

The tree is one node, the root, and each node holds its `children` in
their order: a client draws it as it comes. A node says what its page is
known by and where it stands, and a page is read whole by its id.

What a page is known by and what it is made of are written apart, since
they are edited apart: a form saves the first, and an editor of blocks the
second, often. A write of the content names the `revision` it was made
over:

```ts
const answer = await api.respond(
  "putPagesByIdContent",
  { path: { id }, body: { kind, config, regions, revision: page.revision } },
  caller,
);
// 200, the page at its next revision; or 409 `page_stale`, with nothing
// written and the `revision` the page has come to.
```

A body with no revision writes over whatever is held. Only a write of the
content moves the revision on, so a form saved in one tab is no conflict
with an editor in another.

What the endpoints refuse, each a problem details object by its code:

| Code             | Status | When                                                                            |
| ---------------- | ------ | ------------------------------------------------------------------------------- |
| `page_not_found` | 404    | No page has the id. It carries the `id`: the page, or the one to be under       |
| `path_taken`     | 409    | A page there has the slug already: on a create, an update or a move             |
| `page_stale`     | 409    | The content was written since the revision named. It carries the `revision` now |
| `page_root`      | 409    | The root was to be removed, moved, or given a slug                              |
| `page_held`      | 409    | The page to remove holds others. It carries `held`, how many                    |
| `page_within`    | 409    | The page was to be moved under itself, or a page under it                       |

### Reading the site

| Endpoint                     | Scope | Does                                                            |
| ---------------------------- | ----- | --------------------------------------------------------------- |
| `GET /published/tree`        | none  | The tree of the pages on the site: what a menu and a build read |
| `GET /published/page?path=…` | none  | The page on the site a path answers to, with what it is made of |

Neither asks for a caller, and neither is behind `withAuth`: a visitor
reads them. A page is on the site when it and every page above it are
published, so these answer with no draft, and with neither a status nor a
revision. A path no page is at is a 404, as is one whose page is a draft
or under one, and a visitor is not told which. `GET /published/tree` is a
404 while the home of the site is a draft: the site shows no page. A
slash at the end of a `path` is not part of it.

A page whose slug is a parameter, `:id`, answers every address that has
one step there: `GET /published/page?path=/people/ada` is the page stored
at `/people/:id`, with `params` `{ "id": "ada" }` beside its own `path`.
A page at that very path is taken first, and `params` is empty for a page
whose path holds no parameter. So a site draws every address with one
route: it asks for the page there, and hands the `params` to the page's
blocks as their context.

They resolve a provider of their own, `PublishedPagesContract`, which
reads and never writes. The class of the preset reads through the
database of the API. A site whose visitors read by a role of their own,
one granted `SELECT` on `pages` and nothing more, puts a class of its own
under the contract, over the queries of that role:

```ts
// src/providers/published.ts
import type { PublishedPagesProvider } from "@zoobzio/operations/types";

import { PublishedPagesContract } from "@zoobzio/operations/contracts";
import { toPublishedPageArguments } from "@zoobzio/utils/dao";
import { toPublishedPage, toPublishedTree } from "@zoobzio/utils/dto";
import { NotFoundException } from "open-apiary";

import { visitors } from "../db";

export default class VisitorPages implements PublishedPagesProvider {
  static readonly contract = PublishedPagesContract;

  async tree() {
    const tree = toPublishedTree(await visitors.pages.published.tree());
    if (tree === null) throw new NotFoundException("the site shows no page");
    return tree;
  }

  async resolve(path: string) {
    const row = await visitors.pages.published.resolve.first(
      toPublishedPageArguments({ path }),
    );
    if (row === null) throw new NotFoundException(`no page at ${path}`);
    return toPublishedPage(row);
  }
}
```

### Kinds and blocks

The preset takes any `kind`, any JSON object for a `config`, and any
block that has the envelope of one, `{ id, type, payload }` with an id
that is one block's in its list. Which kinds a site has, what the config
of each holds, and what the payload of a type of block holds are in the
site's own code: its kinds and its adapters. A site that holds a page to
them writes the `PUT /pages/{id}/content` itself, which takes the place of
the preset's, and writes through the same provider:

```ts
// src/endpoints/putPagesByIdContent.ts
import { PagesContract } from "@zoobzio/operations/contracts";
import { PageNotFound, PageStale } from "@zoobzio/operations/exceptions";
import { page, pageContent, pagePath } from "@zoobzio/schema/wire";

export default apiary
  .PUT("/pages/{id}/content", { path: pagePath, body: pageContent }, page)
  .handle((ctx, input) => {
    const content = CONTENT.safeParse(input.body); // the site's own schema
    if (!content.success) {
      throw new BadRequestException(z.prettifyError(content.error));
    }
    return ctx.resolve(PagesContract).write(input.path.id, content.data);
  })
  .withExceptions(PageNotFound, PageStale, BadRequestException)
  .withScopes("pages:write");
```

`POST /pages` takes the same three, and is replaced the same way. A page
comes back with what it holds as stored: a block of a type the site no
longer has, or a payload its schema no longer reads, is for whatever
draws the page to set aside, as [`@zoobzio/blocks`](../../services/blocks/)
does.

## Layout

```
apiary.config.ts       the kit config of the preset
src/                   the preset, in the layout the kit fixes
  endpoints/           users.ts, roles.ts, views.ts, pages.ts and published.ts, each endpoint a named export
  contracts/           one contract in each file
  exceptions/          UserNotFound, EmailTaken, RoleNotFound, and those of the pages
  providers/           the classes of the users, the roles, the views and the pages
  types/               the interface of each contract, and the `user` of a Caller
  vocabulary.d.ts      the scopes `withScopes` takes: those of @zoobzio/patents
.output/               the build (generated, not committed)
tests/                 each part run over @bezoar/testing, and an app built on the preset
```

The kit takes the endpoints, contracts, exceptions, providers and types from the
directories of that name, and the config names no file. The validators and the transforms are
not here: they are `@zoobzio/schema` and `@zoobzio/utils`.

The operation id of an endpoint is derived from its method and route, and
names its route module: `PUT /users/{id}/meta` is `putUsersByIdMeta`. An id
that has been released is not changed: a client generated from the document
follows it, and so does an app that replaces the endpoint.

## Scripts

- `pnpm build`: writes `.output`, and fails if the `exports` of
  `package.json` leave out a file of it. It also runs on install via
  `prepare`.
- `pnpm test`: runs the endpoints of the preset over a database of
  `@bezoar/testing`, and builds the app fixture on it.
