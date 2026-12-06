import { describe, expect, it } from "vitest";
import { PAGES_STATE_FIELDS } from "../src/constants";
import { createPagesState } from "../src/state";
import { makeSite } from "./data";

describe("createPagesState", () => {
  it("starts with no tree, no page open, and nothing out", () => {
    expect(createPagesState()).toEqual({
      tree: null,
      page: null,
      draft: null,
      unread: null,
      conflict: null,
      loading: false,
      opening: false,
      saving: false,
      initialized: false,
    });
  });

  it("holds a tree it is given", async () => {
    const tree = await makeSite().tree();
    expect(createPagesState(tree).tree).toBe(tree);
  });

  it("has the fields the service iterates", () => {
    expect(Object.keys(createPagesState()).sort()).toEqual(
      Object.keys(PAGES_STATE_FIELDS).sort(),
    );
  });
});
