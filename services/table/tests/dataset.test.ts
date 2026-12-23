// A dataset is built once and opened in a browser: every test builds one
// from a definition, sends it through JSON as a served file is, and asks
// the opened dataset what a table would.
import { describe, expect, it, vi } from "vitest";
import { buildRecordsDataset, defineRecordsDataset } from "@zoobzio/dataset";
import type { RecordsBundle, RecordsDefinition } from "@zoobzio/dataset";
import { DatasetService, createDatasetState, headOf } from "@zoobzio/dataset";
import { openTableDataset, openTableHead } from "../src/dataset";
import { TableService } from "../src/service";
import { createTableState } from "../src/state";
import type { Config, FetchParams } from "../src/types";

const NOW = new Date("2026-03-05T12:00:00Z");

type Order = {
  id: string;
  customer: string;
  status: string;
  total: number;
  placed: string;
  gift: boolean;
  tags: string[];
  receipt: string;
};

const order = (
  id: string,
  customer: string,
  total: number,
  placed: string,
  rest: Partial<Order> = {},
): Order => ({
  id,
  customer,
  status: "Paid",
  total,
  placed,
  gift: false,
  tags: [],
  receipt: `/receipts/${id}.png`,
  ...rest,
});

/** Orders as a backend hands them over. */
const loaded = (): Order[] => [
  order("a1", "Ada Lovelace", 40, "2026-03-04T09:00:00Z", { tags: ["rush"] }),
  order("b2", "Grace Hopper", 15.5, "2026-03-04T16:30:00Z", {
    status: "Pending",
    gift: true,
  }),
  order("c3", "Alan Turing", 120, "2026-03-03T23:30:00Z", {
    tags: ["rush", "bulk"],
  }),
  order("d4", "Ada Byron", 15.5, "2026-03-04T08:15:00Z", {
    status: "Refunded",
  }),
  order("e5", "Édith Clarke", 64, "2026-02-27T12:00:00Z", { gift: true }),
];

const definition: RecordsDefinition<Order> = {
  load: loaded,
  key: "id",
  columns: [
    { key: "id", label: "Order" },
    { key: "customer", label: "Customer", type: "text", sortable: true },
    { key: "status", label: "Status", type: "enum" },
    {
      key: "total",
      label: "Total",
      type: "currency",
      sortable: true,
      operators: ["over", "under"],
      defaultOperator: "over",
    },
    {
      key: "placed",
      label: "Placed",
      type: "datetime",
      sortable: true,
      operators: ["on", "before", "after"],
    },
    { key: "gift", label: "Gift", type: "boolean" },
    { key: "tags", label: "Tags" },
    { key: "receipt", label: "Receipt", type: "image", sortable: true },
  ],
};

const build = async (
  overrides: Partial<RecordsDefinition<Order>> = {},
): Promise<RecordsBundle<Order>> => {
  const bundle = await buildRecordsDataset(
    defineRecordsDataset({ ...definition, ...overrides }),
    { now: () => NOW },
  );
  return JSON.parse(JSON.stringify(bundle));
};

const params = (overrides: Partial<FetchParams> = {}): FetchParams => ({
  pagination: { pageIndex: 0, pageSize: 10 },
  sorting: [],
  query: "",
  filters: [],
  ...overrides,
});

const ids = (rows: Order[]) => rows.map((row) => row.id);

describe("openTableDataset", () => {
  it("answers a page at a time, and counts every row", async () => {
    const { search } = openTableDataset(await build());
    const page = (pageIndex: number) =>
      search(params({ pagination: { pageIndex, pageSize: 2 } }));
    expect(ids(page(0).data)).toEqual(["a1", "b2"]);
    expect(ids(page(1).data)).toEqual(["c3", "d4"]);
    expect(ids(page(2).data)).toEqual(["e5"]);
    expect(page(3)).toEqual({ data: [], rowCount: 5 });
    expect(page(0).rowCount).toBe(5);
  });

  it("sorts by a column as its matcher orders values", async () => {
    const { search } = openTableDataset(await build());
    const sorted = (...sorting: FetchParams["sorting"]) =>
      ids(search(params({ sorting })).data);
    expect(sorted({ id: "total", desc: true })).toEqual([
      "c3",
      "e5",
      "a1",
      "b2",
      "d4",
    ]);
    expect(sorted({ id: "customer", desc: false })).toEqual([
      "d4",
      "a1",
      "c3",
      "e5",
      "b2",
    ]);
    expect(
      sorted({ id: "total", desc: false }, { id: "customer", desc: true }),
    ).toEqual(["b2", "d4", "a1", "e5", "c3"]);
  });

  it("sorts a datetime column by the instant, within a day too", async () => {
    const { search } = openTableDataset(await build());
    expect(
      ids(search(params({ sorting: [{ id: "placed", desc: true }] })).data),
    ).toEqual(["b2", "a1", "d4", "c3", "e5"]);
    expect(
      ids(search(params({ sorting: [{ id: "placed", desc: false }] })).data),
    ).toEqual(["e5", "c3", "d4", "a1", "b2"]);
  });

  it("pages through one sort", async () => {
    const { search } = openTableDataset(await build());
    const sorting = [{ id: "placed", desc: true }];
    const page = (pageIndex: number) =>
      search(params({ sorting, pagination: { pageIndex, pageSize: 2 } }));
    expect(ids(page(0).data)).toEqual(["b2", "a1"]);
    expect(ids(page(1).data)).toEqual(["d4", "c3"]);
    expect(ids(page(2).data)).toEqual(["e5"]);
  });

  it("looks for the free text in the text columns, in the table's order", async () => {
    const { search } = openTableDataset(await build());
    expect(ids(search(params({ query: "ada" })).data)).toEqual(["a1", "d4"]);
    expect(ids(search(params({ query: "edith" })).data)).toEqual(["e5"]);
    expect(ids(search(params({ query: "rush" })).data)).toEqual(["a1", "c3"]);
    // A status is an enum, not text.
    expect(search(params({ query: "refunded" }))).toEqual({
      data: [],
      rowCount: 0,
    });
  });

  it("looks in the words the definition names, or none", async () => {
    const named = openTableDataset(
      await build({ search: (row) => [row.customer, row.status] }),
    );
    expect(ids(named.search(params({ query: "refunded" })).data)).toEqual([
      "d4",
    ]);
    const none = openTableDataset(await build({ search: false }));
    expect(none.config.literals).toEqual({});
    expect(none.search(params({ query: "ada" })).rowCount).toBe(0);
  });

  it("passes every filter, sorted and paged", async () => {
    const { search } = openTableDataset(
      await build({ timeZone: "Europe/Amsterdam" }),
    );
    const filtered = (
      filters: FetchParams["filters"],
      overrides: Partial<FetchParams> = {},
    ) => search(params({ filters, ...overrides }));
    expect(ids(filtered([{ key: "status", value: "paid" }]).data)).toEqual([
      "a1",
      "c3",
      "e5",
    ]);
    expect(ids(filtered([{ key: "gift", value: "true" }]).data)).toEqual([
      "b2",
      "e5",
    ]);
    expect(ids(filtered([{ key: "tags", value: "bulk" }]).data)).toEqual([
      "c3",
    ]);
    expect(
      ids(filtered([{ key: "total", op: "over", value: "40" }]).data),
    ).toEqual(["c3", "e5"]);
    // 23:30 UTC is the next day in Amsterdam.
    const day = filtered([{ key: "placed", op: "on", value: "2026-03-04" }], {
      sorting: [{ id: "placed", desc: true }],
      pagination: { pageIndex: 0, pageSize: 3 },
    });
    expect(ids(day.data)).toEqual(["b2", "a1", "d4"]);
    expect(day.rowCount).toBe(4);
    expect(filtered([{ key: "receipt", value: "x" }])).toEqual({
      data: [],
      rowCount: 0,
    });
  });

  it("reads a column as its `read` gives it, and shows the property", async () => {
    const { search } = openTableDataset(
      await build({
        columns: [
          { key: "id", label: "Order" },
          {
            key: "gift",
            label: "Gift",
            type: "boolean",
            read: (row) => (row.gift ? "Yes" : "No"),
          },
        ],
      }),
    );
    const { data } = search(
      params({ filters: [{ key: "gift", value: "yes" }] }),
    );
    expect(data.map((row) => [row.id, row.gift])).toEqual([
      ["b2", true],
      ["e5", true],
    ]);
  });

  it("gives each column the operators and the values its search has", async () => {
    const { config } = openTableDataset(
      await build({
        columns: [
          ...definition.columns.slice(3),
          { key: "customer", label: "Name", values: false },
          { key: "status", label: "State", values: ["Paid", "Pending"] },
        ],
      }),
      { now: () => NOW },
    );
    const meta = Object.fromEntries(
      config.columns.map((column) => [
        "accessorKey" in column ? column.accessorKey : "",
        column.meta,
      ]),
    );
    expect(meta.total).toEqual({
      label: "Total",
      type: "currency",
      operators: ["over", "under"],
      defaultOperator: "over",
    });
    expect(meta.placed?.operators).toEqual(["on", "before", "after"]);
    expect(meta.placed?.values).toBeTypeOf("function");
    expect(meta.gift).toEqual({
      label: "Gift",
      type: "boolean",
      values: ["false", "true"],
    });
    expect(meta.receipt).toEqual({ label: "Receipt", type: "image" });
    expect(meta.customer).toEqual({ label: "Name" });
    expect(meta.status).toEqual({
      label: "State",
      values: ["Paid", "Pending"],
    });
  });

  it("sorts by the columns the dataset says sort, and none the index holds nothing of", async () => {
    const { config } = openTableDataset(await build());
    const sorts = Object.fromEntries(
      config.columns.map((column) => [
        "accessorKey" in column ? column.accessorKey : "",
        column.enableSorting,
      ]),
    );
    expect(sorts.receipt).toBe(false);
    expect(sorts.tags).toBe(false);
    expect(sorts.total).toBe(true);
  });

  it("grants no search where there is nothing to search by", async () => {
    const none = openTableDataset(
      await build({
        search: false,
        columns: [{ key: "id", label: "Order", filterable: false }],
      }),
    );
    expect(none.config.permissions).toEqual({ search: false });
    expect(openTableDataset(await build()).config.permissions).toBeUndefined();
  });

  it("does not open another kind, or another version", async () => {
    const bundle = await build();
    expect(() =>
      openTableDataset({ ...bundle, kind: "series" as "records" }),
    ).toThrow(/Not a records dataset/);
    expect(() => openTableDataset({ ...bundle, version: 3 })).toThrow(
      /version 3/,
    );
  });

  it("serves any number of tables, each its own", async () => {
    const dataset = openTableDataset(await build());
    // The state a table starts from is the table's, laid over the dataset's.
    const config: Config<Order> = {
      ...dataset.config,
      initialState: {
        sorting: [{ id: "placed", desc: true }],
        pagination: { pageIndex: 0, pageSize: 2 },
      },
    };
    const make = (id: string) =>
      new TableService<Order>(
        id,
        config,
        createTableState(config),
        dataset.actions,
      );
    const one = make("one");
    const two = make("two");
    await Promise.all([one.init(), two.init()]);
    expect(ids(one.data)).toEqual(["b2", "a1"]);
    expect(one.rowCount).toBe(5);
    expect(one.table.getRowModel().rows.map((row) => row.id)).toEqual([
      "b2",
      "a1",
    ]);
    expect(Object.keys(one.query.fields)).toEqual([
      "id",
      "customer",
      "status",
      "total",
      "placed",
      "gift",
      "tags",
    ]);

    two.query.add({ kind: "filter", key: "status", value: "Paid" });
    await vi.waitFor(() => expect(ids(two.data)).toEqual(["a1", "c3"]));
    expect(two.rowCount).toBe(3);

    // One pages on from where it stood, whatever the other asked since.
    one.table.nextPage();
    await vi.waitFor(() => expect(ids(one.data)).toEqual(["d4", "c3"]));
    one.table.getColumn("total")?.toggleSorting(true);
    // The second page still, of the rows by their total.
    await vi.waitFor(() => expect(ids(one.data)).toEqual(["a1", "b2"]));
    expect(one.table.getColumn("receipt")?.getCanSort()).toBe(false);
  });
});

describe("openTableHead", () => {
  const make = async () => {
    const bundle = await build();
    const head = JSON.parse(JSON.stringify(headOf(bundle)));
    const fetch = vi.fn(async () => bundle);
    const dataset = new DatasetService<RecordsBundle<Order>>(
      "orders",
      { kind: "records", version: bundle.version },
      createDatasetState(),
      { fetch, now: () => NOW },
    );
    return { bundle, head, fetch, dataset };
  };

  /** A config as plain data: what of it is not a function. */
  const plain = (config: Config<Order>) => JSON.parse(JSON.stringify(config));

  it("reads the config an open dataset has, with nothing loaded", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { config } = openTableHead<Order>(head, dataset, { now: () => NOW });
    expect(fetch).not.toHaveBeenCalled();
    const open = openTableDataset(bundle, { now: () => NOW }).config;
    // A column's values are a list of an open dataset's, and asked of
    // the dataset of a head's: the rest is the same.
    const bare = (held: Config<Order>) => ({
      ...plain(held),
      columns: plain(held).columns.map(
        (column: { meta: { values?: unknown } }) => ({
          ...column,
          meta: { ...column.meta, values: undefined },
        }),
      ),
    });
    expect(bare(config)).toEqual(bare(open));
    expect(config.getRowId?.(loaded()[0]!, 0)).toBe("a1");
  });

  it("loads the dataset by the first fetch, and answers as an open one", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { config, actions } = openTableHead<Order>(head, dataset);
    const table = new TableService<Order>(
      "orders",
      config,
      createTableState(config),
      actions,
    );
    await table.init();
    expect(fetch).toHaveBeenCalledTimes(1);
    const open = openTableDataset(bundle).search(params());
    expect(ids(table.data)).toEqual(ids(open.data));
    expect(table.rowCount).toBe(open.rowCount);
    await table.fetch();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("draws a page it was handed with nothing loaded", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { config, actions } = openTableHead<Order>(head, dataset);
    // The container as a page built ahead hands it over: a page of rows,
    // read where the page was built.
    const state = createTableState(config);
    const first = openTableDataset(bundle).search(params());
    state.data = first.data;
    state.rowCount = first.rowCount;
    state.initialized = true;
    const table = new TableService<Order>("orders", config, state, actions);
    await table.init();
    expect(fetch).not.toHaveBeenCalled();
    expect(
      ids(table.table.getRowModel().rows.map((row) => row.original)),
    ).toEqual(ids(first.data));
  });
});
