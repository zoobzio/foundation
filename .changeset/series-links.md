---
"@zoobzio/dataset": patch
"@zoobzio/calendar": patch
"@zoobzio/timeline": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

A series dataset names the property that holds where a record leads, `link`, and a calendar and a timeline draw what has one as a link: an occurrence on a calendar, a record's name on a timeline. Both take a `link` function in their config, which the dataset fills, and a `link` passthrough part, which the Nuxt layer renders through NuxtLink.
