# @zoobzio/utils

The transforms between the shapes of [`@zoobzio/schema`](../schema/): the
row the database returns, the model the API answers with, what a request
carries, the arguments a query takes, and what a form holds. Every app that
reads the presets of [`@zoobzio/database`](../database/) and speaks the
shapes of [`@zoobzio/api`](../api/) runs the same ones, declared once here.

A transform is a pure function, typed at both ends by the schema. Nothing
here touches a connection, a request or the runtime.

## Layout

```
src/dto/        a row into the model the API answers with, one file per kind
  user.ts       toUser: any row of the users into a User
  identity.ts   toIdentity: a row of the identities into an Identity
  role.ts       toRole: a row of the roles into a Role; toRoleRecord: the row of a save
  view.ts       toView: a row of the views into a View
  util.ts       toMeta, toNames: the readings of a column
src/dao/        what a request carries into the arguments a query takes
  user.ts       toUserDraftArguments, toUserArguments, toUserMetaArguments
  role.ts       toRoleArguments
  view.ts       toViewArguments
src/vm/         a record into what a form holds, and a form into a body
  user.ts       toUserForm, toUserBody
  role.ts       toRoleForm, toRoleBody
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
- **`dao/`** puts the parts of a request where a query looks for them: the
  id of a path beside a body, a caller's id beside a view. `toViewArguments`
  takes the payload to store, which is the body's own unless the schema of
  the list made another of it.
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
  since the build of `@zoobzio/api` reads it.
- `pnpm test`: runs each transform between the validators of its two ends.
