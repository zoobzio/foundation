import type { ViewSurfaces } from "../types/surfaces";

import { z } from "zod";

import { ViewSurfacesContract } from "../contracts/surfaces";

/**
 * The surfaces of a site that names none: every surface is one, and its
 * views take any payload. An API that takes the preset puts a class of its
 * own under the contract to say which lists there are and what a view of
 * each holds.
 */
export default class AnyViewSurfaces implements ViewSurfaces {
  static readonly contract = ViewSurfacesContract;

  schema(): z.ZodType {
    return z.unknown();
  }
}
