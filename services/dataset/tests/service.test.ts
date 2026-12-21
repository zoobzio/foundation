// The dataset service loads one bundle for every service that reads it:
// the tests hand it a fetch they settle themselves, and read what it
// holds, what it searched, and what it said of both.
import { describe, expect, it, vi } from "vitest";
import { buildDataset } from "../src/build";
import { columnsOf } from "../src/columns";
import { openDataset } from "../src/open";
import { DatasetService } from "../src/service";
import { createDatasetState } from "../src/state";
import type { Actions, Bundle, Options } from "../src/types";

type File = { name: string; dir: string; size: number; draft?: boolean };
type Settings = { key: "name" };
type Built = Bundle<"files", File, Settings>;

const files: File[] = [
  { name: "Logo", dir: "media/logos", size: 30 },
  { name: "Banner", dir: "media", size: 90 },
  { name: "Notes", dir: "", size: 10, draft: true },
];

const built = (records: File[] = files, kind = "files"): Built =>
  JSON.parse(
    JSON.stringify(
      buildDataset(
        records,
        {
          path: (file) => file.dir,
          fields: {
            size: { label: "Size", match: "number", read: (file) => file.size },
          },
        },
        {
          kind,
          version: 1,
          words: (file) => file.name,
          timeZone: "UTC",
          locale: "en-US",
          config: { key: "name" },
          now: () => new Date("2026-03-05T12:00:00Z"),
        },
      ),
    ),
  );

const bundle = (kind = "files"): Built => built(files, kind);

const make = (
  fetch: Actions<Built>["fetch"] = () => bundle(),
  options: Options = {},
) =>
  new DatasetService<Built>(
    "files",
    { kind: "files", version: 1 },
    createDatasetState(),
    { fetch },
    options,
  );

describe("createDatasetState", () => {
  it("starts with nothing asked for and nothing loaded", () => {
    expect(createDatasetState()).toEqual({
      loading: false,
      initialized: false,
      built: null,
      error: null,
    });
  });
});

describe("DatasetService", () => {
  it("holds nothing until a bundle is loaded", () => {
    const service = make();
    expect(service.ready).toBe(false);
    expect(service.bundle).toBeNull();
    expect(service.index).toBeNull();
    expect(service.records).toEqual([]);
    expect(service.query).toEqual({ literals: {}, searchable: false });
    expect(service.search({ text: "logo" })).toEqual([]);
    expect(service.branch([], [0, 1, 2])).toEqual({ records: [], folders: [] });
  });

  it("loads the bundle its fetch answers with", async () => {
    const service = make();
    const loaded = vi.fn();
    service.on("loaded", loaded);
    const first = service.init();
    expect(service.loading).toBe(true);
    expect(service.initialized).toBe(true);
    await expect(first).resolves.toBe(true);
    expect(service.loading).toBe(false);
    expect(service.ready).toBe(true);
    expect(service.built).toBe("2026-03-05T12:00:00Z");
    expect(service.records).toEqual(files);
    expect(service.bundle?.config).toEqual({ key: "name" });
    expect(service.query.fields?.size).toEqual({ label: "Size" });
    expect(loaded).toHaveBeenCalledWith({
      id: "files",
      built: "2026-03-05T12:00:00Z",
      size: 3,
    });
  });

  it("fetches once, however many ask for it", async () => {
    const fetch = vi.fn(async () => bundle());
    const service = make(fetch);
    await Promise.all([service.init(), service.init()]);
    await service.init();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("says why a fetch loaded nothing, and asks again the next time", async () => {
    const fetch = vi
      .fn<() => Promise<Built>>()
      .mockRejectedValueOnce(new Error("Not served"))
      .mockResolvedValueOnce(bundle());
    const service = make(fetch);
    const failed = vi.fn();
    service.on("failed", failed);
    await expect(service.init()).rejects.toThrow("Not served");
    expect(service.error).toBe("Not served");
    expect(service.loading).toBe(false);
    expect(service.ready).toBe(false);
    expect(failed).toHaveBeenCalledTimes(1);

    await expect(service.init()).resolves.toBe(true);
    expect(service.error).toBeNull();
    expect(service.ready).toBe(true);
  });

  it("does not load another kind, or another version", async () => {
    await expect(
      make(() => ({ ...bundle(), kind: "table" as "files" })).init(),
    ).rejects.toThrow("Not a files dataset: table");
    const service = make(() => ({ ...bundle(), version: 2 }));
    await expect(service.init()).rejects.toThrow(
      /files dataset of version 2 is not read: rebuild it for version 1/,
    );
    expect(service.error).toMatch(/version 2/);
    expect(() => make().load({ ...bundle(), version: 2 })).toThrow(/version 2/);
  });

  it("drops a fetch that settles after a later one began", async () => {
    const answers: ((bundle: Built) => void)[] = [];
    const service = make(
      () => new Promise<Built>((resolve) => answers.push(resolve)),
    );
    const first = service.fetch();
    const second = service.fetch();
    answers[1]?.({ ...bundle(), built: "2026-03-06T00:00:00Z" });
    await second;
    answers[0]?.(bundle());
    await first;
    expect(service.built).toBe("2026-03-06T00:00:00Z");
    expect(service.loading).toBe(false);
  });

  it("loads a bundle it is handed, with no fetch", () => {
    const fetch = vi.fn(() => bundle());
    const service = make(fetch);
    service.load(bundle());
    expect(service.ready).toBe(true);
    expect(service.initialized).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("writes through the middleware, and tells of each write", async () => {
    const changes: string[] = [];
    const service = make(undefined, {
      set: {
        state: { built: (next) => next?.replace("Z", "+00:00") ?? null },
      },
    });
    service.on("change", ({ field }) => changes.push(field));
    await service.init();
    expect(service.built).toBe("2026-03-05T12:00:00+00:00");
    expect(changes).toContain("loading");
    expect(changes).toContain("built");
  });

  it("answers a search as its index does, which keeps what it found", async () => {
    const service = make();
    await service.init();
    const order = { key: "size", direction: "desc" } as const;
    const found = service.search({ text: "" }, order);
    expect(found).toEqual([1, 0, 2]);
    expect(service.search({ text: "", filters: [] }, order)).toBe(found);
    expect(service.search({ text: "logo" })).toEqual([0]);
    expect(service.index?.id).toBe("files-search");
  });

  it("searches the bundle it holds, not the one before it", async () => {
    const service = make();
    await service.init();
    expect(service.search()).toEqual([0, 1, 2]);
    const one = files.slice(0, 1);
    service.load({ ...bundle(), ...built(one) });
    expect(service.search()).toEqual([0]);
  });

  it("reads the records at the places a search found", async () => {
    const service = make();
    await service.init();
    expect(service.read([2, 0, 9]).map(({ name }) => name)).toEqual([
      "Notes",
      "Logo",
    ]);
  });

  it("cuts a branch of its tree from what a search found", async () => {
    const service = make();
    await service.init();
    const found = service.search();
    expect(service.branch([], found)).toEqual({
      records: [2],
      folders: [{ key: "media", path: "media", count: 2 }],
    });
    expect(service.branch("media", found)).toEqual({
      records: [1],
      folders: [{ key: "logos", path: "media/logos", count: 1 }],
    });
  });
});

describe("openDataset", () => {
  it("loads a bundle into a dataset service of its own", () => {
    const {
      dataset,
      bundle: held,
      index,
      query,
    } = openDataset(bundle(), {
      kind: "files",
      version: 1,
    });
    expect(dataset.ready).toBe(true);
    expect(held).toBe(dataset.bundle);
    expect(index).toBe(dataset.index);
    expect(query).toBe(dataset.query);
  });

  it("reads the bundle a loaded dataset service holds", async () => {
    const service = make();
    await service.init();
    const opened = openDataset(service, { kind: "files", version: 1 });
    expect(opened.dataset).toBe(service);
    expect(opened.bundle).toBe(service.bundle);
  });

  it("does not open a dataset service of another kind, or one that loaded nothing", async () => {
    expect(() => openDataset(make(), { kind: "files", version: 1 })).toThrow(
      'The dataset "files" is not loaded: await its init first',
    );
    const service = make();
    await service.init();
    expect(() =>
      openDataset(service, { kind: "table" as "files", version: 1 }),
    ).toThrow("Not a table dataset: files");
  });
});

describe("columnsOf", () => {
  const { fields, words } = columnsOf<File>([
    { key: "name", label: "Name" },
    { key: "size", label: "Size", type: "filesize", operators: ["over"] },
    { key: "dir", label: "Folder", indexed: false },
    { key: "draft", label: "Draft", type: "boolean", values: false },
    { key: "thumb", label: "Thumb", type: "image" },
    { key: "shout", label: "Shout", read: (file) => file.name.toUpperCase() },
  ]);

  it("makes a field of each column that is indexed and has a matcher", () => {
    expect(Object.keys(fields)).toEqual(["name", "size", "draft", "shout"]);
    expect(fields.size).toMatchObject({
      label: "Size",
      match: "number",
      operators: ["over"],
    });
    expect(fields.draft).toMatchObject({ match: "text", values: false });
  });

  it("reads the property a column is keyed by, or what the column reads", () => {
    const [logo, , notes] = files;
    expect(fields.name?.read(logo!)).toBe("Logo");
    expect(fields.size?.read(logo!)).toBe(30);
    expect(fields.draft?.read(notes!)).toBe("true");
    expect(fields.draft?.read(logo!)).toBeNull();
    expect(fields.shout?.read(logo!)).toBe("LOGO");
  });

  it("names the words of a record: what its columns of text hold", () => {
    expect(words(files[0]!)).toEqual(["Logo", "media/logos", "LOGO"]);
  });
});
