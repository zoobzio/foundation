# @zoobzio/dataset

What the headless services share of a dataset. Pure TypeScript, no
framework dependency, and no state.

A **dataset** is the records of one service, fetched once as an app is
built and served as a file beside its pages, with what a search asks of
each read off them ahead: a service with no backend behind it reads one.
Each service has a kind of its own,
[`@zoobzio/calendar`](../../services/calendar/#datasets) and
[`@zoobzio/timeline`](../../services/timeline/#datasets) so far, which
says how its records are loaded and how its fetch is answered. What every
kind has in common is here: the fields a dataset defines, the form of
what is built, and the query's config over an open one.

It stands between two packages that know nothing of each other: the
index is [`@zoobzio/search`](../search/)'s, and the fields are those of a
[`@zoobzio/query`](../../services/query/).

## Usage

A service calls it from its own `build` and `open`:

```ts
import { buildDataset, openDataset } from "@zoobzio/dataset";

// As the app is built: the service has loaded and ordered its records.
const bundle = {
  ...buildDataset(records, definition, {
    kind: "timeline",
    version: 1,
    words: (record) => record.title, // where the definition names none
    timeZone: "UTC",
    locale: "en-US",
  }),
  config,
  records,
};

// In a browser.
const { index, query } = openDataset(bundle, {
  kind: "timeline",
  version: 1,
  timeZone: "UTC",
});
const config = { ...bundle.config, ...query };
const found = index.search({ text, filters }); // places among the records
```

## The definition

`Searching<R>` is the part of a dataset's definition that says how it is
searched, and a service's definition carries it among its own members:

| Key         | Default       | Meaning                                                             |
| ----------- | ------------- | ------------------------------------------------------------------- |
| `search`    | the service's | The words of a record the free text is looked for in; `false`, none |
| `stopWords` | English's     | The words left out of the search; `false` leaves none out           |
| `fields`    | none          | The fields the query filters on, keyed by the identity of a filter  |

A `Field<R>` is a field of the query, and how the index reads it off a
record:

```ts
fields: {
  author: { label: "Author", read: (post) => post.author },
  published: {
    label: "Published",
    match: "date",
    read: (post) => post.published,
    operators: ["on", "before", "after"],
  },
}
```

`label` is what the query calls the field. `read`, `match`, `operators`,
and `defaultOperator` are [the index's](../search/#the-definition): the
value of a record, one, many, or none, and the matcher, `text`, `number`,
`date`, or `datetime`, that gives the operators their meaning. `values`
is what the query's value stage suggests: by default a `text` field
suggests every value the records hold, and a `date` or `datetime` field
days, through the query's `dateValues`; `false` leaves the value free entry, and a list is
suggested as given. All of a definition runs as the app is built, never
in a browser.

## Building

`buildDataset(records, definition, options)` answers with what every
bundle holds, as plain JSON:

```ts
type Bundle<K> = {
  kind: K; // what a build tells its datasets apart by
  version: number; // of the kind's form
  built: string; // the instant it was built at
  fields: Record<string, Label>; // what the query calls each field
  index: Index; // @zoobzio/search's, over the records in their order
};
```

The records are indexed in the order they are given, so a search answers
with their places in it: a service orders its records first. A service's
bundle is this and its own, the records and its config. It throws where a
field names an operator its matcher has none of.

## Opening

`openDataset(bundle, options)` answers with `{ index, query }`. `index`
is the open index, which a service's fetch asks. `query` is the part of
the service's config the dataset answers for: `fields`, each with the
operators the index holds for it and the values it suggests; `literals`,
empty where the dataset holds no words, so the query takes no free text;
and `searchable`, whether there is anything to search by.

It throws for a bundle of another kind, or of another version of its
kind's form: a build writes a bundle anew, so nothing is carried between
versions.
