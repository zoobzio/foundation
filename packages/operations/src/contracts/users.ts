import type { UsersProvider } from "../types/users";

import { apiary } from "open-apiary";

/**
 * The contract of the users of a site. The preset fills it with a class
 * over the database, and an API that takes the preset puts one of its own
 * under `providers/` to replace it.
 */
export const UsersContract = apiary.contract<UsersProvider>("zoobzio.users");
