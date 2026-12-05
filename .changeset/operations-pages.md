---
"@zoobzio/operations": patch
"@zoobzio/patents": patch
---

`@zoobzio/operations` has the endpoints over the pages of `@zoobzio/database`, and `@zoobzio/patents` the two scopes they ask for, `pages:read` and `pages:write`.

Whoever keeps a site reads and writes its pages under `/pages`: `GET /pages` is the tree, nested, and a page is made, read, updated, removed, published, unpublished and moved by its id. What a page is made of, its kind, the kind's config and its blocks, is written whole by `PUT /pages/{id}/content`, over the revision its caller read: a page written since is a 409 `page_stale` that carries the revision it has come to. The other refusals are `page_not_found`, `path_taken`, `page_root`, `page_held` and `page_within`.

A site reads what it shows under `/published`, with no caller: `GET /published/tree` is the tree of the pages that are on the site, and `GET /published/page?path=` the page at a path. They resolve a provider of their own, `PublishedPagesContract`, so an API whose visitors read by a role of their own fills it over that role's queries. `PagesContract` is the provider of the rest.

**An app on the preset changes two things.** The `Database` of the preset now has the `pages` group, so the class an app puts under `DatabaseContract` holds `readonly pages = db.pages`. And its contract package lists `pages:read` and `pages:write`, which come with `@zoobzio/patents`, and grants them to the roles that keep the site.
