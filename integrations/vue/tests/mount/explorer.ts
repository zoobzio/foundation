import type {
  Actions,
  Config,
  ExplorerFetchParams,
  ExplorerFetchResult,
  State,
} from "@zoobzio/explorer";
import type { FakeEntry } from "#test/data/explorer";

import { reactive } from "vue";
import { vi } from "vitest";
import {
  ExplorerService,
  createExplorerState,
  explorerId,
} from "@zoobzio/explorer";
import { fakeEntryColumns, fakeTree } from "#test/data/explorer";

/**
 * A real explorer service over a reactive container, with a `vi.fn()`
 * fetch that answers each branch of the fake tree. The shape every
 * consumer builds.
 */
export const makeExplorer = (
  config: Partial<Config<FakeEntry>> = {},
  wiring: Partial<Actions<FakeEntry>> = {},
  tree: Record<string, ExplorerFetchResult<FakeEntry>> = fakeTree,
) => {
  const full: Config<FakeEntry> = {
    columns: fakeEntryColumns,
    fileKey: "id",
    ...config,
  };
  const state: State<FakeEntry> = reactive(createExplorerState<FakeEntry>());
  const fetch =
    wiring.fetch ??
    vi.fn(async ({ path }: ExplorerFetchParams) => {
      const branch = tree[explorerId(path)];
      if (!branch) throw new Error(`no branch at ${path.join("/")}`);
      return branch;
    });
  const service = new ExplorerService<FakeEntry>("test-explorer", full, state, {
    ...wiring,
    fetch,
  });
  return { service, state, fetch };
};
