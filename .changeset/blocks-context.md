---
"@zoobzio/nuxt": minor
---

The context the layer's blocks are fetched in holds more, an app adds to it in one place, and an adapter can end the page.

`createBlocks`, and so each region of a `Page`, captures the `origin` and the `host` the app is asked at and the visitor's `locale` beside the route's `path`, `params`, and `query`: each reads the same on a server and in a browser, so nothing is fetched twice. The `blocks:context` hook is called by every blocks service as its context is asked for, with what the layer captured, and a listener writes the app's own members onto it, a tenant read off a cookie, say; a `context` of the options still stands over both. The hook is called at once and not awaited.

A block whose fetch throws a Nuxt error, `createError`'s, ends the page with it, as `showError` does: an adapter that finds nothing at the address answers with a 404. Any other failure marks the block as before.

A line of the log keeps its data as plain data. The backlog is state, and a page a server built carries it, so the `cause` of a block or a page that failed, an `Error`, made the page a 500 where it was built. An error is kept as its `name` and `message`, with its `statusCode`, `issues`, and `cause` where it has them.
