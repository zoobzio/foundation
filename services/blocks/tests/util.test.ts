import { describe, expect, it } from "vitest";
import { merge, messageOf, signature } from "../src/util";

describe("merge", () => {
  it("lays plain objects over each other, all the way down", () => {
    const base = { a: 1, deep: { x: 1, y: 2 } };
    expect(merge(base, { deep: { y: 3 } })).toEqual({
      a: 1,
      deep: { x: 1, y: 3 },
    });
  });

  it("replaces an array whole", () => {
    expect(merge({ tags: ["a", "b"] }, { tags: ["c"] })).toEqual({
      tags: ["c"],
    });
  });

  it("leaves what is under an undefined member, and under no layer", () => {
    expect(merge({ a: 1, b: 2 }, { a: undefined }, undefined)).toEqual({
      a: 1,
      b: 2,
    });
  });

  it("lays each layer over the ones before it", () => {
    expect(merge({ a: 1, b: 1, c: 1 }, { b: 2, c: 2 }, { c: 3 })).toEqual({
      a: 1,
      b: 2,
      c: 3,
    });
  });

  it("lets a null replace", () => {
    const base: { a: { x: number } | null } = { a: { x: 1 } };
    expect(merge(base, { a: null })).toEqual({ a: null });
  });

  it("changes nothing it is given", () => {
    const base = { deep: { x: 1 } };
    const over = { deep: { y: 2 } };
    const merged = merge<object>(base, over);
    expect(base).toEqual({ deep: { x: 1 } });
    expect(over).toEqual({ deep: { y: 2 } });
    expect(merged).not.toBe(base);
  });
});

describe("signature", () => {
  it("is the same for the same data, and moves with it", () => {
    expect(signature({ a: [1, 2] })).toBe(signature({ a: [1, 2] }));
    expect(signature({ a: [1, 2] })).not.toBe(signature({ a: [1, 3] }));
  });

  it("is a string for no payload", () => {
    expect(signature(undefined)).toBe("");
  });
});

describe("messageOf", () => {
  it("reads an error's message, and anything else as a string", () => {
    expect(messageOf(new Error("down"))).toBe("down");
    expect(messageOf("down")).toBe("down");
  });
});
