---
"@zoobzio/vue": minor
"@zoobzio/nuxt": minor
---

A page writes its regions' edits back to the draft. A list edited through a region's blocks service, or through any service over the same container, is written to the pages service's draft under the region's name as the edit is made, so the draft drifts and a save stores it. A builder no longer calls `fill` after each edit.
