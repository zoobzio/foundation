# @zoobzio/operations

## 0.1.19

### Patch Changes

- Updated dependencies []:
  - @zoobzio/database@0.1.19
  - @zoobzio/schema@0.1.19
  - @zoobzio/utils@0.1.19

## 0.1.18

### Patch Changes

- Updated dependencies []:
  - @zoobzio/database@0.1.18
  - @zoobzio/schema@0.1.18
  - @zoobzio/utils@0.1.18

## 0.1.17

### Patch Changes

- [`9a42abe`](https://github.com/zoobzio/foundation/commit/9a42abe17b98c1c3636d9e2e1ee92fb77cf319aa) Thanks [@zoobzio](https://github.com/zoobzio)! - A JSON value is one named model, `Json`, in place of a new recursive validator at each place one is held.

  In `@zoobzio/schema`, the `payload` and `draw` of a block and the `payload` of a view's save share one validator, registered under the id `Json`, where each called `z.json()` for its own. A document names it once and refers to it, so the schema of a JSON value no longer recurses inline.

  `@zoobzio/operations` exports the types of its OpenAPI document at `@zoobzio/operations/openapi`, and is built on `open-apiary` 0.0.8.

- Updated dependencies [[`9a42abe`](https://github.com/zoobzio/foundation/commit/9a42abe17b98c1c3636d9e2e1ee92fb77cf319aa)]:
  - @zoobzio/schema@0.1.17
  - @zoobzio/utils@0.1.17
  - @zoobzio/database@0.1.17

## 0.1.16

### Patch Changes

- [`64f9353`](https://github.com/zoobzio/foundation/commit/64f9353ab675231713e854f9c7ef35634a8a7e34) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/operations` has the endpoints over the pages of `@zoobzio/database`, and `@zoobzio/patents` the two scopes they ask for, `pages:read` and `pages:write`.

  Whoever keeps a site reads and writes its pages under `/pages`: `GET /pages` is the tree, nested, and a page is made, read, updated, removed, published, unpublished and moved by its id. What a page is made of, its kind, the kind's config and its blocks, is written whole by `PUT /pages/{id}/content`, over the revision its caller read: a page written since is a 409 `page_stale` that carries the revision it has come to. The other refusals are `page_not_found`, `path_taken`, `page_root`, `page_held` and `page_within`.

  A site reads what it shows under `/published`, with no caller: `GET /published/tree` is the tree of the pages that are on the site, and `GET /published/page?path=` the page at a path. They resolve a provider of their own, `PublishedPagesContract`, so an API whose visitors read by a role of their own fills it over that role's queries. `PagesContract` is the provider of the rest.

  **An app on the preset changes two things.** The `Database` of the preset now has the `pages` group, so the class an app puts under `DatabaseContract` holds `readonly pages = db.pages`. And its contract package lists `pages:read` and `pages:write`, which come with `@zoobzio/patents`, and grants them to the roles that keep the site.

- Updated dependencies [[`225e93a`](https://github.com/zoobzio/foundation/commit/225e93a4d36f47782d6fce5a681b456f70d208fa), [`6843d22`](https://github.com/zoobzio/foundation/commit/6843d228d988111abde82f5656b32f4684d4ea1e)]:
  - @zoobzio/database@0.1.16
  - @zoobzio/schema@0.1.16
  - @zoobzio/utils@0.1.16

## 0.1.15

### Patch Changes

- [`e5a4067`](https://github.com/zoobzio/foundation/commit/e5a4067fb8a5455049c8fe4238e3022e032945e7) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/operations` is built by `@open-apiary/kit` 0.0.6, and takes its names. An app on the preset needs `open-apiary` 0.0.6 or later, and follows the same renames in its own source.

  - **Breaking:** the exports `./services` and `./errors` are `./providers` and `./exceptions`, and the manifest lists `providers` and `exceptions`. A class that fills a contract of the preset goes under `src/providers/`.
  - **Breaking:** the classes of open-apiary the preset throws are `NotFoundException` and `UnauthorizedException`, declared with `withExceptions`. `UserNotFound`, `RoleNotFound` and `EmailTaken` keep their names and their codes.
  - **Breaking:** the interfaces of the contracts are `UsersProvider`, `RolesProvider` and `ViewsProvider`, where they were `UsersService`, `RolesService` and `ViewsService`.
  - The scopes of the preset are checked against `@zoobzio/patents`: `withScopes` takes no other in the source, by the `Vocabulary` of open-apiary, and the build fails for an endpoint that asks for one the patents do not name.

- Updated dependencies []:
  - @zoobzio/database@0.1.15
  - @zoobzio/schema@0.1.15
  - @zoobzio/utils@0.1.15

## 0.1.14

### Patch Changes

- [`176ffc8`](https://github.com/zoobzio/foundation/commit/176ffc8b17ceb8dc010cd4b3d8a68243dbf3430d) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/operations` is the API preset the foundation's apps share, as endpoints built by `@open-apiary/kit`. An app's API package names it in the `presets` of its `apiary.config.ts` and its build serves the preset's endpoints beside its own. The preset is laid out as the kit fixes it, its endpoints, contracts, services and types each in a directory of `src/`, and reads the database through a contract it leaves open: `DatabaseContract`, of a `Database`, the type `@zoobzio/operations/types` exports. The API that takes the preset fills it with a class under its own `services/` that holds the query groups of its database, which has them when it is built on `@zoobzio/database`. The validators of the endpoints are those of `@zoobzio/schema/wire`, and a row becomes a response through the transforms of `@zoobzio/utils`.

  The preset serves the users of a site: `/users` with a user's profile, meta, disabling and identities under `users:read` and `users:write`, and the roles and scopes a user holds and `/roles` with the scopes each grants under `roles:read` and `roles:write`. It serves the saved views of a site's lists too, the storage of `@zoobzio/views`: `GET /views/{surface}` and `PUT` and `DELETE /views/{surface}/{id}`, each over the views of the caller, whom the server names as `user`, a member the preset declares on the `Caller` of open-apiary. The preset takes any list and any JSON payload, and a site that names its lists or has a schema for a payload replaces the `PUT` with an endpoint of its own that checks first.

  An endpoint resolves a service and returns what it does: `UsersContract`, `RolesContract` and `ViewsContract`, each filled by a class of the preset over the database, which an API replaces with one under its `services/` and resolves from its own handlers. The views are scoped to the call, and reach those of its caller alone. Each extends the `Service` of open-apiary and writes to the log of the API: a `debug` line of each call and an `info` line of each change to a user or a role, with ids and no email, meta or payload.

  An error is the problem details object of open-apiary. The preset has three classes of its own, which `@zoobzio/operations/errors` exports: `UserNotFound` and `RoleNotFound`, each a 404 that carries what was named, and `EmailTaken`, a 409. Every other error is a class of open-apiary, `NotFoundError` or `UnauthorizedError`, and each endpoint declares the ones it answers with.

- Updated dependencies [[`7b6043f`](https://github.com/zoobzio/foundation/commit/7b6043f750b2884c073268d13aec80e667f69ebd), [`b3d97a4`](https://github.com/zoobzio/foundation/commit/b3d97a42e51ad25e290cc100217c752d10381863), [`b3d97a4`](https://github.com/zoobzio/foundation/commit/b3d97a42e51ad25e290cc100217c752d10381863)]:
  - @zoobzio/database@0.1.14
  - @zoobzio/schema@0.1.14
  - @zoobzio/utils@0.1.14
