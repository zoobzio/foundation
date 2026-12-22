<script setup lang="ts">
import { BlockEditor, NuxtLink } from "#components";
import { useAsyncData } from "#imports";
import { useHome } from "~/composables/home";

const home = useHome();

// The same list `/blocks` draws, under the same id: what is edited here
// is what that page draws. Fetched once, wherever the visitor lands.
await useAsyncData("home-blocks", () => home.init());
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">Edit blocks</h1>
        <p class="page-lead">
          The editor of the page at <code>/blocks</code>, over the same list:
          the page as it is drawn, with a bar over each block. Edit a block
          through the form its adapter's schema derives, remove it, or drag it
          by its grip to move it, and add one from the adapters on offer,
          between two blocks or under the page.
        </p>
      </div>
      <NuxtLink to="/blocks" class="blocks-link">View the page</NuxtLink>
    </header>

    <section class="demo">
      <BlockEditor :service="home">
        <template #pending>
          <p class="page-lead">Loading…</p>
        </template>
        <template #failed="{ block }">
          <p class="page-lead">{{ block.error }}</p>
        </template>
      </BlockEditor>
    </section>

    <section class="output">
      <h2 class="output-title">Stored</h2>
      <pre class="output-code"><code>{{ home.blocks }}</code></pre>
    </section>
  </div>
</template>
