import type { z } from "zod";

import type { identityKeyArguments, identityRow } from "./data/identity";
import type { roleArguments, roleBareRow, roleRow } from "./data/role";
import type {
  userArguments,
  userBareRow,
  userDraftArguments,
  userMetaArguments,
  userRow,
} from "./data/user";
import type { viewArguments, viewRow } from "./data/view";
import type { roleForm } from "./form/role";
import type { userForm } from "./form/user";
import type { identities, identity, identityKey } from "./wire/identity";
import type { problem } from "./wire/problem";
import type {
  role,
  roleBody,
  rolePath,
  roleRecord,
  roles,
  roleScopePath,
  userRolePath,
  userScopePath,
} from "./wire/role";
import type {
  user,
  userBody,
  userDraft,
  userMeta,
  userPath,
  users,
} from "./wire/user";
import type { view, viewBody, viewPath, views, viewsPath } from "./wire/view";

// The wire: what the API accepts and produces.

export type User = z.output<typeof user>;
export type Users = z.output<typeof users>;
export type UserPath = z.output<typeof userPath>;
export type UserBody = z.output<typeof userBody>;
export type UserDraft = z.output<typeof userDraft>;
export type UserMeta = z.output<typeof userMeta>;

export type Identity = z.output<typeof identity>;
export type Identities = z.output<typeof identities>;
export type IdentityKey = z.output<typeof identityKey>;

export type Role = z.output<typeof role>;
export type Roles = z.output<typeof roles>;
export type RoleRecord = z.output<typeof roleRecord>;
export type RoleBody = z.output<typeof roleBody>;
export type RolePath = z.output<typeof rolePath>;
export type RoleScopePath = z.output<typeof roleScopePath>;
export type UserRolePath = z.output<typeof userRolePath>;
export type UserScopePath = z.output<typeof userScopePath>;

export type View = z.output<typeof view>;
export type Views = z.output<typeof views>;
export type ViewBody = z.output<typeof viewBody>;
export type ViewPath = z.output<typeof viewPath>;
export type ViewsPath = z.output<typeof viewsPath>;

export type Problem = z.output<typeof problem>;

// The data: the rows the database returns, and what its queries take.

export type UserRow = z.output<typeof userRow>;
export type UserBareRow = z.output<typeof userBareRow>;
export type UserArguments = z.output<typeof userArguments>;
export type UserDraftArguments = z.output<typeof userDraftArguments>;
export type UserMetaArguments = z.output<typeof userMetaArguments>;

export type IdentityRow = z.output<typeof identityRow>;
export type IdentityKeyArguments = z.output<typeof identityKeyArguments>;

export type RoleRow = z.output<typeof roleRow>;
export type RoleBareRow = z.output<typeof roleBareRow>;
export type RoleArguments = z.output<typeof roleArguments>;

export type ViewRow = z.output<typeof viewRow>;
export type ViewArguments = z.output<typeof viewArguments>;

// The forms: what a form of each holds.

export type UserForm = z.output<typeof userForm>;
export type RoleForm = z.output<typeof roleForm>;
