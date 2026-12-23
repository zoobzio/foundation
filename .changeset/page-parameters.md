---
"@zoobzio/pages": minor
"@zoobzio/database": minor
"@zoobzio/schema": minor
"@zoobzio/utils": minor
"@zoobzio/operations": minor
---

A page takes parameters off its address. A page whose slug is a parameter, `:id`, stands for every address that has one step there: one stored page at `/people/:id` is drawn at `/people/ada` and at `/people/grace`. A page of that very slug is taken before a parameter, and the parameter is tried where the pages under the first do not answer the rest of the address.

The site reads it through the lookup it has. `pages.published.resolve` walks an address down from the root through the pages that are on the site, and returns the page it comes to with `params`, what the address said of each parameter: `GET /published/page?path=/people/ada` answers with the page stored at `/people/:id` and `params` `{ "id": "ada" }`, where it was a 404. `publishedPage` carries `params`, `pageParams`, empty for a page whose path holds none, and `toPublishedPage` reads it off the row, with `toParams`. So a site draws every address with one route: it asks for the page there, and hands the `params` to the page's blocks as their `context`, where an adapter reads them through its `context` schema.

The row of `pages.published.resolve` has a `params` column, so a provider of an app's own that builds a `publishedPage` by hand adds it.

The pages service does the same over a tree it holds: `match(path)` answers an address with the node it is of and the parameters read off it, `matchPage(tree, path)` is the same with no service, `paramOf` and `paramsOf` read the parameter a slug names and those a path holds, and `fillPath(path, params)` is the address of such a page for the values it is given.
