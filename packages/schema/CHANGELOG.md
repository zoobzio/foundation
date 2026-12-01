# @zoobzio/schema

## 0.1.15

### Patch Changes

- Updated dependencies []:
  - @zoobzio/database@0.1.15

## 0.1.14

### Patch Changes

- [`b3d97a4`](https://github.com/zoobzio/foundation/commit/b3d97a42e51ad25e290cc100217c752d10381863) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/schema` is the validators the foundation's apps share, as zod schemas, in sections that keep the two shapes of a thing apart. `@zoobzio/schema/wire` is what the API accepts and produces, written by hand: `user`, `userBody`, `userPath`, `identity`, `role`, `roleBody`, `view`, `viewBody`, and the rest, each with a description and examples. `@zoobzio/schema/data` is what is stored, built by bezoar from the contract of `@zoobzio/database` and named here: `userRow`, `userArguments`, `roleRow`, `viewRow`, `viewArguments`, with `databaseSchema` for every other query. `@zoobzio/schema/form` is what a form of a user or a role holds, and `@zoobzio/schema/types` the type each schema infers.

- Updated dependencies [[`7b6043f`](https://github.com/zoobzio/foundation/commit/7b6043f750b2884c073268d13aec80e667f69ebd)]:
  - @zoobzio/database@0.1.14
