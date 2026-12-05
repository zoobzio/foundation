---
"@zoobzio/schema": patch
"@zoobzio/utils": patch
"@zoobzio/database": patch
---

`@zoobzio/schema` and `@zoobzio/utils` have the shapes of the pages of `@zoobzio/database`, and the transforms between them.

On the wire, `page` is a page whole and `pageNode` one in the tree, with its `children` nested under it, each a node in turn; `publishedPage` and `publishedNode` are the two as a site reads them, with no status and no revision. `pageDraft`, `pageBody`, `pageContent` and `pageMove` are what the writes carry, `pagePath` the id of a page in a route, and `pageAddress` the path of one on the site. A page's `kind` is any text and its `config` any JSON object; its `regions` are held to lists of `block`, the envelope of a block as `@zoobzio/blocks` stores one, with an id that is one block's in its list. `pageForm` is what a form of a page holds.

`toPage` and `toPublishedPage` make a page from a row. `toPageTree` and `toPublishedTree` take the rows of a tree and nest them into its root, each level in the order the query gave it. `toPageDraftArguments`, `toPageArguments`, `toPageContentArguments`, `toPageMoveArguments` and `toPublishedPageArguments` make what the queries take, and `toPageForm` and `toPageBody` go between a page and its form.

`pages.write` of `@zoobzio/database` now returns no row when the page has been written since the revision it was given, in place of the page with a `stale` flag, so that the row of every write of a page is the same one: `pages.fetch` tells a page that is gone from one that moved on.
