// A dataset is built once and opened in a browser: every test builds one
// from a definition, sends it through JSON as a served file is, and asks
// the opened dataset what a table would.
import { describe, expect, it, vi } from "vitest";
import {
  buildTableDataset,
  defineTableDataset,
  openTableDataset,
} from "../src/dataset";
import { TableService } from "../src/service";
import { createTableState } from "../src/state";
import type {
  DatasetBundle,
  DatasetDefinition,
  FetchParams,
} from "../src/types";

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

const definition: DatasetDefinition<Order> = {
  load: loaded,
  key: "id",
  columns: [
    {
      accessorKey: "id",
      size: 112,
      enableHiding: false,
      meta: { label: "Order" },
    },
    { accessorKey: "customer", meta: { label: "Customer", type: "text" } },
    { accessorKey: "status", meta: { label: "Status", type: "enum" } },
    {
      accessorKey: "total",
      meta: {
        label: "Total",
        type: "currency",
        operators: ["over", "under"],
        defaultOperator: "over",
      },
    },
    {
      accessorKey: "placed",
      meta: {
        label: "Placed",
        type: "datetime",
        operators: ["on", "before", "after"],
      },
    },
    { accessorKey: "gift", meta: { label: "Gift", type: "boolean" } },
    { accessorKey: "tags", enableSorting: false, meta: { label: "Tags" } },
    { accessorKey: "receipt", meta: { label: "Receipt", type: "image" } },
  ],
};

const build = async (
  overrides: Partial<DatasetDefinition<Order>> = {},
): Promise<DatasetBundle<Order>> => {
  const bundle = await buildTableDataset(
    defineTableDataset({ ...definition, ...overrides }),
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

describe("defineTableDataset", () => {
  it("marks the definition as a table's", () => {
    expect(defineTableDataset(definition).kind).toBe("table");
  });
});

describe("buildTableDataset", () => {
  it("hands the load the zone and the locale the dataset reads in", async () => {
    const load = vi.fn(loaded);
    await build({ load, timeZone: "Europe/Amsterdam", locale: "nl-NL" });
    expect(load).toHaveBeenCalledWith({
      timeZone: "Europe/Amsterdam",
      locale: "nl-NL",
    });
    await build({ load });
    expect(load).toHaveBeenLastCalledWith({
      timeZone: "UTC",
      locale: "en-US",
    });
  });

  it("keeps the rows as they were loaded", async () => {
    expect(ids((await build()).records)).toEqual([
      "a1",
      "b2",
      "c3",
      "d4",
      "e5",
    ]);
  });

  it("holds the config, the stamp, and nothing of the functions", async () => {
    const read = (row: Order) => row.customer.split(" ")[0];
    const bundle = await build({
      columns: [
        { accessorKey: "id", size: 112, meta: { label: "Order" } },
        { accessorKey: "customer", meta: { label: "Customer" }, read },
      ],
      initialState: { sorting: [{ id: "id", desc: true }] },
      currency: "EUR",
    });
    expect(bundle.kind).toBe("table");
    expect(bundle.version).toBe(2);
    expect(bundle.built).toBe("2026-03-05T12:00:00Z");
    expect(bundle.config).toEqual({
      key: "id",
      columns: [
        { accessorKey: "id", size: 112, meta: { label: "Order" } },
        { accessorKey: "customer", meta: { label: "Customer" } },
      ],
      initialState: { sorting: [{ id: "id", desc: true }] },
      currency: "EUR",
    });
    expect(bundle.fields).toEqual({
      id: { label: "Order" },
      customer: { label: "Customer" },
    });
    expect(bundle.index.fields.customer?.values).toEqual([
      "Ada",
      "Alan",
      "Édith",
      "Grace",
    ]);
  });

  it("matches each column as its type is, and holds none of a type with no matcher", async () => {
    const { index } = await build();
    expect(
      Object.fromEntries(
        Object.entries(index.fields).map(([key, { match }]) => [key, match]),
      ),
    ).toEqual({
      id: "text",
      customer: "text",
      status: "text",
      total: "number",
      placed: "datetime",
      gift: "text",
      tags: "text",
    });
    expect(index.fields.gift?.values).toEqual(["false", "true"]);
    expect(index.fields.tags?.values).toEqual(["bulk", "rush"]);
    expect(index.fields.total?.values).toEqual([15.5, 40, 64, 120]);
  });

  it("holds nothing of a column that is neither filtered on nor sorted by", async () => {
    const { index, fields } = await build({
      columns: [
        { accessorKey: "id" },
        {
          accessorKey: "customer",
          enableSorting: false,
          meta: { filterable: false },
        },
        { accessorKey: "status", meta: { filterable: false } },
      ],
    });
    expect(Object.keys(index.fields)).toEqual(["id", "status"]);
    expect(fields).toEqual({
      id: { label: "id" },
      status: { label: "status" },
    });
  });

  it("rejects an operator the column's matcher has none of", async () => {
    await expect(
      build({
        columns: [
          { accessorKey: "total", meta: { type: "number", operators: ["on"] } },
        ],
      }),
    ).rejects.toThrow(/"total".*"on"/);
  });

  it("rejects where the load does", async () => {
    await expect(
      build({ load: () => Promise.reject(new Error("down")) }),
    ).rejects.toThrow("down");
  });
});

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
          { accessorKey: "id" },
          {
            accessorKey: "gift",
            meta: { type: "boolean" },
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
          { accessorKey: "customer", meta: { label: "Name", values: false } },
          {
            accessorKey: "status",
            meta: { label: "State", values: ["Paid", "Pending"] },
          },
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

  it("sorts by no column the index holds nothing of", async () => {
    const { config } = openTableDataset(await build());
    const sorts = Object.fromEntries(
      config.columns.map((column) => [
        "accessorKey" in column ? column.accessorKey : "",
        column.enableSorting,
      ]),
    );
    expect(sorts.receipt).toBe(false);
    expect(sorts.tags).toBe(false);
    expect(sorts.total).toBeUndefined();
  });

  it("grants no search where there is nothing to search by", async () => {
    const none = openTableDataset(
      await build({
        search: false,
        columns: [{ accessorKey: "id", meta: { filterable: false } }],
      }),
    );
    expect(none.config.permissions).toEqual({ search: false });
    expect(openTableDataset(await build()).config.permissions).toBeUndefined();
  });

  it("does not open another kind, or another version", async () => {
    const bundle = await build();
    expect(() =>
      openTableDataset({ ...bundle, kind: "timeline" as "table" }),
    ).toThrow(/Not a table dataset/);
    expect(() => openTableDataset({ ...bundle, version: 3 })).toThrow(
      /version 3/,
    );
  });

  it("serves any number of tables, each its own", async () => {
    const dataset = openTableDataset(
      await build({
        initialState: {
          sorting: [{ id: "placed", desc: true }],
          pagination: { pageIndex: 0, pageSize: 2 },
        },
      }),
    );
    const make = (id: string) =>
      new TableService<Order>(
        id,
        dataset.config,
        createTableState(dataset.config),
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
