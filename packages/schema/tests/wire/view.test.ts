import { describe, expect, it } from "vitest";

import { view, viewBody, viewPath } from "../../src/wire/view";

const VIEW = {
  id: "v1",
  name: "By total",
  payload: { sort: "total" },
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

describe("view", () => {
  it("accepts a view as it was stored", () => {
    expect(view.parse(VIEW)).toEqual(VIEW);
  });

  it("holds the payload to no shape", () => {
    const stale = { ...VIEW, payload: ["created", 25] };
    expect(view.parse(stale)).toEqual(stale);
  });

  it("needs its id, its name and its dates", () => {
    for (const key of ["id", "name", "createdAt", "updatedAt"]) {
      const { [key]: _, ...rest } = VIEW as Record<string, unknown>;
      expect(view.safeParse(rest).success).toBe(false);
    }
  });
});

describe("viewBody", () => {
  it("takes a name and any JSON value", () => {
    const body = { name: "Mine", payload: [1, "two", null] };
    expect(viewBody.parse(body)).toEqual(body);
  });

  it("refuses an empty name, and a payload that is no JSON", () => {
    expect(viewBody.safeParse({ name: "", payload: {} }).success).toBe(false);
    expect(
      viewBody.safeParse({ name: "Mine", payload: new Date() }).success,
    ).toBe(false);
  });
});

describe("viewPath", () => {
  it("names a list and a view, neither empty", () => {
    const path = { surface: "orders", id: "v1" };
    expect(viewPath.parse(path)).toEqual(path);
    expect(viewPath.safeParse({ ...path, id: "" }).success).toBe(false);
    expect(viewPath.safeParse({ ...path, surface: "" }).success).toBe(false);
  });
});
