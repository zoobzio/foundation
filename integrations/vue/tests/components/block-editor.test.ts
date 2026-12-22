// The block editor: the blocks as they are drawn, each under a bar of its
// actions, a dialog that adds or edits one through the form of its
// adapter's schema and its renderer's, and the list edited by the bars'
// buttons and by drag.
import type { Block, Registry, State } from "@zoobzio/blocks";

import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { reactive } from "vue";
import { z } from "zod";
import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import BlockEditor from "../../src/components/block-editor.vue";
import { adapters, api, fakeBlocks } from "#test/data/blocks";
import { makeBlocks } from "#test/mount/blocks";

const sermons = vi.spyOn(api, "sermons");

const mounted: { unmount: () => void }[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
  sermons.mockReset();
  sermons.mockResolvedValue([]);
});

const mountEditor = async (
  blocks: Block[] = fakeBlocks(),
  options: { props?: object; slots?: Record<string, string> } = {},
) => {
  const made = makeBlocks(blocks);
  await made.service.init();
  const wrapper = mount(BlockEditor, {
    props: { service: made.service, ...options.props },
    slots: options.slots,
    attachTo: document.body,
  });
  mounted.push(wrapper);
  await flushPromises();
  return { wrapper, ...made };
};

const dialog = () =>
  document.body.querySelector<HTMLElement>('[role="dialog"]');

const field = (name: string) => {
  const input = dialog()?.querySelector<HTMLInputElement>(
    `[id$="${name}"]:is(input, textarea)`,
  );
  if (!input) throw new Error(`no field "${name}"`);
  return input;
};

const type = async (name: string, value: string) => {
  const input = field(name);
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
};

const save = async () => {
  dialog()
    ?.querySelector<HTMLFormElement>("form")
    ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await flushPromises();
};

const cardsOf = (wrapper: Awaited<ReturnType<typeof mountEditor>>["wrapper"]) =>
  wrapper.findAll(".f-block-editor-row");

describe("the blocks", () => {
  it("draws a bar over each block, in order, by its adapter's label or its type", async () => {
    const { wrapper } = await mountEditor();
    expect(
      cardsOf(wrapper).map((card) => [
        card.attributes("data-block"),
        card.get(".f-block-editor-label").text(),
      ]),
    ).toEqual([
      ["hero", "welcome"],
      ["body", "article"],
      ["recent", "Sermon cards"],
    ]);
  });

  it("draws each block in its row, under its bar, as being edited", async () => {
    const { wrapper } = await mountEditor();
    expect(wrapper.get(".f-blocks").attributes("data-editing")).toBe("true");
    const rows = wrapper.findAll(".f-blocks-block");
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.classes("f-block-editor-row"))).toBe(true);
    const [bar, block] = rows[0]?.element.children ?? [];
    expect(bar?.className).toContain("f-block-editor-bar");
    expect(bar?.getAttribute("role")).toBe("toolbar");
    expect(bar?.getAttribute("aria-label")).toBe("welcome");
    expect(block?.textContent).toContain("Welcome home");
  });

  it("says so where there is no block", async () => {
    const { wrapper } = await mountEditor([]);
    expect(wrapper.get(".f-block-editor-empty").text()).toBe("No blocks yet.");
  });

  it("removes a block by its bar", async () => {
    const { wrapper, service } = await mountEditor();
    await cardsOf(wrapper)[1]?.get(".f-block-editor-remove").trigger("click");
    expect(service.blocks.map((block) => block.id)).toEqual(["hero", "recent"]);
    expect(cardsOf(wrapper)).toHaveLength(2);
    expect(wrapper.emitted("removed")).toHaveLength(1);
  });

  it("leaves a block with no adapter to be removed, not edited", async () => {
    const stored: Block[] = JSON.parse(
      '[{ "id": "x", "type": "gone", "payload": {} }]',
    );
    const { wrapper } = await mountEditor(stored);
    const [card] = cardsOf(wrapper);
    expect(card?.get(".f-block-editor-label").text()).toBe("gone");
    expect(card?.get(".f-block-editor-edit").attributes("disabled")).toBe("");
    expect(card?.get(".f-block-editor-remove").attributes("disabled")).toBe(
      undefined,
    );
  });
});

describe("reordering", () => {
  it("moves a block dragged by its handle to where it is dropped", async () => {
    const { wrapper, service } = await mountEditor();
    const [first, , third] = cardsOf(wrapper);
    expect(first?.attributes("draggable")).toBe("false");
    await first?.get(".f-block-editor-handle").trigger("mouseenter");
    expect(first?.attributes("draggable")).toBe("true");
    await first?.trigger("dragstart");
    await third?.trigger("dragover");
    expect(third?.classes()).toContain("f-block-editor-drop-after");
    await third?.trigger("drop");
    await first?.trigger("dragend");
    expect(service.blocks.map((block) => block.id)).toEqual([
      "body",
      "recent",
      "hero",
    ]);
    expect(
      cardsOf(wrapper).map((card) => card.attributes("data-block")),
    ).toEqual(["body", "recent", "hero"]);
    expect(wrapper.emitted("moved")).toHaveLength(1);
  });
});

describe("editing a block", () => {
  it("opens the block's form in a dialog, holding what the block stores", async () => {
    const { wrapper } = await mountEditor();
    expect(dialog()).toBeNull();
    await cardsOf(wrapper)[2]?.get(".f-block-editor-edit").trigger("click");
    await flushPromises();
    expect(dialog()?.textContent).toContain("Sermon cards");
    expect(dialog()?.textContent).toContain("The latest sermons, as cards");
    expect(dialog()?.textContent).toContain("Content");
    expect(dialog()?.textContent).toContain("Appearance");
    expect(field("limit").value).toBe("2");
  });

  it("stores nothing until the form is saved, and then fetches the block", async () => {
    const { wrapper, service } = await mountEditor();
    await cardsOf(wrapper)[0]?.get(".f-block-editor-edit").trigger("click");
    await flushPromises();
    await type("tagline", "Come and see");
    expect(service.find("hero")?.payload).toEqual({ tagline: "Welcome home" });
    expect(wrapper.get(".f-blocks").text()).toContain("Welcome home");
    await save();
    expect(service.find("hero")?.payload).toEqual({ tagline: "Come and see" });
    expect(dialog()).toBeNull();
    expect(wrapper.get(".f-blocks").text()).toContain("Come and see");
    expect(wrapper.emitted("updated")).toHaveLength(1);
  });

  it("keeps the dialog open on a payload the schema refuses", async () => {
    const { wrapper, service } = await mountEditor();
    await cardsOf(wrapper)[2]?.get(".f-block-editor-edit").trigger("click");
    await flushPromises();
    await type("limit", "");
    await save();
    expect(dialog()).not.toBeNull();
    expect(service.find("recent")?.payload).toEqual({ limit: 2 });
  });

  it("closes with nothing stored on cancel", async () => {
    const { wrapper, service } = await mountEditor();
    await cardsOf(wrapper)[0]?.get(".f-block-editor-edit").trigger("click");
    await flushPromises();
    await type("tagline", "Changed");
    dialog()?.querySelector<HTMLElement>(".f-block-editor-cancel")?.click();
    await flushPromises();
    expect(dialog()).toBeNull();
    expect(service.find("hero")?.payload).toEqual({ tagline: "Welcome home" });
  });

  it("leaves a group with no field out of the form", async () => {
    const { wrapper } = await mountEditor([
      { id: "w", type: "week", payload: {} },
    ]);
    await cardsOf(wrapper)[0]?.get(".f-block-editor-edit").trigger("click");
    await flushPromises();
    expect(dialog()?.textContent).not.toContain("Content");
    expect(dialog()?.textContent).toContain("Appearance");
  });

  it("says why where no form derives from the adapter's schema", async () => {
    // An adapter whose payload no control is read from.
    const service = new BlocksService(
      "test-blocks",
      {},
      reactive(createBlocksState([])) as State,
      {
        adapters: {
          ...adapters,
          quote: {
            ...adapters.quote,
            schema: z.object({ text: z.record(z.string(), z.string()) }),
          },
        } as unknown as Registry,
      },
    );
    service.load([{ id: "q", type: "quote", payload: { text: "" } }]);
    const wrapper = mount(BlockEditor, {
      props: { service },
      attachTo: document.body,
    });
    mounted.push(wrapper);
    await cardsOf(wrapper)[0]?.get(".f-block-editor-edit").trigger("click");
    await flushPromises();
    expect(dialog()?.querySelector("form")).toBeNull();
    expect(dialog()?.querySelector('[role="alert"]')?.textContent).toContain(
      '"payload.text" is record',
    );
  });
});

describe("adding a block", () => {
  it("lists the adapters on offer in the picker", async () => {
    const { wrapper } = await mountEditor();
    await wrapper.get(".f-block-editor-add").trigger("click");
    await flushPromises();
    const offers = [
      ...document.body.querySelectorAll<HTMLElement>(".f-block-editor-offer"),
    ];
    expect(offers.map((offer) => offer.dataset.type)).toEqual([
      "article",
      "welcome",
      "sermons",
      "week",
      "video",
      "quote",
      "profile",
    ]);
    expect(offers[2]?.textContent).toContain("Sermon cards");
    expect(offers[2]?.textContent).toContain("The latest sermons, as cards");
  });

  it("adds a block of the type picked once its form is saved", async () => {
    const { wrapper, service } = await mountEditor();
    await wrapper.get(".f-block-editor-add").trigger("click");
    await flushPromises();
    document.body
      .querySelector<HTMLElement>('.f-block-editor-offer[data-type="article"]')
      ?.click();
    await flushPromises();
    expect(service.blocks).toHaveLength(3);
    await save();
    expect(service.blocks).toHaveLength(3);
    expect(dialog()).not.toBeNull();
    await type("text", "A new word");
    await save();
    expect(dialog()).toBeNull();
    expect(service.blocks).toHaveLength(4);
    expect(service.blocks.at(-1)).toMatchObject({
      type: "article",
      payload: { text: "A new word" },
    });
    expect(wrapper.get(".f-blocks").text()).toContain("A new word");
    expect(wrapper.emitted("inserted")).toHaveLength(1);
  });

  it("stands an insert button between each block and the next, and none after the last", async () => {
    const { wrapper } = await mountEditor();
    const rows = cardsOf(wrapper);
    expect(
      rows.map((row) => row.find(".f-block-editor-between").exists()),
    ).toEqual([true, true, false]);
    expect(rows[0]?.element.lastElementChild?.className).toContain(
      "f-block-editor-between",
    );
    expect(wrapper.findAll(".f-block-editor-add")).toHaveLength(1);
  });

  it("adds a block where its insert button stands", async () => {
    const { wrapper, service } = await mountEditor();
    await cardsOf(wrapper)[0]?.get(".f-block-editor-insert").trigger("click");
    await flushPromises();
    document.body
      .querySelector<HTMLElement>('.f-block-editor-offer[data-type="article"]')
      ?.click();
    await flushPromises();
    await type("text", "In between");
    await save();
    expect(service.blocks.map((block) => block.type)[1]).toBe("article");
    expect(
      service.blocks
        .map((block) => block.id)
        .filter((id) => id !== service.blocks[1]?.id),
    ).toEqual(["hero", "body", "recent"]);
    expect(wrapper.emitted("inserted")?.[0]?.[0]).toMatchObject({ index: 1 });
  });

  it("adds at the end again once the picker is opened from under the blocks", async () => {
    const { wrapper, service } = await mountEditor();
    await cardsOf(wrapper)[0]?.get(".f-block-editor-insert").trigger("click");
    await flushPromises();
    await wrapper.get(".f-block-editor-add").trigger("click");
    await flushPromises();
    document.body
      .querySelector<HTMLElement>('.f-block-editor-offer[data-type="article"]')
      ?.click();
    await flushPromises();
    await type("text", "At the end");
    await save();
    expect(service.blocks.at(-1)).toMatchObject({ type: "article" });
  });
});

describe("the appearance of a block", () => {
  it("stores a setting the form holds as the block's draw", async () => {
    const { wrapper, service } = await mountEditor([
      { id: "w", type: "week", payload: {} },
    ]);
    await cardsOf(wrapper)[0]?.get(".f-block-editor-edit").trigger("click");
    await flushPromises();
    await type("locale", "en-GB");
    await save();
    expect(service.find("w")).toMatchObject({
      payload: {},
      draw: { time: { locale: "en-GB" } },
    });
  });

  it("clears a draw whose settings were all emptied", async () => {
    const { wrapper, service } = await mountEditor([
      {
        id: "w",
        type: "week",
        payload: {},
        draw: { time: { locale: "en-GB" } },
      },
    ]);
    await cardsOf(wrapper)[0]?.get(".f-block-editor-edit").trigger("click");
    await flushPromises();
    expect(field("locale").value).toBe("en-GB");
    await type("locale", "");
    await save();
    expect(service.find("w")?.draw).toEqual({});
  });
});

describe("a block over a dataset", () => {
  // Each renderer that draws a dataset, with a setting of its own.
  const cases = [
    ["calendar", "search"],
    ["timeline", "search"],
    ["table", "pageSize"],
    ["explorer", "search"],
    ["browser", "search"],
  ] as const;

  it.each(cases)(
    "offers the settings of the %s renderer",
    async (renderer, setting) => {
      const service = new BlocksService(
        "datasets",
        {},
        reactive(createBlocksState([])) as State,
        {
          adapters: {
            data: {
              renderer,
              schema: z.object({ heading: z.string().optional() }),
              fetch: () => ({ dataset: "none" }),
            },
          } as unknown as Registry,
        },
      );
      service.load([
        { id: "d", type: "data", payload: {} },
      ] as unknown as Block[]);
      const wrapper = mount(BlockEditor, {
        props: { service },
        attachTo: document.body,
      });
      mounted.push(wrapper);
      await flushPromises();
      await cardsOf(wrapper)[0]?.get(".f-block-editor-edit").trigger("click");
      await flushPromises();
      expect(dialog()?.textContent).toContain("Appearance");
      expect(dialog()?.querySelector(`[id$="${setting}"]`)).not.toBeNull();
    },
  );

  it("keeps a table block's draw through an edit", async () => {
    const service = new BlocksService(
      "datasets",
      {},
      reactive(createBlocksState([])) as State,
      {
        adapters: {
          data: {
            renderer: "table",
            schema: z.object({ heading: z.string().optional() }),
            fetch: () => ({ dataset: "none" }),
          },
        } as unknown as Registry,
      },
    );
    service.load([
      { id: "d", type: "data", payload: {}, draw: { pageSize: 5 } },
    ] as unknown as Block[]);
    const wrapper = mount(BlockEditor, {
      props: { service },
      attachTo: document.body,
    });
    mounted.push(wrapper);
    await flushPromises();
    await cardsOf(wrapper)[0]?.get(".f-block-editor-edit").trigger("click");
    await flushPromises();
    await type("heading", "Orders");
    await save();
    expect(service.find("d")).toMatchObject({
      payload: { heading: "Orders" },
      draw: { pageSize: 5 },
    });
  });
});

describe("the slots and the parts", () => {
  it("replaces the text of the buttons", async () => {
    const { wrapper } = await mountEditor(fakeBlocks(), {
      slots: {
        addLabel: "New",
        insertLabel: "Here",
        editLabel: "Change",
        removeLabel: "Drop",
      },
    });
    expect(wrapper.get(".f-block-editor-add").text()).toBe("New");
    expect(wrapper.get(".f-block-editor-insert").text()).toBe("Here");
    expect(wrapper.get(".f-block-editor-edit").text()).toBe("Change");
    expect(wrapper.get(".f-block-editor-remove").text()).toBe("Drop");
  });

  it("hands each part its passthrough", async () => {
    const { wrapper } = await mountEditor(fakeBlocks(), {
      props: {
        pt: {
          root: { id: "editor" },
          row: (card: { id: string }) => ({ title: card.id, class: "mine" }),
          bar: (card: { label: string }) => ({ "data-label": card.label }),
          blocks: {
            pt: { block: (block: { id: string }) => ({ lang: block.id }) },
          },
        },
      },
    });
    expect(wrapper.attributes("id")).toBe("editor");
    const [row] = cardsOf(wrapper);
    expect(row?.attributes("title")).toBe("hero");
    expect(row?.attributes("lang")).toBe("hero");
    expect(row?.classes()).toEqual(
      expect.arrayContaining(["f-blocks-block", "f-block-editor-row", "mine"]),
    );
    expect(row?.get(".f-block-editor-bar").attributes("data-label")).toBe(
      "welcome",
    );
  });

  it("replaces what a bar holds, and what stands under the blocks", async () => {
    const { wrapper } = await mountEditor(fakeBlocks(), {
      slots: {
        bar: '<template #bar="{ card }"><i class="own">{{ card.id }}</i></template>',
        footer: '<b class="foot">Add here</b>',
        between:
          '<template #between="{ index }"><b class="gap">{{ index }}</b></template>',
      },
    });
    expect(
      wrapper.findAll(".f-block-editor-bar .own").map((own) => own.text()),
    ).toEqual(["hero", "body", "recent"]);
    expect(wrapper.find(".f-block-editor-edit").exists()).toBe(false);
    expect(wrapper.find(".f-block-editor-add").exists()).toBe(false);
    expect(wrapper.get(".foot").text()).toBe("Add here");
    expect(wrapper.find(".f-block-editor-insert").exists()).toBe(false);
    expect(wrapper.findAll(".gap").map((gap) => gap.text())).toEqual([
      "1",
      "2",
    ]);
  });
});
