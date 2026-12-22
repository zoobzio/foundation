import { describe, expect, it, vi } from "vitest";
import {
  blockEmbedSrc,
  blockItems,
  blockKey,
  blockLine,
  blockProps,
  blockRenderers,
  blockTime,
  isBlockTree,
} from "../../src/utils/blocks";
import {
  BLOCK_LIST_DRAW,
  BLOCK_PROSE_DRAW_SCHEMA,
} from "../../src/constants/blocks";

describe("blockProps", () => {
  it("is the object fetched, and none for anything else", () => {
    expect(blockProps({ a: 1 })).toEqual({ a: 1 });
    expect(blockProps(null)).toEqual({});
    expect(blockProps("text")).toEqual({});
  });
});

describe("blockRenderers", () => {
  const A = { name: "A" };
  const B = { name: "B" };

  it("lays an entry over the one under its key, member by member", () => {
    const draw = BLOCK_PROSE_DRAW_SCHEMA;
    const merged = blockRenderers(
      { prose: { component: A, draw } },
      { prose: { component: B }, hero: { component: A } },
      undefined,
    );
    expect(merged).toEqual({
      prose: { component: B, draw },
      hero: { component: A },
    });
  });

  it("changes none of the layers", () => {
    const under = { prose: { component: A } };
    blockRenderers(under, { prose: { component: B } });
    expect(under.prose.component).toBe(A);
  });
});

describe("isBlockTree", () => {
  it("tells a tree from text and from nothing", () => {
    expect(isBlockTree({ type: "root", children: [] })).toBe(true);
    expect(isBlockTree("text")).toBe(false);
    expect(isBlockTree(undefined)).toBe(false);
  });
});

describe("blockKey", () => {
  it("is the item's own, or its place", () => {
    expect(blockKey({ key: "a" }, 3)).toBe("a");
    expect(blockKey({}, 3)).toBe("3");
  });
});

describe("blockLine", () => {
  /** An element holding a text, with what `blockLine` has it carry. */
  const line = (value: string | undefined) => {
    const change = vi.fn<(value: string) => void>();
    const el = document.createElement("p");
    el.textContent = value ?? "";
    const attrs = blockLine(value, change);
    const fire = (name: "onBlur" | "onKeydown", event: Event) => {
      Object.defineProperty(event, "currentTarget", { value: el });
      const handler = attrs[name];
      if (typeof handler === "function") handler(event);
    };
    return { el, attrs, change, fire };
  };

  it("makes the element one that plain text is written in", () => {
    const { attrs } = line("Faith");
    expect(attrs.contenteditable).toBe("plaintext-only");
    expect(attrs["data-editable"]).toBe("true");
  });

  it("hands the text on as the element is left, trimmed, where it changed", () => {
    const { el, change, fire } = line("Faith");
    fire("onBlur", new Event("blur"));
    expect(change).not.toHaveBeenCalled();
    el.textContent = "  Faith and works ";
    fire("onBlur", new Event("blur"));
    expect(change).toHaveBeenCalledExactlyOnceWith("Faith and works");
    // The element is as it was drawn: the block draws what it is handed.
    expect(el.textContent).toBe("Faith");
  });

  it("hands on a text that was emptied, and writes one where there was none", () => {
    const emptied = line("Faith");
    emptied.el.textContent = " ";
    emptied.fire("onBlur", new Event("blur"));
    expect(emptied.change).toHaveBeenCalledExactlyOnceWith("");
    const bare = line(undefined);
    bare.el.textContent = "New";
    bare.fire("onBlur", new Event("blur"));
    expect(bare.change).toHaveBeenCalledExactlyOnceWith("New");
  });

  it("Escape puts the text back, and Enter breaks no line", () => {
    const { el, change, fire } = line("Faith");
    el.textContent = "Fai";
    fire("onKeydown", new KeyboardEvent("keydown", { key: "Escape" }));
    expect(el.textContent).toBe("Faith");
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      cancelable: true,
    });
    fire("onKeydown", enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(change).not.toHaveBeenCalled();
  });

  it("follows no link the element is", () => {
    const { attrs } = line("Faith");
    const click = new MouseEvent("click", { cancelable: true });
    if (typeof attrs.onClickCapture === "function") attrs.onClickCapture(click);
    expect(click.defaultPrevented).toBe(true);
  });
});

describe("blockItems", () => {
  it("changes the one item, and hands the others on as they are", () => {
    const items = [{ title: "One" }, { title: "Two", body: "Words" }];
    const next = blockItems(items, 1, { title: "Second" });
    expect(next).toEqual([
      { title: "One" },
      { title: "Second", body: "Words" },
    ]);
    expect(next[0]).toBe(items[0]);
    expect(items[1]?.title).toBe("Two");
  });
});

describe("blockEmbedSrc", () => {
  it("keeps an http address and a path of the site's own", () => {
    expect(blockEmbedSrc("https://example.com/embed/1")).toBe(
      "https://example.com/embed/1",
    );
    expect(blockEmbedSrc("http://example.com")).toBe("http://example.com");
    expect(blockEmbedSrc(" /map ")).toBe("/map");
  });

  it("loads nothing that would run in the page, or that is no address", () => {
    expect(blockEmbedSrc("javascript:alert(1)")).toBeUndefined();
    expect(blockEmbedSrc("data:text/html,<p>")).toBeUndefined();
    expect(blockEmbedSrc("//example.com/x")).toBeUndefined();
    expect(blockEmbedSrc("not an address")).toBeUndefined();
    expect(blockEmbedSrc("")).toBeUndefined();
  });
});

describe("blockTime", () => {
  const format = BLOCK_LIST_DRAW.time;

  it("reads a time as the settings write it, and keeps the instant", () => {
    expect(blockTime("2026-10-04T18:00:00Z", format)).toEqual({
      time: "Oct 4, 2026",
      datetime: "2026-10-04T18:00:00Z",
    });
    expect(
      blockTime("2026-10-04T18:00:00Z", {
        ...format,
        zone: "America/Denver",
        date: "none",
        time: "short",
      }).time,
    ).toMatch(/12:00/);
  });

  it("has neither for no time, a bad one, or none of it written", () => {
    const none = { time: "", datetime: undefined };
    expect(blockTime(undefined, format)).toEqual(none);
    expect(blockTime("soon", format)).toEqual(none);
    expect(
      blockTime("2026-10-04", { ...format, date: "none", time: "none" }),
    ).toEqual(none);
  });
});
