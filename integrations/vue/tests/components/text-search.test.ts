// The text search over a real query: what is typed is committed as the
// query's text literal once the typing rests, and nothing else is touched.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick, reactive } from "vue";
import { QueryService, createQueryState } from "@zoobzio/query";
import type { Config } from "@zoobzio/query";
import TextSearch from "../../src/components/text-search.vue";
import { isSearchShown, takesText } from "../../src/utils/text-search";

const fields = { status: { label: "Status", values: ["Active", "Inactive"] } };

const make = (config: Config = { fields }, props = {}) => {
  const service = new QueryService(
    "users",
    config,
    reactive(createQueryState()),
  );
  const changed = vi.fn();
  service.on("changed", changed);
  const wrapper = mount(TextSearch, {
    props: { service, placeholder: "Search...", ...props },
  });
  return { service, changed, wrapper, input: wrapper.get("input") };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("text search", () => {
  it("draws a search input under its placeholder", () => {
    const { wrapper, input } = make();
    expect(wrapper.classes()).toContain("f-text-search");
    expect(input.attributes("type")).toBe("search");
    expect(input.attributes("placeholder")).toBe("Search...");
    expect(input.attributes("aria-label")).toBe("Search...");
  });

  it("commits what is typed once the typing rests, and once", async () => {
    const { service, changed, input } = make();
    await input.setValue("al");
    await input.setValue("alice ");
    vi.advanceTimersByTime(249);
    expect(service.text).toBe("");
    vi.advanceTimersByTime(1);
    expect(service.text).toBe("alice");
    expect(changed).toHaveBeenCalledOnce();
    expect(input.element.value).toBe("alice ");
  });

  it("waits as long as it is told to", async () => {
    const { service, input } = make({ fields }, { delay: 1000 });
    await input.setValue("alice");
    vi.advanceTimersByTime(999);
    expect(service.text).toBe("");
    vi.advanceTimersByTime(1);
    expect(service.text).toBe("alice");
  });

  it("commits at once on Enter", async () => {
    const { service, changed, input } = make();
    await input.setValue("alice");
    await input.trigger("keydown", { key: "Enter" });
    expect(service.text).toBe("alice");
    vi.runAllTimers();
    expect(changed).toHaveBeenCalledOnce();
  });

  it("takes the text out where the input is emptied, and leaves the filters", async () => {
    const { service, input } = make();
    service.add({ kind: "filter", key: "status", value: "Active" });
    await input.setValue("alice");
    vi.runAllTimers();
    expect(service.clauses).toHaveLength(2);
    await input.setValue("");
    vi.runAllTimers();
    expect(service.text).toBe("");
    expect(service.filters).toEqual([{ key: "status", value: "Active" }]);
  });

  it("starts from the query's text, and follows it as it changes", async () => {
    const { service, wrapper, input } = make();
    service.add({ kind: "literal", key: "text", value: "grace" });
    await nextTick();
    expect(input.element.value).toBe("grace");
    expect(wrapper.vm.ctx.text).toBe("grace");
    service.clear();
    await nextTick();
    expect(input.element.value).toBe("");
  });

  it("commits nothing once it is taken down", async () => {
    const { service, wrapper, input } = make();
    await input.setValue("alice");
    wrapper.unmount();
    vi.runAllTimers();
    expect(service.text).toBe("");
  });

  it("is drawn in a mode only where the query takes what it writes", () => {
    const free = make().service;
    const none = make({ fields, literals: {} }).service;
    expect(takesText(free)).toBe(true);
    expect(takesText(none)).toBe(false);
    expect(isSearchShown(free, true, "text")).toBe(true);
    expect(isSearchShown(none, true, "text")).toBe(false);
    expect(isSearchShown(none, true, "query")).toBe(true);
    expect(isSearchShown(free, false, "text")).toBe(false);
  });
});
