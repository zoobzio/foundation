// The registry's types, checked by the compiler: each `@ts-expect-error`
// is a block, a patch, or an adapter the types must refuse.
import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import { BlocksService } from "../src/service";
import { createBlocksState } from "../src/state";
import { defineAdapter } from "../src/util";
import type { Block, BlockOf, PayloadOf, RendererOf } from "../src/types";
import { adapters } from "./data";

describe("the registry", () => {
  it("types a block by its discriminator", () => {
    expectTypeOf<RendererOf<"post">>().toEqualTypeOf<"cards">();
    expectTypeOf<PayloadOf<"post">>().toEqualTypeOf<{ limit: number }>();
    expectTypeOf<PayloadOf<"banner">>().toEqualTypeOf<{
      text: string;
      loud?: boolean | undefined;
    }>();
    expectTypeOf<Block["type"]>().toEqualTypeOf<
      "text" | "banner" | "post" | "author"
    >();

    const narrow = (block: Block) => {
      if (block.type === "post") {
        expectTypeOf(block).toEqualTypeOf<BlockOf<"post">>();
      }
    };
    expect(narrow).toBeTypeOf("function");
  });

  it("refuses what the registry does not hold", () => {
    const blocks: Block[] = [
      {
        id: "a",
        type: "post",
        // @ts-expect-error: a payload of another type
        payload: { text: "no" },
      },
      {
        id: "b",
        // @ts-expect-error: a type with no adapter
        type: "gone",
        // @ts-expect-error: and so no payload it could have
        payload: null,
      },
      {
        id: "c",
        type: "post",
        payload: { limit: 1 },
        // @ts-expect-error: a setting the renderer does not have
        draw: { width: "wide" },
      },
      {
        id: "d",
        type: "text",
        payload: { text: "" },
        // @ts-expect-error: a setting of the wrong kind, a level down
        draw: { tone: { muted: 1 } },
      },
    ];
    expect(blocks).toHaveLength(4);
  });

  it("checks an adapter's fetch and draw against its renderer", () => {
    defineAdapter({
      renderer: "prose",
      schema: z.object({ slug: z.string() }),
      // @ts-expect-error: not what the prose renderer draws
      fetch: ({ slug }) => ({ items: [slug] }),
    });
    defineAdapter({
      renderer: "cards",
      schema: z.object({}),
      // @ts-expect-error: not a setting of the cards renderer
      draw: { width: "wide" },
      fetch: () => ({ items: [] }),
    });
    defineAdapter({
      renderer: "prose",
      schema: z.object({}),
      context: z.object({ params: z.object({ id: z.string() }) }),
      // @ts-expect-error: not what the context's schema yields
      fetch: (_payload, { params }) => ({ text: params.slug }),
    });
    defineAdapter({
      renderer: "prose",
      schema: z.object({}),
      // @ts-expect-error: an adapter with no schema of it reads no context
      fetch: (_payload, context) => ({ text: context.params.id }),
    });
    defineAdapter({
      // @ts-expect-error: no such renderer
      renderer: "gone",
      schema: z.object({}),
      fetch: () => ({ text: "" }),
    });
    expect(true).toBe(true);
  });

  it("names a new block with a UUID where no key is given", () => {
    const service = new BlocksService("t", {}, createBlocksState(), {
      adapters,
    });
    const block = service.insert({ type: "text", payload: { text: "" } });
    expect(block.id).toMatch(/^[0-9a-f-]{36}$/);
    // @ts-expect-error: a draft is checked as a block is
    service.insert({ type: "text", payload: { limit: 1 } });
    // @ts-expect-error: a patch cannot change the type
    service.update(block.id, { type: "post" });
  });
});
