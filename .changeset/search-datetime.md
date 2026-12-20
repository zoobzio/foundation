---
"@zoobzio/search": patch
"@zoobzio/dataset": patch
---

A `datetime` matcher: a field of moments, filtered by day and sorted by the instant.

`@zoobzio/search` adds `datetime` beside `text`, `number`, and `date`. A `date` field holds the day of each value and nothing of its time, so a sort by one orders by the day alone, and records of one day by their place. A `datetime` field takes a `date` field's operators, `on`, `before`, and `after`, and compares days as it does, and holds the time of each value beside its day: an instant as it reads in the index's zone, with its offset there, a local date-time as it is, and a day as itself. Its values are held in the order of their instants, a local time read in the zone and a day as the start of it, so a sort by the field orders by the instant, the hour a clock is set back by included. `timeIn(value, zone)` is the time a value is held as. The form of an index is as it was: one built before is read as before.

`@zoobzio/dataset` suggests days for a `datetime` field's value stage, through the query's `dateValues`, as it does for a `date` field's.
