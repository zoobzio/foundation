import { describe, expect, it } from "vitest";
import {
  ancestors,
  childId,
  explorerId,
  explorerPath,
  fields,
  fileId,
  prune,
  within,
} from "../src/util";
import { fakeFileColumns } from "./data";
import type { FakeFile } from "./data";
import type { ExplorerColumn } from "../src/types";

describe("explorerId / explorerPath", () => {
  it("reads the root's trail as the root id, and back", () => {
    expect(explorerId([])).toBe("");
    expect(explorerPath("")).toEqual([]);
  });

  it("joins a trail, and reads it back", () => {
    expect(explorerId(["media", "raw"])).toBe("media/raw");
    expect(explorerPath("media/raw")).toEqual(["media", "raw"]);
  });

  it("keeps a key that holds the separator one key", () => {
    const path = ["a/b", "c#d", "e f"];
    const id = explorerId(path);
    expect(id.split("/")).toHaveLength(3);
    expect(explorerPath(id)).toEqual(path);
    expect(id).not.toBe(explorerId(["a", "b", "c#d", "e f"]));
  });
});

describe("childId / fileId", () => {
  it("names a folder under its parent", () => {
    expect(childId("", "media")).toBe("media");
    expect(childId("media", "raw")).toBe("media/raw");
    expect(childId("media", "a/b")).toBe(explorerId(["media", "a/b"]));
  });

  it("names a file apart from a folder of the same key", () => {
    expect(fileId("media", "raw")).toBe("media#raw");
    expect(fileId("", "1")).toBe("#1");
    expect(fileId("media", "raw")).not.toBe(childId("media", "raw"));
  });
});

describe("ancestors / within", () => {
  it("lists the ids above a folder, from the root down", () => {
    expect(ancestors("")).toEqual([]);
    expect(ancestors("media")).toEqual([""]);
    expect(ancestors("media/raw/x")).toEqual(["", "media", "media/raw"]);
  });

  it("tells a folder under another", () => {
    expect(within("media/raw", "media")).toBe(true);
    expect(within("media", "media")).toBe(true);
    expect(within("media", "")).toBe(true);
    expect(within("mediate", "media")).toBe(false);
    expect(within("media", "media/raw")).toBe(false);
  });
});

describe("prune", () => {
  it("keeps the keys still listed", () => {
    expect([...prune(new Set(["a", "b", "c"]), ["a", "c", "d"])]).toEqual([
      "a",
      "c",
    ]);
  });

  it("answers the set itself where it loses nothing", () => {
    const selected = new Set(["a"]);
    expect(prune(selected, ["a", "b"])).toBe(selected);
  });
});

describe("fields", () => {
  it("makes one field per column, with dates suggested", () => {
    const made = fields(fakeFileColumns, "UTC");
    expect(Object.keys(made)).toEqual(["name", "size", "modified"]);
    expect(made.name).toEqual({ label: "Name" });
    expect(made.modified?.values).toBeTypeOf("function");
  });

  it("carries operators, a default among them, and what a layer added", () => {
    // A layer widens the column by declaration merging; here, by hand.
    const widened: ExplorerColumn<FakeFile> & { icon: string } = {
      key: "size",
      label: "Size",
      operators: ["gt", "lt"],
      defaultOperator: "gt",
      icon: "weight",
    };
    const made = fields(
      [widened, { key: "name", label: "Name", defaultOperator: "eq" }],
      "UTC",
    );
    expect(made.size).toEqual({
      label: "Size",
      operators: ["gt", "lt"],
      defaultOperator: "gt",
      icon: "weight",
    });
    expect(made.name).toEqual({ label: "Name" });
  });
});
