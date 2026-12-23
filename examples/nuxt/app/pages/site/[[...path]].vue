<script setup lang="ts">
import type { PageLayouts } from "#imports";

import { NuxtLink, Page, PageSplit, PageStack } from "#components";
import { useAsyncData, useRoute } from "#imports";
import { computed, ref } from "vue";
import { adapters } from "~/composables/home";
import { useSite } from "~/composables/site";
import { paramsOf } from "@zoobzio/pages";

const route = useRoute();
const site = useSite();

// The component that draws each kind, by the kind's key: the layouts the
// layer ships for the kinds the pages do.
const layouts: PageLayouts = { stack: PageStack, split: PageSplit };

/** The address of the page within the site: what follows `/site`. */
const path = `/${[route.params.path ?? []].flat().join("/")}`;

// The tree is read once, and the page the address answers to opened, as
// the page is built: both come to the visitor with it, and its blocks
// with them. What is kept is the parameters read off the address, none
// for most pages: the page hands them to its blocks as their context.
const { data: params } = await useAsyncData(`site-${path}`, async () => {
  await site.init();
  const found = site.match(path);
  if (!found) return null;
  // The edits of a page the visitor left are dropped.
  await site.open(found.node.id, { force: true });
  return found.params;
});

/** The pages a menu lists, each with how deep it stands. */
const menu = computed(() =>
  site.nodes
    // A page with a parameter in its path stands at no one address.
    .filter((node) => node.nav && paramsOf(node.path).length === 0)
    .map((node) => ({
      ...node,
      to: `/site${node.path === "/" ? "" : node.path}`,
      depth: site.trail(node.id).length - 1,
    })),
);

const live = computed(() => (site.page ? site.live(site.page.id) : false));

/**
 * Whether the page is edited where it is drawn. A block that can be is
 * handed so by its region's blocks, and what it changes is written to
 * the region's list, and so to the draft: the page drifts, and a save
 * stores it.
 */
const editing = ref(false);

const toggle = async () => {
  const page = site.page;
  if (!page) return;
  await (page.status === "published"
    ? site.unpublish(page.id)
    : site.publish(page.id));
};
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">Pages</h1>
        <p class="page-lead">
          A site of the foundation layer drawn from stored data: a tree of
          pages, each made as a kind, whose layout places the regions the kind
          names, each a list of blocks. Every kind here is framed: a header
          region and a footer region, the width of the page, around the kind's
          own. The page below is the draft of the one that is open: make it
          another kind, and its regions are kept, its header with them. Turn on
          Edit, and the hero is edited where it is drawn: press its words to
          write them, or its picture to name another.
        </p>
      </div>
    </header>

    <nav class="pages-menu" aria-label="Pages">
      <NuxtLink
        v-for="node in menu"
        :key="node.id"
        :to="node.to"
        class="pages-menu-link"
        :data-status="node.status"
        :data-nested="node.depth > 1 || undefined"
      >
        {{ node.title }}
        <span v-if="node.status === 'draft'" class="pages-badge">Draft</span>
      </NuxtLink>
    </nav>

    <p v-if="!params" class="page-lead">No page at {{ path }}.</p>

    <template v-else-if="site.page && site.draft">
      <div class="pages-bar">
        <span class="pages-trail">
          {{ site.page.path }} · revision {{ site.page.revision }} ·
          {{ live ? "on the site" : "not on the site" }}
        </span>
        <span class="pages-kinds" role="group" aria-label="Kind">
          <button
            v-for="offer in site.roster"
            :key="offer.key"
            type="button"
            class="pages-button"
            :title="
              typeof offer.description === 'string'
                ? offer.description
                : undefined
            "
            :aria-pressed="site.draft.kind === offer.key"
            @click="site.recast(offer.key)"
          >
            {{ typeof offer.label === "string" ? offer.label : offer.key }}
          </button>
        </span>
        <button
          type="button"
          class="pages-button"
          :aria-pressed="editing"
          @click="editing = !editing"
        >
          Edit
        </button>
        <button
          type="button"
          class="pages-button"
          :disabled="site.saving"
          @click="toggle()"
        >
          {{ site.page.status === "published" ? "Unpublish" : "Publish" }}
        </button>
        <button
          type="button"
          class="pages-button"
          :disabled="!site.drifted"
          @click="site.revert()"
        >
          Revert
        </button>
        <button
          type="button"
          class="pages-button pages-button-primary"
          :disabled="!site.drifted || site.saving"
          @click="site.save()"
        >
          {{ site.saving ? "Saving…" : "Save" }}
        </button>
      </div>

      <section class="demo">
        <Page
          :service="site"
          :layouts="layouts"
          :adapters="adapters"
          :context="{ params }"
          :pt="{ blocks: () => ({ editing }) }"
        >
          <template #pending>
            <p class="page-lead">Loading…</p>
          </template>
          <template #failed="{ block }">
            <p class="page-lead">{{ block.error }}</p>
          </template>
          <template #unread="{ unread }">
            <p class="page-lead">{{ unread?.error }}</p>
          </template>
        </Page>
      </section>

      <section class="output">
        <h2 class="output-title">Stored</h2>
        <pre class="output-code"><code>{{ site.draft }}</code></pre>
      </section>
    </template>
  </div>
</template>
