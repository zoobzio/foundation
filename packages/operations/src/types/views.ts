import type { View, ViewBody, ViewPath } from "@zoobzio/schema/types";

/**
 * The saved views of the caller: every method reaches the views of the
 * user who calls, and no one else's. A list is whatever name it is given,
 * and a payload is stored as given: an API that holds either to more does
 * so in an endpoint of its own, before it saves.
 */
export interface ViewsProvider {
  /** The caller's views of one list, in the order they were saved. */
  list(surface: string): Promise<View[]>;

  /**
   * Saves a view of the caller's under its id: a new one, or one of theirs
   * given a new name and payload.
   */
  save(path: ViewPath, body: ViewBody): Promise<View>;

  /** @throws NotFoundException when the caller has no such view. */
  remove(path: ViewPath): Promise<void>;
}
