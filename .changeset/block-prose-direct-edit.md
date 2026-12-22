---
"@zoobzio/vue": minor
"@zoobzio/nuxt": minor
---

The prose block is edited where it is drawn, as the hero block is: registered as `editable`, it takes the `editing` prop, and while it is edited a press on its text, or Enter with it focused, opens the editor over it, and the tree is emitted as `edit` with each change. It gains the `edit` emit, the `editor` passthrough part, and `editing`, `editor`, `write`, and `done` on its context. While edited, its text stands in the `f-block-prose-body` element whether the block draws its contents or not, so the editor stays as a heading comes or goes. The Nuxt layer writes in its own `Editor`. An adapter of the prose renderer is edited so once it has a `write`.
