# @zoobzio/database

## 0.1.19

## 0.1.18

## 0.1.17

## 0.1.16

### Patch Changes

- [`225e93a`](https://github.com/zoobzio/foundation/commit/225e93a4d36f47782d6fce5a681b456f70d208fa) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/database` has the pages of a site: a third migration and the queries under `pages`. One row is a page, and the pages are a tree whose shape is the site's addresses: a page is under another, its `slug` one step of its address, and its `path`, which a trigger keeps for it and for every page under it, the steps from the top down to it. The migration makes the root, the site's home at `/`, which is neither removed nor moved.

  What a page is made of is a variant: `kind` names it, `config` is the variant's own settings, and `regions` is the page's blocks, each a list as `@zoobzio/blocks` holds one, under the name of the part of the page it fills. `pages.write` writes the three whole, over the `revision` its caller read, and writes nothing, returning no row, when the page has been written since.

  A page is a `draft` until it is `published`, and is on the site when it and every page above it are. `pages.published.tree` and `pages.published.resolve` are what a site reads, by a role granted `SELECT` on `pages` and nothing more; `pages.tree`, `fetch`, `create`, `update`, `write`, `publish`, `unpublish`, `move` and `delete` are what an admin runs.

  An app on the preset gains the migration `@zoobzio/database/0003` on its next build, and its database a `pages` table: an app that already has a table of that name renames its own first.

- [`6843d22`](https://github.com/zoobzio/foundation/commit/6843d228d988111abde82f5656b32f4684d4ea1e) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/schema` and `@zoobzio/utils` have the shapes of the pages of `@zoobzio/database`, and the transforms between them.

  On the wire, `page` is a page whole and `pageNode` one in the tree, with its `children` nested under it, each a node in turn; `publishedPage` and `publishedNode` are the two as a site reads them, with no status and no revision. `pageDraft`, `pageBody`, `pageContent` and `pageMove` are what the writes carry, `pagePath` the id of a page in a route, and `pageAddress` the path of one on the site. A page's `kind` is any text and its `config` any JSON object; its `regions` are held to lists of `block`, the envelope of a block as `@zoobzio/blocks` stores one, with an id that is one block's in its list. `pageForm` is what a form of a page holds.

  `toPage` and `toPublishedPage` make a page from a row. `toPageTree` and `toPublishedTree` take the rows of a tree and nest them into its root, each level in the order the query gave it. `toPageDraftArguments`, `toPageArguments`, `toPageContentArguments`, `toPageMoveArguments` and `toPublishedPageArguments` make what the queries take, and `toPageForm` and `toPageBody` go between a page and its form.

  `pages.write` of `@zoobzio/database` now returns no row when the page has been written since the revision it was given, in place of the page with a `stale` flag, so that the row of every write of a page is the same one: `pages.fetch` tells a page that is gone from one that moved on.

## 0.1.15

## 0.1.14

### Patch Changes

- [`7b6043f`](https://github.com/zoobzio/foundation/commit/7b6043f750b2884c073268d13aec80e667f69ebd) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/database` is the database preset the foundation's apps share, as SQL built by `@bezoar/kit`. An app's database package names it in the `presets` of its `bezoar.config.ts` and its build carries the preset's migrations and queries beside its own.

  The preset is the users of a site: `users`, the `identities` each signs in with, keyed by issuer and subject, and `roles`, `user_roles`, `role_scopes` and `user_scopes`, with the queries that sign a user in (`identities.user`, `identities.claim`, `identities.link`) and manage users, roles and scopes. With them is the `views` table and `views.list`, `views.save` and `views.delete`, the storage of `@zoobzio/views`.
