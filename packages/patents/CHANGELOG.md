# @zoobzio/patents

## 0.1.19

## 0.1.18

## 0.1.17

## 0.1.16

### Patch Changes

- [`64f9353`](https://github.com/zoobzio/foundation/commit/64f9353ab675231713e854f9c7ef35634a8a7e34) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/operations` has the endpoints over the pages of `@zoobzio/database`, and `@zoobzio/patents` the two scopes they ask for, `pages:read` and `pages:write`.

  Whoever keeps a site reads and writes its pages under `/pages`: `GET /pages` is the tree, nested, and a page is made, read, updated, removed, published, unpublished and moved by its id. What a page is made of, its kind, the kind's config and its blocks, is written whole by `PUT /pages/{id}/content`, over the revision its caller read: a page written since is a 409 `page_stale` that carries the revision it has come to. The other refusals are `page_not_found`, `path_taken`, `page_root`, `page_held` and `page_within`.

  A site reads what it shows under `/published`, with no caller: `GET /published/tree` is the tree of the pages that are on the site, and `GET /published/page?path=` the page at a path. They resolve a provider of their own, `PublishedPagesContract`, so an API whose visitors read by a role of their own fills it over that role's queries. `PagesContract` is the provider of the rest.

  **An app on the preset changes two things.** The `Database` of the preset now has the `pages` group, so the class an app puts under `DatabaseContract` holds `readonly pages = db.pages`. And its contract package lists `pages:read` and `pages:write`, which come with `@zoobzio/patents`, and grants them to the roles that keep the site.

## 0.1.15

### Patch Changes

- [`71aa382`](https://github.com/zoobzio/foundation/commit/71aa3823e064ebe7a4c158b8127c2b5c0d05f13a) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/patents` is the authorization preset the foundation's apps share, built by `@letters-patent/kit`. An app's contract package names it in the `presets` of its `patent.config.ts` and its build carries the preset's scopes and claims ahead of its own, in one contract and one `resource.json`.

  The preset is the four scopes the endpoints of `@zoobzio/operations` check, `users:read`, `users:write`, `roles:read` and `roles:write`, each described for a consent screen or an admin console, and the claims a user of `@zoobzio/database` is known by: `email`, `email_verified`, `name` and `picture`, each requested and none required. It names no role, no issuer and no resource: those are each site's to say. It needs `@letters-patent/kit` 0.0.5 or later in the app that extends it.
