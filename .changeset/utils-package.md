---
"@zoobzio/utils": patch
---

`@zoobzio/utils` is the transforms between the shapes of `@zoobzio/schema`, each a pure function typed at both ends. `@zoobzio/utils/dto` turns a row into the model the API answers with: `toUser`, `toIdentity`, `toRole`, `toRoleRecord`, `toView`. `@zoobzio/utils/dao` turns what a request carries into the arguments a query takes: `toUserDraftArguments`, `toUserArguments`, `toUserMetaArguments`, `toRoleArguments`, `toViewArguments`. `@zoobzio/utils/vm` turns a record into what a form holds and back: `toUserForm`, `toUserBody`, `toRoleForm`, `toRoleBody`.
