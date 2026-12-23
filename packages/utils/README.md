# @zoobzio/utils

The transforms between the shapes of [`@zoobzio/schema`](../schema/): the
row the database returns, the model the API answers with, what a request
carries, the arguments a query takes, and what a form holds. Every app that
reads the preset of [`@zoobzio/database`](../database/) and speaks the
shapes of [`@zoobzio/operations`](../operations/) runs the same ones, declared once here.

A transform is a pure function, typed at both ends by the schema. Nothing
here touches a connection, a request or the runtime.

## Layout

```
src/dto/        a row into the model the API answers with, one file per kind
  user.ts       toUser: any row of the users into a User
  identity.ts   toIdentity: a row of the identities into an Identity
  role.ts       toRole: a row of the roles into a Role
  view.ts       toView: a row of the views into a View
  page.ts       toPage, toPublishedPage: a row into a page; toParams: the parameters an address held; toPageTree, toPublishedTree: the rows of a tree into its root
  util.ts       toMeta, toNames: the readings of a column
src/dao/        what a request carries into the arguments a query takes
  user.ts       toUserDraftArguments, toUserArguments, toUserMetaArguments
  role.ts       toRoleArguments
  view.ts       toViewArguments
  page.ts       toPageDraftArguments, toPageArguments, toPageContentArguments, toPageMoveArguments, toPublishedPageArguments
src/vm/         a record into what a form holds, and a form into a body
  user.ts       toUserForm, toUserBody
  role.ts       toRoleForm, toRoleBody
  page.ts       toPageForm, toPageBody
tests/          each transform, held to the validators of both its ends
```

A kind of thing has a file of its name under each direction, as it has
under the sections of the schema. A transform is `to<What>`, named for what
it builds.

## What a transform does

```ts
import { toUser } from "@zoobzio/utils/dto";
import { toUserArguments } from "@zoobzio/utils/dao";

const row = await db.users.update.first(toUserArguments(path, body));
return toUser(row);
```

- **`dto/`** names each column as the API does and writes a timestamp as
  ISO text. `toUser` takes the row of any query of the users: one a write
  returned, with no roles and no scopes gathered, is a user who has none.
  A `meta` column is read as the object its table holds it to, and an array
  of names without the nulls Postgres allows of any array.
  `toPageTree` and `toPublishedTree` take every row of a tree at once and
  nest them: each page among the `children` of the page its row names as
  its parent, a level in the order its rows came, which is the order the
  query gave it. They return the root, and null for no rows, which is a
  site whose home is not published. `toPublishedPage` reads the `params`
  of its row, what the address said of the page's parameters, each as
  text.
- **`dao/`** puts the parts of a request where a query looks for them: the
  id of a path beside a body, a caller's id beside a view.
  `toPublishedPageArguments` asks for a path as the database keeps one:
  `/about/` is `/about`.
- **`vm/`** holds an empty field for a null, and writes an empty field back
  as null, trimmed.

## Exports

- `@zoobzio/utils`: every transform.
- `@zoobzio/utils/dto`, `@zoobzio/utils/dao`, `@zoobzio/utils/vm`: one
  direction alone.

The package imports the schema for its types only, so a transform carries
no validator into a bundle.

## Scripts

- `pnpm build`: writes `.dist`. It also runs on install via `prepare`,
  since the build of `@zoobzio/operations` reads it.
- `pnpm test`: runs each transform between the validators of its two ends.
