import type { PageEmits } from "../types/components/page";

/** The service events the page relays as emits. Each is a declared emit. */
export const PAGE_EVENTS = [
  "initialized",
  "loaded",
  "opened",
  "closed",
  "edited",
  "reverted",
  "saved",
  "stale",
  "created",
  "updated",
  "moved",
  "removed",
  "published",
  "unpublished",
  "failed",
] as const satisfies readonly (keyof PageEmits)[];
