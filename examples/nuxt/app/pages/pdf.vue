<script setup lang="ts">
import { Pdf } from "#components";
import { computed, onMounted, ref } from "vue";
import { manual, useManual } from "~/composables/manual";

const viewer = useManual();

/** The name the open file downloads under. */
const name = ref("manual.pdf");

// The engine runs in the browser, so the document opens once the page is
// there: the server renders the viewer idle.
onMounted(() => {
  void viewer.load(manual());
});

/** Opens a file of the visitor's own in place of the manual. */
const open = async (event: Event) => {
  if (!(event.target instanceof HTMLInputElement)) return;
  const file = event.target.files?.[0];
  if (!file) return;
  name.value = file.name;
  await viewer.load(await file.arrayBuffer());
};

const held = computed(() => ({
  status: viewer.status,
  error: viewer.error,
  revision: viewer.revision,
  page: viewer.page,
  pages: viewer.pages,
  zoom: viewer.zoom,
  mode: viewer.mode,
  rotation: viewer.rotation,
  tool: viewer.tool,
  selected: viewer.selected,
  search: viewer.search,
  annotations: viewer.annotations,
}));
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">PDF</h1>
        <p class="page-lead">
          The PDF viewer of the foundation layer over a manual the demo writes
          itself: turn its pages, zoom and rotate, select its text, search it
          (try "viewer"), follow its outline, annotate it from the panel that
          slides out on the right, and download or print it.
        </p>
      </div>
      <label class="detail-add pdf-open">
        Open a file
        <input type="file" accept="application/pdf" hidden @change="open" />
      </label>
    </header>

    <section class="demo">
      <Pdf :service="viewer" :name="name" />
    </section>

    <section class="output">
      <h2 class="output-title">State</h2>
      <pre class="output-code"><code>{{ held }}</code></pre>
    </section>
  </div>
</template>
