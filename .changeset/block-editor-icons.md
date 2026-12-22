---
"@zoobzio/icons": patch
"@zoobzio/nuxt": patch
---

The Nuxt layer's `BlockEditor` draws the edit and remove buttons of a block's bar as icons: `edit`, a pencil, and `delete`, a trash can, two new aliases of the icon contract. Each button keeps its label, in the visitor's locale, as its accessible name and its `title`. The `editLabel` and `removeLabel` slots still replace the content, and the `edit` and `remove` passthrough parts the name.
