---
"@zoobzio/operations": patch
---

`@zoobzio/operations` is built by `@open-apiary/kit` 0.0.6, and takes its names. An app on the preset needs `open-apiary` 0.0.6 or later, and follows the same renames in its own source.

- **Breaking:** the exports `./services` and `./errors` are `./providers` and `./exceptions`, and the manifest lists `providers` and `exceptions`. A class that fills a contract of the preset goes under `src/providers/`.
- **Breaking:** the classes of open-apiary the preset throws are `NotFoundException` and `UnauthorizedException`, declared with `withExceptions`. `UserNotFound`, `RoleNotFound` and `EmailTaken` keep their names and their codes.
- **Breaking:** the interfaces of the contracts are `UsersProvider`, `RolesProvider` and `ViewsProvider`, where they were `UsersService`, `RolesService` and `ViewsService`.
- The scopes of the preset are checked against `@zoobzio/patents`: `withScopes` takes no other in the source, by the `Vocabulary` of open-apiary, and the build fails for an endpoint that asks for one the patents do not name.
