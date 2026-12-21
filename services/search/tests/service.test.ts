// The search service reads records as they are added, wherever it runs:
// the tests load, add, and remove records of a key of their own, ask what
// a query would, and carry what is held through a snapshot and back.
import { describe, expect, it, vi } from "vitest";
import { searchOf } from "../src/build";
import { SearchService } from "../src/service";
import { createSearchState } from "../src/state";
import type { Actions, Change, Index } from "../src/types";

type File = { id: string; name: string; dir: string; size: number };

const files: File[] = [
  { id: "logo", name: "Logo mark", dir: "media/logos", size: 30 },
  { id: "banner", name: "Banner", dir: "media", size: 90 },
  { id: "notes", name: "Meeting notes", dir: "", size: 10 },
];

const wiring: Actions<File> = {
  key: (file) => file.id,
  text: (file) => file.name,
  fields: {
    size: { match: "number", read: (file) => file.size },
    dir: { match: "path", read: (file) => file.dir },
  },
};

const make = (actions: Actions<File> = wiring) => {
  const state = createSearchState();
  const service = new SearchService<File>("files", {}, state, actions);
  const changed = vi.fn();
  service.on("changed", changed);
  return { service, state, changed };
};

const loaded = () => {
  const made = make();
  made.service.load(files);
  return made;
};

const through = (index: Index): Index => JSON.parse(JSON.stringify(index));

describe("createSearchState", () => {
  it("starts with no record and no change", () => {
    expect(createSearchState()).toEqual({ size: 0, revision: 0 });
  });
});

describe("SearchService", () => {
  it("holds nothing until records are loaded, and tells of its fields", () => {
    const { service } = make();
    expect(service.size).toBe(0);
    expect(service.text).toBe(true);
    expect(service.timeZone).toBe("UTC");
    expect(service.locale).toBe("en-US");
    expect(service.fields).toEqual({
      size: { match: "number" },
      dir: { match: "path" },
    });
    expect(service.search()).toEqual([]);
    expect(service.values("size")).toEqual([]);
  });

  it("throws where a field is misdefined", () => {
    expect(() =>
      make({ fields: { size: { read: () => 1, operators: ["over"] } } }),
    ).toThrow(/"size".*"over"/);
  });

  it("answers with the keys of the records found, in the order they were added", () => {
    const { service, state, changed } = loaded();
    expect(state.size).toBe(3);
    expect(service.search()).toEqual(["logo", "banner", "notes"]);
    expect(service.search({ text: "notes" })).toEqual(["notes"]);
    expect(
      service.search({ filters: [{ key: "size", op: "over", value: "20" }] }),
    ).toEqual(["logo", "banner"]);
    expect(service.search({}, { key: "size" })).toEqual([
      "notes",
      "logo",
      "banner",
    ]);
    expect(changed).toHaveBeenCalledExactlyOnceWith({
      id: "files",
      size: 3,
      revision: 1,
    });
  });

  it("knows a record of no key by a count, from zero", () => {
    const { key: _k, ...rest } = wiring;
    const { service } = make(rest);
    service.load(files);
    expect(service.search({ text: "banner" })).toEqual([1]);
    service.remove(1);
    service.add({ id: "x", name: "Extra", dir: "", size: 1 });
    expect(service.search()).toEqual([0, 2, 3]);
  });

  it("adds a record, and finds it", () => {
    const { service, state } = loaded();
    service.add({ id: "icon", name: "Icon", dir: "media/logos", size: 5 });
    expect(state.size).toBe(4);
    expect(state.revision).toBe(2);
    expect(service.has("icon")).toBe(true);
    expect(service.search({ text: "icon" })).toEqual(["icon"]);
    expect(service.values("size")).toEqual([5, 10, 30, 90]);
    expect(service.search({}, { key: "size" })[0]).toBe("icon");
  });

  it("adds several in one change", () => {
    const { service, changed } = loaded();
    service.add([
      { id: "a", name: "Alpha", dir: "", size: 1 },
      { id: "b", name: "Beta", dir: "", size: 2 },
    ]);
    expect(service.size).toBe(5);
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it("puts a record over the one of its key, in its place", () => {
    const { service } = loaded();
    service.add({ id: "banner", name: "Masthead", dir: "", size: 7 });
    expect(service.size).toBe(3);
    expect(service.search()).toEqual(["logo", "banner", "notes"]);
    expect(service.search({ text: "banner" })).toEqual([]);
    expect(service.search({ text: "masthead" })).toEqual(["banner"]);
    expect(service.values("size")).toEqual([7, 10, 30]);
  });

  it("takes a record out, and no longer finds it", () => {
    const { service, state, changed } = loaded();
    service.remove("logo");
    expect(state.size).toBe(2);
    expect(service.has("logo")).toBe(false);
    expect(service.search()).toEqual(["banner", "notes"]);
    expect(service.search({ text: "logo" })).toEqual([]);
    expect(service.values("dir")).toEqual(["", "media"]);
    service.remove(["banner", "notes"]);
    expect(service.size).toBe(0);
    changed.mockClear();
    service.remove("nothing");
    expect(changed).not.toHaveBeenCalled();
  });

  it("loads over what it held", () => {
    const { service } = loaded();
    service.load(files.slice(2));
    expect(service.search()).toEqual(["notes"]);
    expect(service.search({ text: "logo" })).toEqual([]);
  });

  it("keeps what a search found until another is asked or the records change", () => {
    const { service } = loaded();
    const found = service.search({ text: "" }, { key: "size" });
    expect(service.search({ filters: [] }, { key: "size" })).toBe(found);
    expect(service.search({ text: "logo" })).not.toBe(found);
    const again = service.search({}, { key: "size" });
    service.add({ id: "icon", name: "Icon", dir: "", size: 5 });
    expect(service.search({}, { key: "size" })).not.toBe(again);
  });

  it("cuts a branch of a tree from the keys a search found", () => {
    const { service } = loaded();
    const found = service.search();
    expect(service.branch("dir", [], found)).toEqual({
      records: ["notes"],
      folders: [{ key: "media", path: "media", count: 2 }],
    });
    expect(service.branch("dir", "media", found)).toEqual({
      records: ["banner"],
      folders: [{ key: "logos", path: "media/logos", count: 1 }],
    });
    expect(service.branch("size", [], found)).toEqual({
      records: [],
      folders: [],
    });
  });

  it("emits change for each write of the container", () => {
    const { service } = make();
    const changes: Change[] = [];
    service.on("change", (change) => changes.push(change));
    service.load(files);
    expect(changes).toEqual([
      { field: "size", before: 0, after: 3 },
      { field: "revision", before: 0, after: 1 },
    ]);
  });
});

describe("a snapshot", () => {
  it("is plain JSON of what is held, with the keys of its records", () => {
    const index = loaded().service.snapshot();
    expect(through(index)).toEqual(index);
    expect(index.size).toBe(3);
    expect(index.keys).toEqual(["logo", "banner", "notes"]);
    expect(index.timeZone).toBe("UTC");
    expect(index.locale).toBe("en-US");
    expect(index.fields.size?.values).toEqual([10, 30, 90]);
  });

  it("names no keys where each record is known by its place", () => {
    const search = searchOf<File>({ text: (file) => file.name });
    search.load(files);
    expect(search.snapshot().keys).toBeUndefined();
  });

  it("is restored into a search that reads no record, and answers the same", () => {
    const index = through(loaded().service.snapshot());
    const { service, state, changed } = make({});
    expect(service.text).toBe(false);
    service.restore(index);
    expect(state.size).toBe(3);
    expect(service.text).toBe(true);
    expect(service.fields).toEqual({
      size: { match: "number" },
      dir: { match: "path" },
    });
    expect(service.search({ text: "notes" })).toEqual(["notes"]);
    expect(service.search({}, { key: "size", direction: "desc" })).toEqual([
      "banner",
      "logo",
      "notes",
    ]);
    expect(service.has("logo")).toBe(true);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("takes its zone, its locale, and its stop words from what it restores", () => {
    const from = searchOf<File>({
      text: (file) => file.name,
      timeZone: "Europe/Amsterdam",
      locale: "nl-NL",
      stopWords: ["notes"],
    });
    from.load(files);
    const { service } = make({});
    service.restore(through(from.snapshot()));
    expect(service.timeZone).toBe("Europe/Amsterdam");
    expect(service.locale).toBe("nl-NL");
    expect(service.snapshot().stops).toEqual(["notes"]);
  });

  it("is changed after it is restored, where the wiring reads a record", () => {
    const { service } = make();
    service.restore(through(loaded().service.snapshot()));
    service.remove("banner");
    service.add({ id: "icon", name: "Icon", dir: "media", size: 5 });
    expect(service.search()).toEqual(["logo", "notes", "icon"]);
    expect(service.search({ text: "banner" })).toEqual([]);
    expect(service.values("size")).toEqual([5, 10, 30]);
    expect(service.branch("dir", "media", service.search())).toEqual({
      records: ["icon"],
      folders: [{ key: "logos", path: "media/logos", count: 1 }],
    });
    // And what it holds then is a snapshot as any other.
    const again = make({});
    again.service.restore(through(service.snapshot()));
    expect(again.service.search({ text: "icon" })).toEqual(["icon"]);
  });

  it("takes a record out with no wiring, and adds none", () => {
    const { service } = make({});
    service.restore(through(loaded().service.snapshot()));
    service.remove("logo");
    expect(service.search()).toEqual(["banner", "notes"]);
    expect(() =>
      service.add({ id: "icon", name: "Icon", dir: "", size: 5 }),
    ).toThrow(/reads no field "size" of a record/);
  });

  it("is not restored from another version", () => {
    const { service } = make();
    expect(() =>
      service.restore({ ...loaded().service.snapshot(), version: 1 }),
    ).toThrow(/version 1 is not read/);
  });
});
