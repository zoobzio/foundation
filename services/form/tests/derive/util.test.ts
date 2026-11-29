import { describe, expect, it } from "vitest";
import { z } from "zod";
import { defaultOf, humanize, needed, read } from "../../src/derive/util";

describe("humanize", () => {
  it("reads a key in words", () => {
    expect(humanize("tagline")).toBe("Tagline");
    expect(humanize("taglineHighlight")).toBe("Tagline highlight");
    expect(humanize("max_length")).toBe("Max length");
    expect(humanize("date-input")).toBe("Date input");
    expect(humanize("")).toBe("");
  });
});

describe("defaultOf", () => {
  it("tells a default from none, through the wrappers", () => {
    expect(defaultOf(z.string())).toEqual({ has: false, value: undefined });
    expect(defaultOf(z.string().default("x").optional())).toEqual({
      has: true,
      value: "x",
    });
    expect(defaultOf(z.string().default("in").default("out"))).toEqual({
      has: true,
      value: "out",
    });
  });
});

describe("needed", () => {
  it("is whether the schema refuses a missing value", () => {
    expect(needed(z.string())).toBe(true);
    expect(needed(z.string().nullable())).toBe(true);
    expect(needed(z.string().optional())).toBe(false);
    expect(needed(z.string().default("x"))).toBe(false);
  });
});

describe("read", () => {
  it("reads a schema it has no kind for as unknown, under its own word", () => {
    expect(read(z.any())).toEqual({
      kind: "unknown",
      type: "any",
      settings: {},
    });
    expect(read(z.array(z.number()))).toEqual({
      kind: "unknown",
      type: "an array of number",
      settings: {},
    });
  });

  it("reads a union of anything but strings as unknown", () => {
    expect(read(z.union([z.literal("a"), z.number()])).kind).toBe("unknown");
    expect(read(z.literal(1)).kind).toBe("unknown");
  });

  it("reads an exclusive minimum as the limit", () => {
    expect(read(z.number().gt(0)).settings).toMatchObject({ min: 0 });
  });
});
