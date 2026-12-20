---
"@zoobzio/search": patch
"@zoobzio/calendar": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

Calendar datasets, and a calendar block over one: a calendar a visitor searches and moves through on a site built ahead, with no API behind it.

`@zoobzio/search` is new: the search the services share where there is no backend to ask. `buildIndex(records, definition)` indexes records as an app is built, the words of each the free text is looked for in and the fields a filter names, each with a `read` off a record and a matcher, `text`, `number`, or `date`, that gives its operators their meaning. The index is plain JSON. `openIndex(index)` answers `search({ text, filters })` with the places of the records found: the text through an index of terms, MiniSearch's, where a term matches the words it begins and a long one the words it nearly spells, with the stop words of the definition (English's, for an English locale) left out of the index and of what is asked, and each filter through the records held under each value, so a search costs what it finds and not what the index holds. The places come in the records' own order, by `rank`, or sorted by one field or several, each as its matcher orders values. `minisearch` is its one dependency beside Temporal.

`@zoobzio/calendar` adds `defineCalendarDataset`, `buildCalendarDataset`, and `openCalendarDataset`. A dataset is how an app has its entries, a `load` and the calendar's reader, and how a search reads them: the words the free text is looked for in, and the fields of the query, each as `@zoobzio/search` defines a field. Building one runs the load and indexes the entries into a bundle of plain JSON; opening a bundle gives the config and the actions of a `CalendarService` whose fetch is answered from it, the query's draft, panels, suggestions, and saved views as they are over a backend. One open dataset serves any number of calendars.

`@zoobzio/vue` adds the `calendar` renderer, `block-calendar.vue`: `{ dataset, heading, clauses }` under the settings `view` and `search`. The block holds the dataset's name alone and opens it through its `load` prop once mounted, so a page carries no entries and a page built ahead draws it as pending. Each block has a calendar and a container of its own. `useBlockCalendar` is the same over a consumer's own component.

`@zoobzio/nuxt` adds the `datasets` module: every file of an app's `datasets/` folder (`datasets.dir` in the Nuxt config names another) defines a dataset, built as the app is and served at `/_datasets/<name>.<hash>.json`, with `#datasets` naming the ones the app was built with. `defineCalendarBlock` defines the adapter of a calendar block over them, `BlockCalendar` opens the dataset a block names, and `loadCalendarDataset` and `calendarDatasets` read them outside a block. `jiti` and `zod` are dependencies of the layer.
