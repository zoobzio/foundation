---
"@zoobzio/schema": patch
---

`@zoobzio/schema` is the validators the foundation's apps share, as zod schemas, in sections that keep the two shapes of a thing apart. `@zoobzio/schema/wire` is what the API accepts and produces, written by hand: `user`, `userBody`, `userPath`, `identity`, `role`, `roleBody`, `view`, `viewBody`, `problem` and the rest, each with a description and examples. `@zoobzio/schema/data` is what is stored, built by bezoar from the contracts of `@zoobzio/database` and named here: `userRow`, `userBareRow`, `userArguments`, `roleRow`, `viewRow`, `viewArguments`, with `usersSchema` and `viewsSchema` for every other query. `@zoobzio/schema/form` is what a form of a user or a role holds, and `@zoobzio/schema/types` the type each schema infers.
