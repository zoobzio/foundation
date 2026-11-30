import type { ViewSurfaces } from "../types/surfaces";

import { apiary } from "open-apiary";

/**
 * The contract of the surfaces of a site. The preset fills it with a class
 * that takes every surface and any payload, and an API that takes the
 * preset puts one of its own under `services/` to name its lists:
 *
 * ```ts
 * // src/services/surfaces.ts of the API
 * export default class Surfaces implements ViewSurfaces {
 *   static readonly contract = ViewSurfacesContract;
 *
 *   schema = (surface: string) => SCHEMAS[surface];
 * }
 * ```
 */
export const ViewSurfacesContract = apiary.contract<ViewSurfaces>(
  "zoobzio.views.surfaces",
);
