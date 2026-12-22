---
"@zoobzio/dataset": patch
"@zoobzio/explorer": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

A directory dataset names the property that holds where a file leads, `link`, and an explorer draws the name of a file that has one as a link, beside the file's actions. The explorer takes a `link` function in its config, which the dataset fills, and a file's node carries what it answers as `link`, as a folder's does: the tree's `link` part draws it, which the Nuxt layer renders through NuxtLink.
