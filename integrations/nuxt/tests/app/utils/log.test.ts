// What a line of the log keeps of its data: plain data, whatever it was
// handed, since the backlog goes to the visitor in the page's payload.
import { describe, expect, it } from "vitest";
import { logData, logValue } from "../../../app/utils/log";

describe("logValue", () => {
  it("keeps plain data as it is, in a copy", () => {
    const at = new Date("2026-10-22T12:00:00.000Z");
    const data = { id: "home", list: [1, "two", null], nested: { at } };
    const kept = logValue(data);
    expect(kept).toEqual(data);
    expect(kept).not.toBe(data);
  });

  it("keeps an error as its name and its message", () => {
    const kept = logValue(new TypeError("down"));
    expect(kept).toEqual({ name: "TypeError", message: "down" });
    expect(Object.getPrototypeOf(kept)).toBe(Object.prototype);
  });

  it("keeps an error's status, its issues, and its cause", () => {
    const error = Object.assign(
      new Error("No sermon", { cause: new Error("down") }),
      { statusCode: 404, issues: [{ path: ["params", "id"] }] },
    );
    expect(logValue(error)).toEqual({
      name: "Error",
      message: "No sermon",
      statusCode: 404,
      issues: [{ path: ["params", "id"] }],
      cause: { name: "Error", message: "down" },
    });
  });

  it("names a function, and reads an instance as its members", () => {
    class Held {
      id = "held";
      read() {
        return this.id;
      }
    }
    expect(logValue({ fetch: function load() {}, held: new Held() })).toEqual({
      fetch: "[Function load]",
      held: { id: "held" },
    });
    expect(logValue(() => {})).toBe("[Function anonymous]");
    expect(logValue(Symbol("mark"))).toBe("Symbol(mark)");
  });

  it("keeps a set and a map, and what they hold", () => {
    const kept = logValue({
      set: new Set([new Error("a")]),
      map: new Map([["b", new Error("b")]]),
    });
    expect(kept).toEqual({
      set: new Set([{ name: "Error", message: "a" }]),
      map: new Map([["b", { name: "Error", message: "b" }]]),
    });
  });

  it("cuts a value that holds itself, and keeps one held twice", () => {
    const shared = { id: "shared" };
    const loop: Record<string, unknown> = { a: shared, b: shared };
    loop.self = loop;
    expect(logValue(loop)).toEqual({
      a: { id: "shared" },
      b: { id: "shared" },
      self: "[Circular]",
    });
  });
});

describe("logData", () => {
  it("keeps each member of a line's data", () => {
    const data: Record<string, unknown> = { id: "home", cause: new Error("x") };
    data.self = data;
    expect(logData(data)).toEqual({
      id: "home",
      cause: { name: "Error", message: "x" },
      self: "[Circular]",
    });
  });
});
