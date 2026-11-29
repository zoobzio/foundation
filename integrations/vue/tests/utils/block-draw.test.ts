// The schema of each renderer's `draw`: it names every setting the
// renderer has, takes the renderer's defaults and an empty draw, and
// derives a form of the settings.
import { describe, expect, it } from "vitest";
import { createFormConfig } from "@zoobzio/form";
import {
  BLOCK_CARDS_DRAW,
  BLOCK_CARDS_DRAW_SCHEMA,
  BLOCK_EMBED_DRAW,
  BLOCK_EMBED_DRAW_SCHEMA,
  BLOCK_HERO_DRAW,
  BLOCK_HERO_DRAW_SCHEMA,
  BLOCK_LIST_DRAW,
  BLOCK_LIST_DRAW_SCHEMA,
  BLOCK_PROSE_DRAW,
  BLOCK_PROSE_DRAW_SCHEMA,
} from "../../src/constants/blocks";

const renderers = [
  ["prose", BLOCK_PROSE_DRAW_SCHEMA, BLOCK_PROSE_DRAW],
  ["hero", BLOCK_HERO_DRAW_SCHEMA, BLOCK_HERO_DRAW],
  ["cards", BLOCK_CARDS_DRAW_SCHEMA, BLOCK_CARDS_DRAW],
  ["list", BLOCK_LIST_DRAW_SCHEMA, BLOCK_LIST_DRAW],
  ["embed", BLOCK_EMBED_DRAW_SCHEMA, BLOCK_EMBED_DRAW],
] as const;

describe.each(renderers)("the draw schema of %s", (_, schema, defaults) => {
  it("names every setting of the renderer, and no other", () => {
    expect(Object.keys(schema.shape).toSorted()).toEqual(
      Object.keys(defaults).toSorted(),
    );
  });

  it("takes the defaults, and a draw with nothing in it", () => {
    expect(schema.parse(defaults)).toEqual(defaults);
    expect(schema.parse({})).toEqual({});
  });

  it("derives a form with nothing required and nothing to start from", () => {
    const config = createFormConfig(schema);
    expect(config.defaults).toBeUndefined();
    expect(JSON.stringify(config.fields)).not.toContain('"required"');
  });
});

describe("the forms of the settings", () => {
  it("reads a choice as a select and a group as a group", () => {
    expect(createFormConfig(BLOCK_CARDS_DRAW_SCHEMA).fields).toEqual([
      {
        type: "select",
        key: "columns",
        label: "Columns",
        options: ["auto", "1", "2", "3", "4"].map((value) => ({
          value,
          label: value === "auto" ? "Auto" : value,
        })),
      },
      {
        type: "select",
        key: "media",
        label: "Media",
        options: [
          { value: "top", label: "Top" },
          { value: "start", label: "Start" },
        ],
      },
    ]);
    expect(createFormConfig(BLOCK_LIST_DRAW_SCHEMA).fields).toMatchObject([
      { type: "checkbox", key: "ordered" },
      {
        type: "group",
        key: "time",
        fields: [
          { type: "text", key: "locale" },
          { type: "text", key: "zone" },
          { type: "select", key: "date" },
          { type: "select", key: "time" },
        ],
      },
    ]);
  });

  it("refuses a setting the renderer does not take", () => {
    expect(BLOCK_CARDS_DRAW_SCHEMA.safeParse({ columns: 3 }).success).toBe(
      false,
    );
  });
});
