import type { BlocksHooks } from "./types/blocks";
import type { BrowserHooks } from "./types/browser";
import type { CalendarHooks } from "./types/calendar";
import type { CodeHooks } from "./types/code";
import type { EditorHooks } from "./types/editor";
import type { ExplorerHooks } from "./types/explorer";
import type { FormHooks } from "./types/form";
import type { Logger } from "./types/log";
import type { IconAlias } from "./types/icon";
import type { GalleryHooks } from "./types/gallery";
import type { PagesHooks } from "./types/pages";
import type { PdfHooks } from "./types/pdf";
import type { TableHooks } from "./types/table";
import type { TimelineHooks } from "./types/timeline";
import type { ViewsHooks } from "./types/views";
import type { AppMessage } from "./types/text";
import type { CellData, RowData, TableFeatures } from "@tanstack/table-core";

// The text the packages carry admits the app's messages: a `label`,
// `placeholder` or `hint` of any service or component takes a key of the
// app's contract, or a key with its values, in place of a string. The
// contract extends @zoobzio/prose, so the components' own keys are among
// them. The layer resolves every message at its boundary — a wrapper's
// slot defaults and props map, a factory — so the components and the
// services, which know only strings, never see one.
declare module "@zoobzio/kit" {
  interface TextMap {
    app: AppMessage;
  }
}

// The item types of @zoobzio/vue and the action descriptors of the headless
// packages are interfaces, so the layer widens the ones its wrappers draw
// icons for by declaration merging: the field joins the one type the
// package, the layer, and the app all share, and the wrapper's slot default
// reads it with the scope the component passes. A row, file, folder, or
// bulk action extends its descriptor, so an `icon` set in `createTable` or
// `createBrowser` or `createExplorer` reaches the service's live action and the menu item
// built from it.
declare module "@zoobzio/vue/types/common" {
  interface Option {
    icon?: IconAlias;
  }
}

declare module "@zoobzio/vue/types/components/menu" {
  interface MenuItem {
    icon?: IconAlias;
  }
}

declare module "@zoobzio/vue/types/components/breadcrumb" {
  interface BreadcrumbItem {
    icon?: IconAlias;
  }
}

declare module "@zoobzio/vue/types/components/directory" {
  interface DirectoryItem {
    icon?: IconAlias;
  }
}

declare module "@zoobzio/vue/types/components/facets" {
  interface FacetItem {
    icon?: IconAlias;
  }
}

// An adapter's `icon` is drawn beside its label where a builder lists the
// blocks on offer. The context the layer's blocks are fetched in is what
// it captures of where they are drawn: the path of the address, the
// parameters read off it, and its query, each as the router holds it, the
// origin and the host the app is asked at, and the visitor's locale. An
// adapter names what it reads of them in its `context` schema, and an app
// adds members of its own here, written by a listener of `blocks:context`.
declare module "@zoobzio/blocks" {
  interface AdapterMeta {
    icon?: IconAlias;
  }

  interface Context {
    path: string;
    params: Record<string, string | string[]>;
    query: Record<string, string | null | (string | null)[]>;
    /** The scheme and the host: `https://example.com`. */
    origin: string;
    /** The host, with its port where it names one. */
    host: string;
    /** The locale the visitor reads the app in. */
    locale: string;
  }
}

declare module "@zoobzio/table" {
  interface ActionDescriptor {
    icon?: IconAlias;
  }
}

// A table column's `icon`, on its `meta`, is drawn before its header, and
// carried onto its query field by the table and onto its column-manager
// option by the vue table, so the search and the manager draw it beside
// the column's label.
declare module "@tanstack/table-core" {
  interface ColumnMeta<
    in out TFeatures extends TableFeatures,
    in out TData extends RowData,
    TValue extends CellData = CellData,
  > {
    icon?: IconAlias;
  }
}

// A query field's or literal's `icon` is carried onto its option by the
// service, so the autocomplete draws it before the label in the panel, and
// a field's in the trail. A literal that names none draws `search`.
declare module "@zoobzio/query" {
  interface Field {
    icon?: IconAlias;
  }
  interface Literal {
    icon?: IconAlias;
  }
  interface Option {
    icon?: IconAlias;
  }
}

// A browser column's `icon` is carried onto its query field by the browser
// and onto its sort item by the vue browser, so the search and the sort
// menu draw it beside the column's label.
declare module "@zoobzio/browser" {
  interface ActionDescriptor {
    icon?: IconAlias;
  }
  interface BrowserColumn<T> {
    icon?: IconAlias;
  }
}

// An explorer column's `icon` is carried as a browser column's is: onto
// its query field by the explorer and onto its sort item by the vue
// explorer.
declare module "@zoobzio/explorer" {
  interface ActionDescriptor {
    icon?: IconAlias;
  }
  interface ExplorerColumn<T> {
    icon?: IconAlias;
  }
}

declare module "#app" {
  interface NuxtApp {
    $log: Logger;
    $logger: (name?: string) => Logger;
  }
  interface RuntimeNuxtHooks
    extends
      BlocksHooks,
      BrowserHooks,
      CalendarHooks,
      CodeHooks,
      EditorHooks,
      ExplorerHooks,
      FormHooks,
      GalleryHooks,
      PagesHooks,
      PdfHooks,
      TableHooks,
      TimelineHooks,
      ViewsHooks {}
}

export {};
