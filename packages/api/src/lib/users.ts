import type { User } from "@zoobzio/schema/types";
import type { UsersDatabase } from "../users/types/database";

import { toUser } from "@zoobzio/utils/dto";

import { missing } from "./problem";

/** Makes the error of a user that is not there. */
export const noUser = (id: string) => missing(`no user with id ${id}`);

/** Makes the error of a role that is not there. */
export const noRole = (name: string) => missing(`no role named ${name}`);

/**
 * Reads one user, as a response has them.
 *
 * @throws ApiaryError 404 when no user has the id.
 */
export const fetchUser = async (
  db: UsersDatabase,
  id: string,
): Promise<User> => {
  const row = await db.users.fetch.first({ id });
  if (row === null) {
    throw noUser(id);
  }
  return toUser(row);
};
