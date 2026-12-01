# @zoobzio/utils

## 0.1.15

### Patch Changes

- Updated dependencies []:
  - @zoobzio/schema@0.1.15

## 0.1.14

### Patch Changes

- [`b3d97a4`](https://github.com/zoobzio/foundation/commit/b3d97a42e51ad25e290cc100217c752d10381863) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/utils` is the transforms between the shapes of `@zoobzio/schema`, each a pure function typed at both ends. `@zoobzio/utils/dto` turns a row into the model the API answers with: `toUser`, `toIdentity`, `toRole`, `toView`. `@zoobzio/utils/dao` turns what a request carries into the arguments a query takes: `toUserDraftArguments`, `toUserArguments`, `toUserMetaArguments`, `toRoleArguments`, `toViewArguments`. `@zoobzio/utils/vm` turns a record into what a form holds and back: `toUserForm`, `toUserBody`, `toRoleForm`, `toRoleBody`.

- Updated dependencies [[`b3d97a4`](https://github.com/zoobzio/foundation/commit/b3d97a42e51ad25e290cc100217c752d10381863)]:
  - @zoobzio/schema@0.1.14
