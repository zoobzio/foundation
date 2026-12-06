// The registry's types, checked by the compiler: each `@ts-expect-error`
// is a page or a kind the types must refuse.
import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import { defineKind } from "../src/util";
import type {
  ConfigOf,
  Content,
  ContentOf,
  Page,
  RegionOf,
  SettingsOf,
} from "../src/types";

describe("the registry", () => {
  it("types what a page is made of by its discriminator", () => {
    expectTypeOf<Content["kind"]>().toEqualTypeOf<"stack" | "sidebar">();
    expectTypeOf<RegionOf<"stack">>().toEqualTypeOf<"main">();
    expectTypeOf<RegionOf<"sidebar">>().toEqualTypeOf<"main" | "aside">();
    // A config is stored as its schema's input, and read as its output.
    expectTypeOf<ConfigOf<"sidebar">>().toEqualTypeOf<{
      side: "start" | "end";
      width?: number | undefined;
    }>();
    expectTypeOf<SettingsOf<"sidebar">>().toEqualTypeOf<{
      side: "start" | "end";
      width: number;
    }>();

    const narrow = (content: Content) => {
      if (content.kind === "sidebar") {
        expectTypeOf(content).toEqualTypeOf<ContentOf<"sidebar">>();
      }
    };
    expect(narrow).toBeTypeOf("function");
  });

  it("types a page as where it stands and what it is made of", () => {
    const narrow = (page: Page) => {
      expectTypeOf(page.path).toEqualTypeOf<string>();
      expectTypeOf(page.revision).toEqualTypeOf<number>();
      if (page.kind === "sidebar") {
        expectTypeOf(page.config.side).toEqualTypeOf<"start" | "end">();
      }
    };
    expect(narrow).toBeTypeOf("function");
  });

  it("refuses what the registry does not hold", () => {
    const contents: Content[] = [
      // @ts-expect-error: a config without what the kind needs
      { kind: "sidebar", config: {}, regions: {} },
      {
        // @ts-expect-error: a kind the app has none of
        kind: "gallery",
        config: {},
        regions: {},
      },
      {
        kind: "sidebar",
        // @ts-expect-error: a setting of the wrong type
        config: { side: "top" },
        regions: {},
      },
      // A region the kind does not draw is kept all the same.
      { kind: "stack", config: {}, regions: { aside: [] } },
    ];
    expect(contents).toHaveLength(4);
  });
});

describe("defineKind", () => {
  it("infers the schema and the names of the regions", () => {
    const hero = defineKind({
      schema: z.object({ tall: z.boolean() }),
      regions: ["banner", "main"],
    });
    expectTypeOf(hero.regions).toEqualTypeOf<readonly ("banner" | "main")[]>();
    expectTypeOf<z.output<typeof hero.schema>>().toEqualTypeOf<{
      tall: boolean;
    }>();
    expect(hero.regions).toEqual(["banner", "main"]);
  });
});
