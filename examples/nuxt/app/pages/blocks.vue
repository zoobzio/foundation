<script setup lang="ts">
import { Blocks } from "#components";
import { useAsyncData } from "#imports";
import { computed } from "vue";
import { useHome } from "~/composables/home";

const home = useHome();

// Every block is fetched as the page is built, and what was fetched comes
// to the visitor with the page: nothing is fetched again.
await useAsyncData("home-blocks", () => home.init());

const recent = computed(() => home.find("recent"));

const limit = computed(() =>
  recent.value?.type === "sermons" ? recent.value.payload.limit : 0,
);

/** Changes the query of the sermons block, which is watched. */
const show = (count: number) => {
  home.update("recent", { payload: { limit: count } });
};

/** Changes how the sermons block is drawn: nothing is fetched. */
const columns = (count: "2" | "3") => {
  home.update("recent", { draw: { columns: count } });
};

const raise = (id: string) => {
  const index = home.blocks.findIndex((block) => block.id === id);
  home.move(id, index - 1);
};
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">Blocks</h1>
        <p class="page-lead">
          A page of the foundation layer drawn from stored data: a list of block
          configs, each answered by its adapter and drawn by the renderer the
          adapter is tied to.
        </p>
      </div>
    </header>

    <section class="blocks-controls" aria-label="The sermons block">
      <span>Sermons shown</span>
      <button
        v-for="count in [2, 3, 6]"
        :key="count"
        type="button"
        class="blocks-control"
        :aria-pressed="limit === count"
        @click="show(count)"
      >
        {{ count }}
      </button>
      <span>Columns</span>
      <button type="button" class="blocks-control" @click="columns('2')">
        2
      </button>
      <button type="button" class="blocks-control" @click="columns('3')">
        3
      </button>
    </section>

    <section class="demo">
      <Blocks :service="home">
        <template #blockPrepend="{ block }">
          <div class="blocks-chrome">
            <code>{{ block.type }} → {{ block.renderer }}</code>
            <span>{{ block.status }}</span>
            <button
              type="button"
              class="blocks-control"
              @click="raise(block.id)"
            >
              Move up
            </button>
            <button
              type="button"
              class="blocks-control"
              @click="home.remove(block.id)"
            >
              Remove
            </button>
          </div>
        </template>
        <template #pending>
          <p class="page-lead">Loading…</p>
        </template>
        <template #failed="{ block }">
          <p class="page-lead">{{ block.error }}</p>
        </template>
      </Blocks>
    </section>

    <section class="output">
      <h2 class="output-title">Stored</h2>
      <pre class="output-code"><code>{{ home.blocks }}</code></pre>
    </section>
  </div>
</template>
