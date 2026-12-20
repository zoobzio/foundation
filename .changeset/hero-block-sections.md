---
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

The hero block draws three sections, and no longer says what its words are.

Breaking: the `hero` renderer's props are `{ body, media, actions }` in place of `{ tagline, taglineHighlight, description, action, media }`. `body` is rich text, a hast tree as the prose block's is; `actions` is a list of links; `media` is as it was. An adapter over `hero` answers with a tree: a heading, a line under it, and a word set apart, which `taglineHighlight` stood in for, are the text's own, an `h1`, a `p`, and an `em`.

`block-hero.vue` draws the sections itself. Its parts are `root`, `body` (what renders the tree, prosary's document by default), `actions`, `link` (per action), and `media`; the part `hero` is gone. Its slots are `body`, `actions`, `actionLabel`, and `media`. The words stand in a `f-block-hero-body`, the actions in a `f-block-hero-actions`, each a `f-block-hero-action`, and the picture in a `f-block-hero-showcase`.

`@zoobzio/nuxt`'s `BlockHero` renders the body through the app's `Prose`, as its prose block does, and each action through NuxtLink under a label in the visitor's locale.

Breaking: the standalone hero is removed, the block being the hero. `@zoobzio/vue` loses `hero.vue`, its types (`HeroProps` and the rest), and `defineHero`; `@zoobzio/nuxt` loses the `Hero` component and the types' imports.
