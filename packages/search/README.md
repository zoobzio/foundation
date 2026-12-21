# @zoobzio/search

The search the headless services share where there is no backend to ask.
Pure TypeScript, no framework dependency, and no state: records are
indexed once, as an app is built, into plain JSON, and the index is
opened in a browser to answer the free text and the field filters a
[`@zoobzio/query`](../../services/query/) carries.

The query gives a field and an operator no meaning, and a backend usually
does. Here the index does. A service that reads a dataset built ahead,
[`@zoobzio/calendar`](../../services/calendar/#datasets) and
[`@zoobzio/timeline`](../../services/timeline/#datasets), builds its
index with this and answers its fetch from it.

## Usage

```ts
import { buildIndex, openIndex } from "@zoobzio/search";

// As the app is built.
const index = buildIndex(talks, {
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
  timeZone: "Europe/Amsterdam",
});
JSON.stringify(index); // a file the app serves, beside the records

// In a browser.
const search = openIndex(index);
search.search({
  text: "shepherd",
  filters: [{ key: "minutes", op: "over", value: "30" }],
}); // [1]: the places of the records found
search.values("tag"); // every tag the records hold: what a value stage suggests
```

A record is known by its place among the records, so an index is served
with the records it was built over, in the same order, and a search
answers with places.

## The definition

All of it runs as the index is built, and the index holds none of its
functions, only what they gave.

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

`buildIndex` throws where a field names an operator its matcher has none
of, or a default it does not offer.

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
cut from what a search found. Of the records handed it, the places a
`search` answered with, it gives the `records` in the folder at the path
itself, in the order they were found, and the `folders` right under it
that the rest are in or under, each with its `key`, its `path`, and the
`count` of what was found there. A folder that leads to nothing found is
not among them. It searches nothing: a tree asks one search of the whole
index, and cuts every branch it shows from that one answer.

## Searching

`search({ text, filters }, order?)` answers with the places of the
records every term of the text is found in and every filter passes.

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

## The index

Plain JSON: `{ version, size, engine, stops, fields }`. `engine` is the
index of terms, in the form its library serializes, and `null` with no
`text`; `stops` is the words it was built without, so a search leaves
out what the build did.
Each of `fields` holds its matcher, its `values`, each once and in order,
and `rows`, for each record the places of its values among them.

The form is the library's as much as this package's: an index is opened
by the version of the package that built it. `openIndex` throws for an
index of another `SEARCH_VERSION`, which moves with the library's form;
a build writes the index anew, so nothing is carried between versions.

An index adds to what a browser downloads, by roughly two thirds of the
records' own size in a typical case, and is loaded once as it is opened.
What it buys is a search that stays as fast over a hundred thousand
records as over a hundred, and one that forgives a term half typed or
misspelled.
