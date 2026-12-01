// The endpoints over the users of a site: who they are, how each signs in,
// and the roles and scopes each holds.
import {
  identities,
  identityKey,
  user,
  userBody,
  userDraft,
  userMeta,
  userPath,
  userRolePath,
  userScopePath,
  users,
} from "@zoobzio/schema/wire";
import { NotFoundException, apiary } from "open-apiary";
import { z } from "zod";

import { UsersContract } from "../contracts/users";
import { RoleNotFound } from "../exceptions/roles";
import { EmailTaken, UserNotFound } from "../exceptions/users";

/** Lists every user, in the order they were made. */
export const getUsers = apiary
  .GET("/users", {}, users)
  .handle((ctx) => ctx.resolve(UsersContract).list())
  .withScopes("users:read")
  .withTags("users")
  .withSpec({ summary: "List users" });

/**
 * Makes a user: one invited by their email, before they have signed in.
 * They hold no role and no scope yet. An email that a user has already, in
 * any case of its letters, is a 409.
 */
export const postUsers = apiary
  .POST("/users", { body: userDraft }, user)
  .handle((ctx, input) => ctx.resolve(UsersContract).create(input.body))
  .withExceptions(EmailTaken)
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Create a user" });

/** Returns one user. A missing user is a 404. */
export const getUsersById = apiary
  .GET("/users/{id}", { path: userPath }, user)
  .handle((ctx, input) => ctx.resolve(UsersContract).fetch(input.path.id))
  .withExceptions(UserNotFound)
  .withScopes("users:read")
  .withTags("users")
  .withSpec({ summary: "Get a user" });

/**
 * Writes what a user is known by: the email, the name, and the picture,
 * each as given, null to clear it. An email that another user has is a 409.
 */
export const putUsersById = apiary
  .PUT("/users/{id}", { path: userPath, body: userBody }, user)
  .handle((ctx, input) =>
    ctx.resolve(UsersContract).update(input.path.id, input.body),
  )
  .withExceptions(UserNotFound, EmailTaken)
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Update a user" });

/**
 * Removes a user, and with them their identities, their roles, their
 * grants, and whatever else of the site goes when they do. The status is
 * 204, with no body.
 */
export const deleteUsersById = apiary
  .DELETE("/users/{id}", { path: userPath }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(UsersContract).remove(input.path.id);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(UserNotFound)
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Delete a user" });

/**
 * Replaces what the site keeps with a user, whole. The preset holds it to
 * a JSON object and no further: an API that has a schema for it replaces
 * this endpoint with one of its own that checks the body first.
 */
export const putUsersByIdMeta = apiary
  .PUT("/users/{id}/meta", { path: userPath, body: userMeta }, user)
  .handle((ctx, input) =>
    ctx.resolve(UsersContract).meta(input.path.id, input.body),
  )
  .withExceptions(UserNotFound)
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Replace the meta of a user" });

/**
 * Shuts a user out, and keeps them and what is theirs. One shut out
 * already is left as they were, and returned.
 */
export const putUsersByIdDisabled = apiary
  .PUT("/users/{id}/disabled", { path: userPath }, user)
  .handle((ctx, input) => ctx.resolve(UsersContract).disable(input.path.id))
  .withExceptions(UserNotFound)
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Disable a user" });

/**
 * Lets a disabled user back in. One who is not shut out is left as they
 * were, and returned.
 */
export const deleteUsersByIdDisabled = apiary
  .DELETE("/users/{id}/disabled", { path: userPath }, user)
  .handle((ctx, input) => ctx.resolve(UsersContract).enable(input.path.id))
  .withExceptions(UserNotFound)
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Enable a user" });

/**
 * Lists the ways a user signs in, in the order they were linked. A user
 * with none has been invited and has yet to sign in, and the list is
 * empty for them, as it is for an id no user has.
 */
export const getUsersByIdIdentities = apiary
  .GET("/users/{id}/identities", { path: userPath }, identities)
  .handle((ctx, input) => ctx.resolve(UsersContract).identities(input.path.id))
  .withScopes("users:read")
  .withTags("users")
  .withSpec({ summary: "List the identities of a user" });

/**
 * Removes one of a user's identities: they no longer sign in with it. The
 * issuer and the subject are in the query, since an issuer is often a URL.
 * An identity that is not this user's is a 404, and is left as it is. The
 * status is 204, with no body.
 */
export const deleteUsersByIdIdentities = apiary
  .DELETE(
    "/users/{id}/identities",
    { path: userPath, query: identityKey },
    z.undefined(),
  )
  .handle(async (ctx, input) => {
    await ctx.resolve(UsersContract).unlink(input.path.id, input.query);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(NotFoundException)
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Unlink an identity of a user" });

/**
 * Gives a user a role. One they hold already is left as it is. A user or a
 * role that the site does not have is a 404. The status is 204, with no
 * body.
 *
 * What a user may do is the business of `roles:write`, not of
 * `users:write`: a caller who edits users does not thereby promote them.
 */
export const putUsersByIdRolesByRole = apiary
  .PUT("/users/{id}/roles/{role}", { path: userRolePath }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(UsersContract).assign(input.path.id, input.path.role);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(UserNotFound, RoleNotFound)
  .withScopes("roles:write")
  .withTags("users", "roles")
  .withSpec({ summary: "Assign a role to a user" });

/**
 * Takes a role from a user. A role they do not hold is a 404. The status
 * is 204, with no body.
 */
export const deleteUsersByIdRolesByRole = apiary
  .DELETE("/users/{id}/roles/{role}", { path: userRolePath }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(UsersContract).unassign(input.path.id, input.path.role);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(NotFoundException)
  .withScopes("roles:write")
  .withTags("users", "roles")
  .withSpec({ summary: "Take a role from a user" });

/**
 * Grants a user a scope of their own, beside those of their roles. One
 * granted already is left as it is. The status is 204, with no body.
 */
export const putUsersByIdScopesByScope = apiary
  .PUT("/users/{id}/scopes/{scope}", { path: userScopePath }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(UsersContract).grant(input.path.id, input.path.scope);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(UserNotFound)
  .withScopes("roles:write")
  .withTags("users", "roles")
  .withSpec({ summary: "Grant a scope to a user" });

/**
 * Takes back a scope granted to a user alone. A scope one of their roles
 * grants is the role's, and stays: it is a 404 here, as is any scope the
 * user was not granted. The status is 204, with no body.
 */
export const deleteUsersByIdScopesByScope = apiary
  .DELETE("/users/{id}/scopes/{scope}", { path: userScopePath }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(UsersContract).revoke(input.path.id, input.path.scope);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(NotFoundException)
  .withScopes("roles:write")
  .withTags("users", "roles")
  .withSpec({ summary: "Revoke a scope of a user" });
