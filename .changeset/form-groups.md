---
"@zoobzio/form": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

`@zoobzio/form` takes nested payloads. A `group` field maps one object of the payload: its `key` names a property that holds a plain object and its `fields` are typed against that object, so a form yields `{ foo, bar: { baz, bux } }` with no flat schema to transform, and groups nest to any depth. `scope(key)` yields the per-key methods (`field`, `set`, `check`, `touch`, `update`, `scope`) over a group's object, and the service is the scope over the whole payload; `Scope<T>` is that contract and `Service<T>` extends it. Errors and touched keys are held by dotted path. On a group key `set` replaces or clears the object and drops the errors of its fields, `update` merges, and `check` and `touch` act on every field in the group. A required group starts as an empty object; an optional one starts absent, is created by its first write, and returns to absent once nothing is left in it. The constructor throws where a group key has no object schema behind it.

Changed types: `payload`, `defaults`, and the `data` of the events are `Draft<T>`, `T` with every property optional at every depth of groups, where they were `Partial<T>`. The two are the same type for a flat payload. `ControlField<T>` names the fields a control renders, and `Field<T>` is those plus the groups.

The Vue `form-group.vue` renders a group as a `<fieldset>` with its label as the `<legend>`, its hint, and a grid of its own, and `form.vue` renders one per group field. `pt.groups` keys a group's passthrough by its key, and the `legend`, `legendText`, `groupHint`, `groupHintText`, and `groupError` slots replace its regions. `form-field.vue` now takes a `Scope<T>` as its `service` and a `ControlField<T>` as its `field`, and its `ctx.form` is that scope. A field's element ids include each group key above it. The Nuxt layer adds the wrapped `FormGroup`, with the layer's controls under it and its legend and hint in the visitor's locale.
