# @zoobzio/time

## 0.1.19

## 0.1.18

## 0.1.17

## 0.1.16

## 0.1.15

## 0.1.14

## 0.1.13

### Patch Changes

- [`8d33940`](https://github.com/zoobzio/foundation/commit/8d339402d55c8f1c2b722c616ebd2c1dc1f5ccce) Thanks [@zoobzio](https://github.com/zoobzio)! - The time a calendar reads lives in a package of its own. `@zoobzio/time` is new: JSCalendar 2.0 as types (`JSCalendar`), the patch its entries change by (`patch`, `merge`, `overrides`, `overlaps`, `copy`), the recurrence they expand into over a range (`expand`, `recurs`, `ruleOf`, `instanceOf`, `keyOf`, with `Range`, `Occurrence`, and `Found`), the scoped edits a command makes (`createEntry`, `updateEntry`, `removeEntry`, with `Scope`, `Edit`, and `Editing`), the days (`dayOf`, `day`, `weekStart`, with `Day`), and the zone arithmetic under them all (`zoned`, `local`, `utc`, `normal`, `shift`, `stamp`), on Temporal and rrule-temporal. It holds no state and knows no view. The calendar is built on it and behaves as before; `JSCalendar`, `Occurrence`, `Range`, `Day`, and `Scope` are still exported from `@zoobzio/calendar`.

  Breaking: `CALENDAR_DEFAULT_SCALE`, `CALENDAR_FREQUENCIES`, `CALENDAR_SKIPS`, `CALENDAR_NO_DURATION`, `CALENDAR_OVERRIDE_FIXED`, and `CALENDAR_OVERRIDE_CLOSED` are no longer exported from `@zoobzio/calendar`: they are `@zoobzio/time`'s, as `TIME_*`.
