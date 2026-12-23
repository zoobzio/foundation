import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import { frameKind, splitKind, stackKind } from "../src/kinds";
import { defineKind, readPage } from "../src/util";
import type { SplitSettings, StackRegion } from "../src/kinds";

describe("frameKind", () => {
  it("puts a header before a kind's regions and a footer after them", () => {
    const framed = frameKind({
      label: "Trio",
      schema: z.object({ tall: z.boolean() }),
      regions: ["start", "main", "end"],
    });
    expect(framed.regions).toEqual([
      "header",
      "start",
      "main",
      "end",
      "footer",
    ]);
    expectTypeOf(framed.regions).toEqualTypeOf<
      readonly ("header" | "start" | "main" | "end" | "footer")[]
    >();
    expect(framed.label).toBe("Trio");
    expectTypeOf<z.output<typeof framed.schema>>().toEqualTypeOf<{
      tall: boolean;
    }>();
  });

  it("leaves the kind it was handed as it is", () => {
    const body = defineKind({ schema: z.object({}), regions: ["main"] });
    frameKind(body);
    expect(body.regions).toEqual(["main"]);
  });

  it("names a region of the frame's once, where the frame puts it", () => {
    const framed = frameKind({
      schema: z.object({}),
      regions: ["footer", "main", "header"],
    });
    expect(framed.regions).toEqual(["header", "main", "footer"]);
  });
});

describe("the kinds", () => {
  it("frames a stack of one region", () => {
    expect(stackKind.regions).toEqual(["header", "main", "footer"]);
    expectTypeOf<StackRegion>().toEqualTypeOf<"header" | "main" | "footer">();
  });

  it("frames a split of two, on the side its config names", () => {
    expect(splitKind.regions).toEqual(["header", "main", "aside", "footer"]);
    expectTypeOf<SplitSettings>().toEqualTypeOf<{ side: "start" | "end" }>();
    expect(splitKind.schema.parse({})).toEqual({ side: "end" });
    expect(splitKind.schema.safeParse({ side: "top" }).success).toBe(false);
  });

  it("reads a page with a list for each region, the frame's among them", () => {
    const hero = { id: "hero", type: "welcome", payload: {} };
    const words = { id: "words", type: "article", payload: {} };
    const reading = readPage(
      { stack: stackKind, split: splitKind },
      {
        kind: "split",
        config: {},
        regions: { header: [hero], main: [words] },
      },
    );
    expect(reading).toMatchObject({
      ok: true,
      config: { side: "end" },
      regions: { header: [hero], main: [words], aside: [], footer: [] },
      held: {},
    });
  });

  it("keeps the header and the footer of a page read as another kind", () => {
    const hero = { id: "hero", type: "welcome", payload: {} };
    const week = { id: "week", type: "week", payload: {} };
    const regions = { header: [hero], aside: [week], footer: [week] };
    const reading = readPage(
      { stack: stackKind, split: splitKind },
      { kind: "stack", config: {}, regions },
    );
    expect(reading).toMatchObject({
      ok: true,
      regions: { header: [hero], main: [], footer: [week] },
      held: { aside: [week] },
    });
  });
});
