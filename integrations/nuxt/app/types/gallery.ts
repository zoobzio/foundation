import type { Hooks } from "./hooks";
import type {
  Actions,
  Config,
  Events,
  RecordData,
  Service,
} from "@zoobzio/gallery";

/**
 * What `createGallery` takes: the headless config and the actions (the
 * fetch and the refresh). Config and actions share no key, so they sit
 * side by side. The config's `sort` and `initialClauses` are what the
 * gallery starts from: they seed the `useState` record, so they must
 * survive Nuxt's payload.
 */
export type GalleryOptions<T extends RecordData> = Config<T> & Actions<T>;

/**
 * The Nuxt hooks a gallery relays: `gallery:loaded`, `gallery:appended`,
 * `gallery:sorted`, `gallery:filtered`, and `gallery:restored`, each
 * carrying the service's payload with its scoping `id`.
 */
export type GalleryHooks = Hooks<"gallery", Events<RecordData>>;

/**
 * The id-scoped composable `createGallery` returns. Call it in setup;
 * every call yields a service over the same shared container.
 */
export type UseGallery<T extends RecordData> = () => Service<T>;
