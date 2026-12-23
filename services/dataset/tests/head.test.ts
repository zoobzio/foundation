// A head is what a dataset tells of itself without its records: the
// tests build a dataset, take its head through JSON as a manifest holds
// one, and ask of it what a service asks before the bundle is loaded.
import { describe, expect, it, vi } from "vitest";
import { headOf, headQuery, openHead } from "../src/head";
import { buildRecordsDataset, defineRecordsDataset } from "../src/kinds";
import { queryOf } from "../src/query";
import { DatasetService } from "../src/service";
import { createDatasetState } from "../src/state";
import { RECORDS_DATASET, SERIES_DATASET } from "../src/constants";
import type { Head, RecordsBundle } from "../src/types";

const NOW = new Date("2026-03-05T12:00:00Z");

type Order = { id: string; customer: string; total: number; placed: string };

const bundle = async (): Promise<RecordsBundle<Order>> =>
  JSON.parse(
    JSON.stringify(
      await buildRecordsDataset(
        defineRecordsDataset<Order>({
          load: () => [
            { id: "a", customer: "Ada", total: 40, placed: "2026-03-04" },
            { id: "b", customer: "Grace", total: 15, placed: "2026-03-03" },
          ],
          key: "id",
          columns: [
            { key: "customer", label: "Customer", sortable: true },
            { key: "total", label: "Total", type: "number" },
            { key: "placed", label: "Placed", type: "date" },
          ],
        }),
        { now: () => NOW },
      ),
    ),
  );

const make = async () => {
  const built = await bundle();
  const head: Head<RecordsBundle<Order>> = JSON.parse(
    JSON.stringify(headOf(built)),
  );
  const fetch = vi.fn(async () => built);
  const dataset = new DatasetService<RecordsBundle<Order>>(
    "orders",
    RECORDS_DATASET,
    createDatasetState(),
    { fetch, now: () => NOW },
  );
  return { built, head, fetch, dataset };
};

describe("headOf", () => {
  it("holds all of a bundle but its records and their index", async () => {
    const { built, head } = await make();
    expect(head).not.toHaveProperty("records");
    expect(head).not.toHaveProperty("index");
    expect(head.kind).toBe("records");
    expect(head.version).toBe(built.version);
    expect(head.built).toBe(built.built);
    expect(head.config).toEqual(built.config);
    expect(head.fields).toEqual(built.fields);
  });

  it("tells what the index does of itself", async () => {
    const { head } = await make();
    expect(head.text).toBe(true);
    expect(head.timeZone).toBe("UTC");
    expect(Object.keys(head.described)).toEqual([
      "customer",
      "total",
      "placed",
    ]);
    expect(head.described.total?.match).toBe("number");
  });
});

describe("headQuery", () => {
  it("reads the fields, operators, and literals an open index gives", async () => {
    const { built, head, dataset } = await make();
    dataset.load(built);
    const open = queryOf(built, dataset.index!, () => NOW);
    const read = headQuery(head, dataset, () => NOW);
    expect(read.searchable).toBe(open.searchable);
    expect(read.literals).toEqual(open.literals);
    expect(Object.keys(read.fields ?? {})).toEqual(
      Object.keys(open.fields ?? {}),
    );
    expect(read.fields?.total).toEqual(open.fields?.total);
    // The days of a date are generated, each query's its own.
    expect(typeof read.fields?.placed?.values).toBe(
      typeof open.fields?.placed?.values,
    );
  });

  it("asks the dataset for a field's values, and loads it by the first ask", async () => {
    const { head, dataset, fetch } = await make();
    const values = headQuery(head, dataset).fields?.customer?.values;
    expect(typeof values).toBe("function");
    expect(fetch).not.toHaveBeenCalled();
    if (typeof values !== "function") return;
    const lookup = { key: "customer", signal: new AbortController().signal };
    expect(await values("", lookup)).toEqual(["Ada", "Grace"]);
    expect(await values("gr", lookup)).toEqual(["Grace"]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("openHead", () => {
  it("opens a dataset that has loaded nothing", async () => {
    const { head, dataset, fetch } = await make();
    const opened = openHead(head, dataset, RECORDS_DATASET);
    expect(opened.dataset).toBe(dataset);
    expect(opened.head).toBe(head);
    expect(opened.query.searchable).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("throws for a head of another kind, or of another version", async () => {
    const { head, dataset } = await make();
    expect(() =>
      // A series is asked for of a records head.
      openHead(head as never, dataset as never, SERIES_DATASET),
    ).toThrow("Not a series dataset");
    expect(() =>
      openHead({ ...head, version: 9 }, dataset, RECORDS_DATASET),
    ).toThrow("version 9");
  });
});
