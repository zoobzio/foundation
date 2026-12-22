# @zoobzio/utils

## 0.1.19

### Patch Changes

- Updated dependencies []:
  - @zoobzio/schema@0.1.19

## 0.1.18

### Patch Changes

- Updated dependencies []:
  - @zoobzio/schema@0.1.18

## 0.1.17

### Patch Changes

- Updated dependencies [[`9a42abe`](https://github.com/zoobzio/foundation/commit/9a42abe17b98c1c3636d9e2e1ee92fb77cf319aa)]:
  - @zoobzio/schema@0.1.17

## 0.1.16

### Patch Changes

- [`6843d22`](https://github.com/zoobzio/foundation/commit/6843d228d988111abde82f5656b32f4684d4ea1e) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/schema` and `@zoobzio/utils` have the shapes of the pages of `@zoobzio/database`, and the transforms between them.

  On the wire, `page` is a page whole and `pageNode` one in the tree, with its `children` nested under it, each a node in turn; `publishedPage` and `publishedNode` are the two as a site reads them, with no status and no revision. `pageDraft`, `pageBody`, `pageContent` and `pageMove` are what the writes carry, `pagePath` the id of a page in a route, and `pageAddress` the path of one on the site. A page's `kind` is any text and its `config` any JSON object; its `regions` are held to lists of `block`, the envelope of a block as `@zoobzio/blocks` stores one, with an id that is one block's in its list. `pageForm` is what a form of a page holds.

  `toPage` and `toPublishedPage` make a page from a row. `toPageTree` and `toPublishedTree` take the rows of a tree and nest them into its root, each level in the order the query gave it. `toPageDraftArguments`, `toPageArguments`, `toPageContentArguments`, `toPageMoveArguments` and `toPublishedPageArguments` make what the queries take, and `toPageForm` and `toPageBody` go between a page and its form.

  `pages.write` of `@zoobzio/database` now returns no row when the page has been written since the revision it was given, in place of the page with a `stale` flag, so that the row of every write of a page is the same one: `pages.fetch` tells a page that is gone from one that moved on.

- Updated dependencies [[`6843d22`](https://github.com/zoobzio/foundation/commit/6843d228d988111abde82f5656b32f4684d4ea1e)]:
  - @zoobzio/schema@0.1.16

## 0.1.15

### Patch Changes

- Updated dependencies []:
  - @zoobzio/schema@0.1.15

## 0.1.14

### Patch Changes

- [`b3d97a4`](https://github.com/zoobzio/foundation/commit/b3d97a42e51ad25e290cc100217c752d10381863) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/utils` is the transforms between the shapes of `@zoobzio/schema`, each a pure function typed at both ends. `@zoobzio/utils/dto` turns a row into the model the API answers with: `toUser`, `toIdentity`, `toRole`, `toView`. `@zoobzio/utils/dao` turns what a request carries into the arguments a query takes: `toUserDraftArguments`, `toUserArguments`, `toUserMetaArguments`, `toRoleArguments`, `toViewArguments`. `@zoobzio/utils/vm` turns a record into what a form holds and back: `toUserForm`, `toUserBody`, `toRoleForm`, `toRoleBody`.

- Updated dependencies [[`b3d97a4`](https://github.com/zoobzio/foundation/commit/b3d97a42e51ad25e290cc100217c752d10381863)]:
  - @zoobzio/schema@0.1.14
