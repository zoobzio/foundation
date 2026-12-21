# @zoobzio/calendar

Headless calendar service. Pure TypeScript, no framework dependency; its
entries are [JSCalendar](https://datatracker.ietf.org/doc/draft-ietf-calext-jscalendarbis/)
2.0, and their format, their recurrence, and their time are
[`@zoobzio/time`](../../packages/time/)'s, on Temporal.

Owns: the view and the date it is anchored on, the range they span, the
entries the range loaded, the occurrences the entries recur into, the
selection, the commands that change an entry, one occurrence of it, or
an occurrence and every later one, and the query over the fields the
config declares. Delegates: data loading (`fetch`),
persistence (`save`), the entries' form (`read` and `write`), and state
storage (the container).

## Usage

```ts
import { CalendarService, createCalendarState, json } from "@zoobzio/calendar";

const config = { timeZone: "Europe/Amsterdam", firstDayOfWeek: "mo" };

const calendar = new CalendarService(
  "team",
  config,
  createCalendarState(config),
  {
    ...json,
    fetch: ({ range }) => api.entries(range.start, range.end),
    save: (mutation) => api.store(mutation.entries, mutation.removed),
  },
);

await calendar.init(); // fetches the range the view shows
calendar.occurrences; // every occurrence inside the range, by start
calendar.show("week");
calendar.next(); // moves the date, fetches the new range

await calendar.update(key, { title: "Moved" }); // one occurrence
await calendar.update(key, { duration: "PT2H" }, "following");
await calendar.remove(key, "all");
```

## The entries

The calendar's own form is JSCalendar: an `Event` or a `Task`, as plain
JSON. The package exports the whole format as types under `JSCalendar`,
from `@zoobzio/time`:

```ts
import type { JSCalendar } from "@zoobzio/calendar";

const standup: JSCalendar.Event = {
  "@type": "Event",
  uid: "2a358cee-6489-4f14-a57f-c104db4dc2f2",
  updated: "2026-01-05T09:00:00Z",
  title: "Standup",
  start: "2026-01-05T09:30:00",
  timeZone: "Europe/Amsterdam",
  duration: "PT15M",
  recurrenceRule: {
    frequency: "weekly",
    byDay: [{ day: "mo" }, { day: "th" }],
  },
  recurrenceOverrides: {
    "2026-01-15T09:30:00": { start: "2026-01-15T11:00:00" },
    "2026-01-19T09:30:00": { excluded: true },
  },
};
```

The service reads what schedules an entry: `start`, `duration`, `due`,
`timeZone`, `showWithoutTime`, `recurrenceRule`, `recurrenceOverrides`,
and `recurrenceId`. Every other property, one the format does not define
included, is carried as it was found. The types follow
draft-ietf-calext-jscalendarbis-22, the revision of RFC 8984 in IETF Last
Call.

## Config

Plain data, except that a field's `values` may be a provider.

| Key              | Default        | Meaning                                                                      |
| ---------------- | -------------- | ---------------------------------------------------------------------------- |
| `views`          | all four       | The views offered: `month`, `week`, `day`, `agenda`                          |
| `view`           | first of views | The view a fresh container starts in                                         |
| `timeZone`       | `UTC`          | The zone the days are days of, a floating entry is placed in, today reads in |
| `locale`         | `en-US`        | The locale a view formats in                                                 |
| `firstDayOfWeek` | `mo`           | The day a week starts on                                                     |
| `fields`         | none           | The fields the query filters on, keyed by the identity a filter carries      |
| `literals`       | the query's    | The literals of the query; the `text` literal is the fetch's `query`         |
| `initialClauses` | none           | The clauses the query starts from                                            |
| `sync`           | off            | The sync's config: its `intervals`, and the `interval` it starts on          |
| `searchable`     | see below      | Whether a view renders the search: by default, with `fields` or `literals`   |

## Search

`calendar.query` is a [`@zoobzio/query`](../query/) service over the
config's `fields`: the model of an entry as a search reads it.

```ts
const config = {
  fields: {
    team: { label: "Team", values: ["Design", "Platform"] },
    status: { label: "Status", operators: ["is", "is not"] },
  },
};

// fetch: ({ range, query, filters }) => api.entries({ range, query, filters })

calendar.query.add({ kind: "filter", key: "team", value: "Design" });
```

The fetch is handed `{ range, query, filters }`: the range the view shows,
the committed free text, and the committed field filters. It answers with
the entries of the range that match them, a recurring one whole, as
before. The calendar gives a field, an operator, and the text no meaning,
and reads none of them off its entries: the window is the range, and the
search is whatever the backend makes of the rest. A change to the query's
clauses fetches the range again and emits `filtered`; a move of the view
or the date fetches the new range with the clauses as they stand.

## Views

`snapshot()` is the calendar as a visitor arranged it,
`{ view, clauses, interval }`,
and `restore(snapshot)` puts one in place in one fetch: the pair
[`@zoobzio/views`](../views/) reads and applies through. The date is not
part of it, so a saved view opens on the day the calendar stands on and a
step through time is not an edit of it. Before `init`, `restore` fetches
nothing: the first fetch reads what it left. A view the calendar does not
offer is left out, and so is a clause the query rejects; `snapshot` then
differs from what was restored.

The `interval` is the sync's, so a saved view carries how it keeps itself
up to date: restoring one sets the interval through the sync, which starts
its wait over, and an interval the sync does not offer is left out. A
service with no sync keeps the interval its container holds.

## Sync

A calendar refreshes by `fetch`. With a `refresh` among its actions it
also has a `sync`, a [`@zoobzio/sync`](../sync/) service over its
container, and a visitor may keep the range alive on an interval. Without
one `service.sync` is `undefined`.

The refresh is the sync's poll. It is handed what the fetch is, and
`since`, the mark of the entries the calendar holds, and answers one of
three ways:

```ts
// One round trip: the endpoint the fetch asks, with `since`. It answers
// nothing where nothing changed, and the entries of the range as they now
// stand, in the form the reader takes, where something did.
refresh: async (params) => (await api.entries(params)) ?? null,

// A cheap probe: `true` and the calendar fetches the range again itself.
refresh: ({ since }) => api.entriesChanged(since),
```

Nothing, or `false`, keeps the entries and the mark. A source lands as a
fetch's does, through the reader, without `loading`, and emits `loaded`.
One that comes back to a calendar that has moved on since is dropped: a
fetch began, a command changed the entries, or a save is out, and nothing
is polled while one is. So a poll never lands over a change of the
visitor's own that has yet to be saved.

Every load marks the sync with the calendar's clock, `now`, as its request
was made. The source is the consumer's own form, so it carries no mark of
its own as a table's result may.

`config.sync` is the sync's config: the `intervals` a visitor may pick
from and the `interval` the calendar starts on, off by default. The sync
polls only while a view watches it; see its README for the loop.

## Datasets

A calendar with no backend behind it reads a **dataset**: its entries,
built once into a file an app serves beside its pages, with what a search
asks of each read off it ahead. A dataset is defined, built, and opened:

```ts
import {
  buildCalendarDataset,
  defineCalendarDataset,
  openCalendarDataset,
} from "@zoobzio/calendar";

// As the app is built.
const events = defineCalendarDataset({
  load: () => api.events(),
  timeZone: "Europe/Amsterdam",
  fields: {
    team: {
      label: "Team",
      read: (entry) => Object.keys(entry.categories ?? {}),
    },
    updated: {
      label: "Updated",
      match: "date",
      read: (entry) => entry.updated,
      operators: ["on", "before", "after"],
    },
  },
});
const bundle = await buildCalendarDataset(events); // plain JSON

// In a browser.
const dataset = openCalendarDataset(bundle);
const calendar = new CalendarService(
  "events",
  dataset.config,
  createCalendarState(dataset.config),
  dataset.actions,
);
```

The definition is how the entries are had, and all of it runs in the
build: `load` fetches them, in the consumer's form, `read` is the reader
that takes them to JSCalendar (none for entries that are JSCalendar
already), and the dataset fixes the `timeZone`, the `locale`, the
`firstDayOfWeek`, the `views`, and the `view` of every calendar over it.
The bundle holds none of the definition's functions, only what they gave.

The query gives a field and an operator no meaning, and a backend usually
does. Here the dataset does, through [`@zoobzio/search`](../search/),
which indexes the entries as the dataset is built and answers the search
in a browser. What every kind of dataset has in common, its fields
and the form of its bundle, is
[`@zoobzio/dataset`'s](../dataset/). `search` names the words of an entry the free text is
looked for in, its title and its description by default, and `false`
leaves the dataset with none; `stopWords` are the words left out of it,
English's by default for an English locale. Each of `fields` is a field of the query,
its `label`, and how the index reads it off an entry: `read` gives one
value, many, or none, `match` names the matcher its operators belong to,
`text`, `number`, `date`, or `datetime`, and `operators` are the ones
the field offers. [The matchers](../search/#matchers) and what each
operator compares are the index's.

A `text` field suggests every value the entries hold, a `date` or
`datetime` field days, through the query's `dateValues`; `values: false` leaves a field
free entry, and a list is suggested as given.

An open dataset answers a fetch from its index: a term of the free text
matches the words it begins and, where it is long, the words it nearly
spells, every term must be found and every filter must pass, a recurring
entry is answered whole, and any other where it meets the range. A field
is read off the entry, never off one occurrence of it.
`dataset.search(params)` is the same answer, at once.

The bundle is `{ kind, version, built, fields, index, config, records,
spans }`, as [`@zoobzio/dataset`](../dataset/#building)
builds one, and `spans` beside it: the entries are its `records`, and
`spans` holds the span of each that does not recur.

`openCalendarDataset` takes the bundle, or the [`DatasetService`](../dataset/) an
app loaded it into, which holds the bundle and keeps what a search found.
Open a dataset once and hand it to each calendar over it: each has a
container of its own, and all of them read one copy of the entries. A
dataset has no `save` and no `refresh`: a command changes the entries of
the calendar it was called on, and nothing else.

## Occurrences

`occurrences` is every occurrence inside `range`, by start. An entry that
does not recur is its own occurrence; a recurring one gives one per
recurrence, from its rule and its overrides.

```ts
type Occurrence = {
  key: string; // the uid, joined with the recurrence id where the entry recurs
  uid: string;
  recurrenceId?: string;
  entry: JSCalendar.Entry; // the occurrence as a JSCalendar object
  start: string; // the instant it starts
  end: string;
  allDay: boolean;
};
```

An occurrence's `entry` is the entry with its override applied, its
`recurrenceId` set, and its rule and overrides left out: the object the
format defines for one instance of a recurring entry. A wall-clock time
holds across a clock change, a time inside a zone's gap or overlap reads
with the offset before the transition, and an entry with no `timeZone`
floats into the config's. A task spans its `start` to its `due`, or sits at
the one it names; a task with neither has no occurrence.

`occurrencesOn(day)` narrows them to the ones that touch one day of the
config's zone, so an occurrence that spans three days is on each.

The occurrences are read from the entries on read and kept until the
revision, the entries, the view, or the date moves.

## Commands

`create(entry)`, `update(key, patch, scope?)`, and `remove(key, scope?)`
change the entries at once, then persist through `save`. A patch is the
format's `PatchObject`: pointers to values, `null` to remove.

| Scope       | `update`                                                                 | `remove`                                    |
| ----------- | ------------------------------------------------------------------------ | ------------------------------------------- |
| `one`       | Writes the patch into the entry's `recurrenceOverrides`                  | Excludes the occurrence                     |
| `following` | Ends the entry's rule before the occurrence; adds the entry that follows | Ends the entry's rule before the occurrence |
| `all`       | Patches the entry                                                        | Removes the entry                           |

An entry that does not recur is always reached whole. A recurring one
defaults to `one`. `following` cuts the entry in two as the format
describes: the first keeps its `uid` and names the second as `next` in
`relatedTo`; the second takes a new `uid`, names the first as `first`, and
carries what is left of a `count`. Each keeps the overrides of its own
side; the second drops them when the patch moves its `start`.

`save` receives the mutation through the writer:

```ts
type Mutation<O> = { scope: Scope; entries: O; removed: O };
```

`entries` are stored, new or replaced by `uid`; `removed` are deleted. A
`save` that rejects puts the entries back and the rejection reaches the
caller of the command. Without `save` the change stays in the container.

## Readers and writers

A **reader** turns what `fetch` resolved, or what `load` was given, into
entries; a **writer** turns entries into the consumer's form. Both are
synchronous and receive the calendar's `context`, its time zone and
locale. The types are the kit's `Step` and `Codec`, bound to the
calendar's entries. The package carries one codec, `json`, the identity
over JSCalendar entries; the kit's `compose` chains a consumer's own steps
around it.

## The state container

```ts
createCalendarState(config); // plain: tests, Node
reactive(createCalendarState(config)); // Vue
```

The container holds the view, the date, the entries, the fetch flags, the
revision, the selected key, the query's clauses, draft, and
suggestions, and the sync's `interval`, `since`, and `syncing`. The entries are plain JSON, so the
container crosses SSR as it stands. The service is never wrapped by a
reactive proxy itself; its getters read the container, so a reactive
container tracks them.

## Middleware

`options.get.state.<field>` and `options.set.state.<field>` receive the
value of the field and return the value the service uses. A missing slot
passes the value on.

## Events

`on(event, listener)` subscribes. Listeners run in subscription order,
after the write lands. The return value removes the listener.

- `change`: a field of the container was written. `{ field, before, after }`.
- `navigated`: the view or the date moved. `{ id, view, date, range }`.
- `loaded`: a fetch settled, success or failure, a source was loaded, or a refresh landed the entries. `{ id, range, revision }`.
- `changed`: a command changed the entries and its save settled. `{ id, revision, mutation }`.
- `selected`: the selected occurrence changed. `{ id, key }`.
- `filtered`: the query's clauses changed. `{ id, query, filters }`.
- `restored`: a snapshot replaced the arrangement. `{ id, snapshot }`.
