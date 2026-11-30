import { describe, expect, it } from "vitest";

import { problem } from "../../src/wire/problem";

describe("problem", () => {
  it("is a code and a sentence", () => {
    const body = { error: "not_found", message: "no user with id ada" };
    expect(problem.parse(body)).toEqual(body);
    expect(problem.safeParse({ error: "not_found" }).success).toBe(false);
  });
});
