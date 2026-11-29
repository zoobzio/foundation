<script setup lang="ts">
import type { Asset } from "~/composables/assets";
import type { ExplorerNode } from "@zoobzio/explorer";

import { Explorer } from "#components";
import { computed, ref } from "vue";
import { useAssetTree } from "~/composables/assets";

const tree = useAssetTree();
await tree.init();

// The node a visitor last activated: where an app would open a file.
const active = ref<ExplorerNode<Asset>>();

// Where a node stands: a folder's path is its own, a file's its folder's.
const trail = (node: ExplorerNode<Asset>): string =>
  (node.kind === "file" ? [...node.path, node.label] : node.path).join("/");

// What the explorer holds: the folders that stand open, the branches a
// fetch is out for, and what every branch in view is asked with.
const held = computed(() => ({
  expanded: tree.expanded,
  pending: tree.pending,
  branches: Object.keys(tree.branches),
  sortField: tree.sortField,
  sortDirection: tree.sortDirection,
  query: tree.query.text,
  filters: tree.query.filters,
  active: active.value && trail(active.value),
}));
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">Explorer</h1>
        <p class="page-lead">
          The browser's assets as one tree, over the same fake backend. A folder
          opens in place and fetches its own branch. The search holds across the
          tree: try <code>"logo"</code>, <code>Kind: Video</code>, or
          <code>Size: over 10</code> (megabytes), and open the folders that are
          left to reach the matches.
        </p>
      </div>
    </header>

    <section class="demo">
      <Explorer :service="tree" @select="active = $event" />
    </section>

    <section class="output">
      <h2 class="output-title">State</h2>
      <pre class="output-code"><code>{{ held }}</code></pre>
    </section>
  </div>
</template>
