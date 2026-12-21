---
"@zoobzio/search": patch
"@zoobzio/dataset": patch
---

A `path` matcher: records in folders, searched a branch of the tree at a time.

`@zoobzio/search` adds `path` beside `text`, `number`, `date`, and `datetime`. A `path` field's `read` gives the one place a record is in: its folders from the root down, as a list or written, `media/logos`. Its operators are `in`, the records in a folder itself, and `under`, the default, those in it or in any folder below it; folders are compared whole and to the letter, and a path filter passes with the text and the other filters as any does. The field holds each folder that has a record once, in the order a tree is walked, so a sort by it orders records so. `branch(key, path, records)` of an open index cuts one branch of the tree from what a search found: the records in the folder itself, and the folders right under it that the rest are in or under, each with its `key`, its `path`, and a `count`. It searches nothing, so a tree asks one search and cuts every branch it shows from that answer. `pathOf` writes a path and `trailOf` reads its folders back. The form of an index is as it was: one built before is read as before.

`@zoobzio/dataset` adds `path` to `Searching`: where each record of a dataset is in a tree, indexed under `DATASET_PATH` as a field of the `path` matcher. With a `label` it is a field of the query, suggesting the folders held; without one the index holds the tree for the service to ask, and the query offers nothing of it.
