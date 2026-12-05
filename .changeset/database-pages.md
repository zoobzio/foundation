---
"@zoobzio/database": patch
---

`@zoobzio/database` has the pages of a site: a third migration and the queries under `pages`. One row is a page, and the pages are a tree whose shape is the site's addresses: a page is under another, its `slug` one step of its address, and its `path`, which a trigger keeps for it and for every page under it, the steps from the top down to it. The migration makes the root, the site's home at `/`, which is neither removed nor moved.

What a page is made of is a variant: `kind` names it, `config` is the variant's own settings, and `regions` is the page's blocks, each a list as `@zoobzio/blocks` holds one, under the name of the part of the page it fills. `pages.write` writes the three whole, over the `revision` its caller read, and answers `stale` with what the page holds now when it has been written since.

A page is a `draft` until it is `published`, and is on the site when it and every page above it are. `pages.published.tree` and `pages.published.resolve` are what a site reads, by a role granted `SELECT` on `pages` and nothing more; `pages.tree`, `fetch`, `create`, `update`, `write`, `publish`, `unpublish`, `move` and `delete` are what an admin runs.

An app on the preset gains the migration `@zoobzio/database/0003` on its next build, and its database a `pages` table: an app that already has a table of that name renames its own first.
