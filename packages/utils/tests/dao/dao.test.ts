// What a request carries, as the wire validators parsed it, into what a
// query takes, as the data validators of `@zoobzio/schema` hold it.
import {
  roleArguments,
  userArguments,
  userDraftArguments,
  userMetaArguments,
  viewArguments,
} from "@zoobzio/schema/data";
import { roleBody, userBody, userDraft, viewBody } from "@zoobzio/schema/wire";
import { describe, expect, it } from "vitest";

import {
  toRoleArguments,
  toUserArguments,
  toUserDraftArguments,
  toUserMetaArguments,
  toViewArguments,
} from "../../src/dao";

const ID = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";

describe("toUserDraftArguments", () => {
  it("writes a member the request left out as null", () => {
    const made = toUserDraftArguments(
      userDraft.parse({ email: "ada@example.com" }),
    );
    expect(made).toEqual({
      email: "ada@example.com",
      name: null,
      picture: null,
    });
    expect(userDraftArguments.safeParse(made).success).toBe(true);
  });
});

describe("toUserArguments", () => {
  it("puts the id of the path beside the body", () => {
    const body = userBody.parse({ email: null, name: "Ada", picture: null });
    const made = toUserArguments({ id: ID }, body);
    expect(made).toEqual({ id: ID, email: null, name: "Ada", picture: null });
    expect(userArguments.safeParse(made).success).toBe(true);
  });
});

describe("toUserMetaArguments", () => {
  it("writes the meta whole, under the id of the path", () => {
    const made = toUserMetaArguments({ id: ID }, { theme: "dark" });
    expect(made).toEqual({ id: ID, meta: { theme: "dark" } });
    expect(userMetaArguments.safeParse(made).success).toBe(true);
  });
});

describe("toRoleArguments", () => {
  it("writes the role under the name of the path", () => {
    const made = toRoleArguments({ name: "editor" }, roleBody.parse({}));
    expect(made).toEqual({ name: "editor", description: null });
    expect(roleArguments.safeParse(made).success).toBe(true);
  });
});

describe("toViewArguments", () => {
  const path = { surface: "orders", id: "v1" };
  const body = viewBody.parse({ name: "Mine", payload: { sort: "total" } });

  it("writes whose view it is, of which list, and what it holds", () => {
    const made = toViewArguments(ID, path, body);
    expect(made).toEqual({
      user: ID,
      surface: "orders",
      id: "v1",
      name: "Mine",
      payload: { sort: "total" },
    });
    expect(viewArguments.safeParse(made).success).toBe(true);
  });

  it("stores the payload the schema of the list made, when given one", () => {
    const made = toViewArguments(ID, path, body, { sort: "total", size: 10 });
    expect(made.payload).toEqual({ sort: "total", size: 10 });
  });
});
