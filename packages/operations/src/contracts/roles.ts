import type { RolesProvider } from "../types/roles";

import { apiary } from "open-apiary";

/**
 * The contract of the roles of a site. The preset fills it with a class
 * over the database, and an API that takes the preset puts one of its own
 * under `providers/` to replace it.
 */
export const RolesContract = apiary.contract<RolesProvider>("zoobzio.roles");
