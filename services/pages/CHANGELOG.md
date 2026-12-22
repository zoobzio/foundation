# @zoobzio/pages

## 0.1.19

### Patch Changes

- Updated dependencies [[`7cbe131`](https://github.com/zoobzio/foundation/commit/7cbe13136bbab4f16de4220f96e387edb71a78e9), [`955547f`](https://github.com/zoobzio/foundation/commit/955547f5db1aebb15b9a8ba615d46dfa7b6feba5)]:
  - @zoobzio/blocks@0.1.19
  - @zoobzio/kit@0.1.19

## 0.1.18

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.18
  - @zoobzio/blocks@0.1.18

## 0.1.17

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.17
  - @zoobzio/blocks@0.1.17

## 0.1.16

### Patch Changes

- [`699516d`](https://github.com/zoobzio/foundation/commit/699516df1cfbe752939e500d8d56362c9077c4c4) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/pages` is the headless service an admin edits the pages of a site through: the tree, the page that is open, a draft of what it is made of, and the lifecycle around them. It stores nothing: each read and write is an action of its wiring, in the shapes the endpoints of `@zoobzio/operations` answer with.

  A page is made as a kind. `Kinds` is the app's registry of them, extended by declaration merging, and `defineKind` makes one from a Zod schema of its config and the names of the regions it draws, each a list of blocks. `readPage` reads what a page is made of through its kind, with no service: the config through the schema, a list for each region the kind draws, and the lists it holds and does not draw. It is what a site draws a page it was handed with.

  The service holds a draft of the open page and says whether it has `drifted` from what was saved. `fill`, `edit` and `recast` write it, and a recast keeps every region, so one back loses nothing. `save` stores it over the revision that was read: a page written since is held as a `conflict`, settled by `save({ overwrite: true })` or by `refresh()`. `create`, `update`, `move`, `remove`, `publish` and `unpublish` change the tree.

- Updated dependencies []:
  - @zoobzio/kit@0.1.16
  - @zoobzio/blocks@0.1.16
