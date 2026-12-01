// The endpoints over the roles of a site, and the scopes each grants.
import {
  role,
  roleBody,
  rolePath,
  roleScopePath,
  roles,
} from "@zoobzio/schema/wire";
import { NotFoundException, apiary } from "open-apiary";
import { z } from "zod";

import { RolesContract } from "../contracts/roles";
import { RoleNotFound } from "../exceptions/roles";

/** Lists the roles of the site, by name, each with the scopes it grants. */
export const getRoles = apiary
  .GET("/roles", {}, roles)
  .handle((ctx) => ctx.resolve(RolesContract).list())
  .withScopes("roles:read")
  .withTags("roles")
  .withSpec({ summary: "List roles" });

/**
 * Writes a role under the name of the route: a new one, or the description
 * of one there is. The scopes it grants are left as they are, and come
 * back with it.
 */
export const putRolesByName = apiary
  .PUT("/roles/{name}", { path: rolePath, body: roleBody }, role)
  .handle((ctx, input) =>
    ctx.resolve(RolesContract).save(input.path.name, input.body),
  )
  .withScopes("roles:write")
  .withTags("roles")
  .withSpec({ summary: "Save a role" });

/**
 * Removes a role, from the site and from every user who held it. The
 * status is 204, with no body.
 */
export const deleteRolesByName = apiary
  .DELETE("/roles/{name}", { path: rolePath }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(RolesContract).remove(input.path.name);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(RoleNotFound)
  .withScopes("roles:write")
  .withTags("roles")
  .withSpec({ summary: "Delete a role" });

/**
 * Has a role grant a scope, to everyone who holds it. A scope it grants
 * already is left as it is. The status is 204, with no body.
 */
export const putRolesByNameScopesByScope = apiary
  .PUT("/roles/{name}/scopes/{scope}", { path: roleScopePath }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(RolesContract).grant(input.path.name, input.path.scope);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(RoleNotFound)
  .withScopes("roles:write")
  .withTags("roles")
  .withSpec({ summary: "Grant a scope to a role" });

/**
 * Has a role grant a scope no longer. A scope it does not grant is a 404.
 * The status is 204, with no body.
 */
export const deleteRolesByNameScopesByScope = apiary
  .DELETE(
    "/roles/{name}/scopes/{scope}",
    { path: roleScopePath },
    z.undefined(),
  )
  .handle(async (ctx, input) => {
    await ctx.resolve(RolesContract).revoke(input.path.name, input.path.scope);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(NotFoundException)
  .withScopes("roles:write")
  .withTags("roles")
  .withSpec({ summary: "Revoke a scope of a role" });
