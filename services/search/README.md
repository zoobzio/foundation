# @zoobzio/search

Headless search service. Pure TypeScript, no framework dependency.

The search of records a consumer has in hand, where there is no backend
to ask: `SearchService` reads records into an index as they are added,
and answers the free text and the field filters a
[`@zoobzio/query`](../query/) carries with the keys of the records they
leave. The query gives a field and an operator no meaning, and a backend
usually does. Here the search does.

It holds no record, and decides nothing of when records are read. A
consumer with its records at hand loads them where it runs, and adds and
removes as they change. An app that knows its records as it is built
loads them there, serves the [snapshot](#building-ahead) as a file, and
restores it in a browser, which then reads no record at all: so a
[`@zoobzio/dataset`](../dataset/) does.

## Usage

```ts
import { SearchService, createSearchState } from "@zoobzio/search";

const search = new SearchService<Talk>(
  "talks",
  { timeZone: "Europe/Amsterdam" },
  createSearchState(), // or a reactive proxy around it
  {
    key: (talk) => talk.slug,
    text: (talk) => [talk.title, talk.summary],
    fields: {
      tag: { read: (talk) => talk.tags },
      minutes: {
        match: "number",
        read: (talk) => talk.minutes,
        operators: ["over", "under"],
      },
      given: {
        match: "date",
        read: (talk) => talk.given,
        operators: ["on", "before", "after"],
      },
    },
  },
);

search.load(talks);
search.search({
  text: "shepherd",
  filters: [{ key: "minutes", op: "over", value: "30" }],
}); // ["good-shepherd"]: the keys of the records found
search.values("tag"); // every tag the records hold: what a value stage suggests
```

`new SearchService(id, config, state, actions, options?)`: `config` is
plain data, the zone, the locale, and the stop words; `actions` are how a
record is read, its `key`, its `text`, and its `fields`.

## Records

| Method          | Does                                                              |
| --------------- | ----------------------------------------------------------------- |
| `load(records)` | Holds these records, and none of the ones before them             |
| `add(records)`  | Adds one or several; one of a key it holds takes that one's place |
| `remove(keys)`  | Takes out the record of a key, or of each of several              |
| `has(key)`      | Whether it holds a record of a key                                |

A record is read once, as it is added, and known from then on by its
key: what `key(record)` gives, a string or a number. The consumer keeps
the records, and reads the ones a search found by their keys. With no
`key` a record is known by a count, from zero, so the records of one
`load` are known by their places among them.

The records are in the order they were added, and one put over another
keeps its place. Each change moves `revision` and emits `changed`.

## Building ahead

```ts
import { buildIndex, openIndex } from "@zoobzio/search";

// As the app is built.
const index = buildIndex(talks, definition); // load, then snapshot
JSON.stringify(index); // a file the app serves, beside the records

// In a browser.
const search = openIndex(index); // a service, restored
```

`snapshot()` is what the search holds as plain JSON, and `restore(index)`
holds what a snapshot held: the records' values and words, the fields,
the zone, the locale, and the stop words. A search that was restored is
asked as any other, and needs no wiring: nothing is read. It takes a
record out the same; to add one it needs the wiring that reads it, and
throws without.

`buildIndex(records, definition)` and `openIndex(index)` are the two
ends of that, each over a service with a plain container.
`searchOf(definition)` is the service itself. A `definition` is the
config and the wiring as one piece.

## The definition

The wiring runs as a record is added, and a snapshot holds none of its
functions, only what they gave.

- `key(record)`: what a record is known by. A count without it.
- `text(record)`: the words of a record the free text is looked for in,
  a string or several. Without it the index holds no words.
- `fields`: the fields a filter names, by key. `read(record)` gives one
  value, many, or none; `match` names the matcher its operators belong
  to, `text` without one; `operators` are the ones of its matcher the
  field offers, and `defaultOperator` the one a filter with none is read
  as.
- `stopWords`: the words too common to tell one record from another,
  left out of the index and of what is asked of it. Without them an
  index of an English `locale` leaves out English's, `SEARCH_STOP_WORDS`,
  and one of another locale none; `false` leaves none out.
- `timeZone`: the zone a `date` field's days are days of, and a
  `datetime` field's times are read in. Defaults to `UTC`.
- `locale`: the locale a `text` field's values, and the folders of a
  `path` field, are sorted in. Defaults to `en-US`.

A service throws as it is made where a field names an operator its
matcher has none of, or a default it does not offer.

## Matchers

| `match`    | Operators                       | Without one | Compares                                      |
| ---------- | ------------------------------- | ----------- | --------------------------------------------- |
| `text`     | `is`, `is not`, `contains`      | `is`        | Words, case and accents aside                 |
| `number`   | `is`, `is not`, `over`, `under` | `is`        | Amounts                                       |
| `date`     | `on`, `before`, `after`         | `on`        | Days, `YYYY-MM-DD`, as the index's zone reads |
| `datetime` | `on`, `before`, `after`         | `on`        | Days, as `date` does, of times it holds whole |
| `path`     | `in`, `under`                   | `under`     | Places in a tree, folder by folder            |

A filter keeps a record where any of its values matches, and `is not`
where none does. A `date` field reads an instant as the day it is in the
zone, and a local date-time as its own day. A value a matcher cannot
read, text for a number, is not held.

A `datetime` field is filtered by day as a `date` field is, and holds
the time of each value beside its day: an instant as it reads in the
zone, with its offset there, a local date-time as it is, and a day as
itself. So a sort by it orders by the instant, where a `date` field's
orders by the day alone. Use `date` for what is a day, and `datetime`
for what is a moment that a visitor sorts by.

`SEARCH_OPERATORS` and `SEARCH_DEFAULT_OPERATORS` are the table as data.

## Paths

A `path` field is where a record is in a tree: records in folders.

```ts
const index = buildIndex(files, {
  text: (file) => file.name,
  fields: { dir: { match: "path", read: (file) => file.dir } },
});
const search = openIndex(index);

search.search({ filters: [{ key: "dir", op: "in", value: "media" }] });
search.search({ text: "logo", filters: [{ key: "dir", value: "media" }] });
const found = search.search({ text: "logo" }); // once, over the whole tree
search.branch("dir", "media", found);
// { records: [3], folders: [{ key: "logos", path: "media/logos", count: 2 }] }
// The records here have no key of their own: each is known by its place.
```

A record is in one place, so `read` gives one path: its folders from the
root down as a list, `["media", "logos"]`, or written, `media/logos`. An
empty one is the root, and a record with none is nowhere in the tree: no
path filter keeps it. `pathOf(folders)` writes a path and
`trailOf(path)` reads its folders back; a `/` or a `\` in a folder's
name is written after a `\`, so no name reads as two.

`in` keeps the records in a folder itself, and `under`, the default,
those in it or in any folder below it. Folders are compared whole and to
the letter: `med` is not `media`, and `Media` is another folder. A path
filter passes with the text and the other filters, as any filter does.

The field holds each folder that has a record once, in the order a tree
is walked: a folder, then all under it, then the folder beside it,
folders of one parent in the index's locale. A sort by the field orders
records so, and `values` lists the folders so.

`branch(key, path, records)` is what a tree draws: one branch of it,
cut from what a search found. Of the records handed it, the keys a
`search` answered with, it gives the `records` in the folder at the path
itself, in the order they were found, and the `folders` right under it
that the rest are in or under, each with its `key`, its `path`, and the
`count` of what was found there. A folder that leads to nothing found is
not among them. It searches nothing: a tree asks one search of the whole
index, and cuts every branch it shows from that one answer.

## Searching

`search({ text, filters }, order?)` answers with the keys of the
records every term of the text is found in and every filter passes. What
it found is kept until another search is asked or the records change, so
a consumer that asks page after page of one search searches once.

The text is asked of an index of terms, [MiniSearch](https://github.com/lucaong/minisearch)'s:
a term matches the words it begins, as a visitor is still typing it, and
a term of five letters or more the words it nearly spells. Terms are
compared case and accents aside. A text with no term in it asks nothing.

A stop word is in no index, so it is not asked for: `the beast` asks for
`beast`. A text of nothing but stop words asks for its last, as the
beginning of a word, since a visitor may still be typing it: `the` finds
`theology`, and no record for the `the` in its title. A record whose words
are all stop words is not found by its text.

A filter reads the records under the values it keeps: a field's values
are held each once, in order, with the records that hold each, so `is`
is a lookup, `over` and `before` a cut of the order, and `contains` a
walk of the values, never of the records. A search costs what it finds,
not what the index holds; only one that asks nothing, or `is not` alone,
walks the records.

A filter the index cannot read leaves nothing: a field it has none of,
an operator the field's matcher has none of, a value that is no number
or no day. So does a text where the index holds no words.

`order` is `position`, the default, the records in their own order;
`rank`, the best match of the text first; or a sort, or several.

## Sorting

```ts
search.search(params, { key: "minutes", direction: "desc" });
search.search(params, [{ key: "given", direction: "desc" }, { key: "title" }]);
```

A sort names a field and a direction, `asc` without one. A record is
sorted by its value of the field, as the field's matcher orders values: a
`text` field in the index's locale, numbers within it by amount, a
`number` by amount, a `date` by day, a `datetime` by instant: a local
time is read in the index's zone, and a day as the start of it. A record
of many values is sorted by its least going up and its greatest going
down, and a record of none comes last either way. Each sort breaks the ties of the one before it,
and a record's place breaks the last. A sort by a field the index has
none of orders nothing.

A field that is sorted by is a field of the index, as one that is
filtered on is: a consumer that sorts by more than its visitors filter on
defines those fields too, and offers its query the ones it means to.

A search answers with every place it finds, in order, and a consumer
that shows a page takes its slice: the length of the answer is the count
of what was found. Putting a few records in order costs their sort; many
are picked out of the whole index in that order, which is kept, so paging
through a sorted list sorts it once.

`values(key)` is every value the records hold of a field, each once, in
order. `fields` is each field's matcher and operators, `text` whether the
index holds words, and `size` how many records it was built over.

## State and events

`createSearchState()` builds the container: `size`, how many records
the search holds, and `revision`, which counts the changes to them. The
index is no part of it: it is large, so the service holds it beside the
container, where no reactive proxy walks it. The service reads and
writes the container through the `options` middleware, as every service
does.

- `change`: a field of the container was written.
- `changed`: the records changed, by a load, an add, a remove, or a restore. `{ id, size, revision }`.

## The snapshot

Plain JSON: `{ version, size, keys, timeZone, locale, engine, stops,
fields }`. `keys` is what each record is known by, in their order, left
out where each is known by its place. `engine` is the index of terms, in
the form its library serializes, and `null` with no `text`; `stops` is
the words it leaves out, so a search restored leaves out what the build
did. Each of `fields` holds its matcher, its `values`, each once and in
order, and `rows`, for each record the places of its values among them.

The form is the library's as much as this package's: a snapshot is
restored by the version of the package that took it. `restore` throws
for one of another `SEARCH_VERSION`, which moves with the library's
form; a build writes its snapshot anew, so nothing is carried between
versions.

A snapshot adds to what a browser downloads, by roughly two thirds of
the records' own size in a typical case, and is loaded once as it is
restored. What it buys is a search that stays as fast over a hundred
thousand records as over a hundred, and one that forgives a term half
typed or misspelled.

## What a change costs

The index of terms takes a record in, and lets one go, as it happens.
The fields are put in order again the first time something is asked
after a change, all of them at once: adding ten thousand records one at
a time costs one ordering, where the search is asked after the last.
