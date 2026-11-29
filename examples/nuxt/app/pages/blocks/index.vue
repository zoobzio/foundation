<script setup lang="ts">
import { Blocks, NuxtLink } from "#components";
import { useAsyncData } from "#imports";
import { useHome } from "~/composables/home";

const home = useHome();

// Every block is fetched as the page is built, and what was fetched comes
// to the visitor with the page: nothing is fetched again.
await useAsyncData("home-blocks", () => home.init());
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">Blocks</h1>
        <p class="page-lead">
          A page of the foundation layer drawn from stored data: a list of block
          configs, each answered by its adapter and drawn by the renderer the
          adapter is tied to. This is the page as a visitor reads it; the editor
          changes the list it is drawn from.
        </p>
      </div>
      <NuxtLink to="/blocks/edit" class="blocks-link">Edit the page</NuxtLink>
    </header>

    <section class="demo">
      <Blocks :service="home">
        <template #pending>
          <p class="page-lead">Loading…</p>
        </template>
        <template #failed="{ block }">
          <p class="page-lead">{{ block.error }}</p>
        </template>
      </Blocks>
    </section>
  </div>
</template>
