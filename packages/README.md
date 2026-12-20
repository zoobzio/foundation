# packages/

Framework-free TypeScript packages. The kit holds the mechanisms the headless
services in [`services/`](../services/) share, and time the JSCalendar entries,
recurrence, and zone arithmetic of the ones that read time, and search the
index of the ones that read a dataset built ahead, and dataset what those
share of one; the rest are the
design system's built contracts: its text, its icons, and its theme, and
the database presets an app's database is built on, the API presets an app's
API takes in over them, the authorization preset an app's contract extends, the validators of both, and the transforms between
their shapes.

| Package                                | Description                                                                                                                                                                            |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@zoobzio/kit`](./kit/)               | Shared kit: typed event emitter, state container proxy, codec and compose, and their types                                                                                             |
| [`@zoobzio/time`](./time/)             | Shared time: JSCalendar 2.0 as types, its patch, the recurrence of its entries over a range, and the zone arithmetic under them, on Temporal                                           |
| [`@zoobzio/search`](./search/)         | Shared search: records indexed once, as an app is built, into plain JSON, and opened in a browser to answer a query's free text and field filters                                      |
| [`@zoobzio/dataset`](./dataset/)       | Shared datasets: the fields a dataset built ahead defines, the form every bundle has, and the query's config over an open one, over the shared search and a query                      |
| [`@zoobzio/prose`](./prose/)           | Text: every label, placeholder and notice the components render by default, built by @prosary/kit into a typed contract and a bundle per locale                                        |
| [`@zoobzio/icons`](./icons/)           | Icon contract: the roles the components leave to their icon slots, built by icon-sheets into a typed alias union, a contract, and sprites                                              |
| [`@zoobzio/theme`](./theme/)           | Theme: the aurora preset of untheme with the foundation palette as its base and the shell's roles, built by @untheme/kit into a preset                                                 |
| [`@zoobzio/database`](./database/)     | Database preset: the users of a site with their identities, roles and scopes, the saved views of its lists, and its pages, built by @bezoar/kit into a build an app's database extends |
| [`@zoobzio/operations`](./operations/) | API preset: the endpoints over the users of a site, over the saved views of its lists and over its pages, built by @open-apiary/kit into a build an app's API takes in                 |
| [`@zoobzio/patents`](./patents/)       | Authorization preset: the scopes the endpoints of the API preset check and the claims a user is known by, built by @letters-patent/kit into a build an app's contract extends          |
| [`@zoobzio/schema`](./schema/)         | Validators: the wire shapes the API accepts and produces, written as zod schemas, and the rows and arguments of the database, built by bezoar from its contracts                       |
| [`@zoobzio/utils`](./utils/)           | Transforms: a row into the model the API answers with, what a request carries into the arguments of a query, and a record into what a form holds and back                              |

Each package has its own README.
