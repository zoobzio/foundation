---
"@zoobzio/schema": patch
"@zoobzio/operations": patch
---

A JSON value is one named model, `Json`, in place of a new recursive validator at each place one is held.

In `@zoobzio/schema`, the `payload` and `draw` of a block and the `payload` of a view's save share one validator, registered under the id `Json`, where each called `z.json()` for its own. A document names it once and refers to it, so the schema of a JSON value no longer recurses inline.

`@zoobzio/operations` exports the types of its OpenAPI document at `@zoobzio/operations/openapi`, and is built on `open-apiary` 0.0.8.
