---
"@zoobzio/pages": minor
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

Framed kinds, and the first two page layouts. `frameKind` frames a kind: the kind as given, with a `header` region before its own and a `footer` after them. Each is a region as any other, a list of blocks, so a page's header is whatever blocks the page holds there, and the two names are the same under every framed kind: a page recast from one to another keeps its header and its footer.

`@zoobzio/pages` ships two framed kinds for an app to register, `stackKind`, one `main` region, and `splitKind`, `main` beside a narrower `aside` on the `side` its config names. `@zoobzio/vue` has the layout of each, `page-stack.vue` and `page-split.vue`, and `page-frame.vue`, the frame both stand in and an app's own layout of a framed kind stands in too. A region of the frame's, and the split's `aside`, is left out while it holds no block. The Nuxt layer registers the three as `PageFrame`, `PageStack`, and `PageSplit`.
