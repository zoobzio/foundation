import { defineNuxtConfig } from "nuxt/config";

export default defineNuxtConfig({
  compatibilityDate: "2025-11-06",

  extends: ["@zoobzio/nuxt"],

  css: [
    "~/assets/css/app.css",
    "~/assets/css/editor.css",
    "~/assets/css/calendar.css",
    "~/assets/css/timeline.css",
    "~/assets/css/gallery.css",
    "~/assets/css/blocks.css",
    "~/assets/css/pages.css",
    "~/assets/css/browser.css",
    "~/assets/css/explorer.css",
    "~/assets/css/table.css",
    "~/assets/css/views.css",
    "~/assets/css/pdf.css",
  ],
});
