import type { z } from "zod";

import type { identityKeyArguments, identityRow } from "./data/identity";
import type {
  pageArguments,
  pageContentArguments,
  pageDraftArguments,
  pageMoveArguments,
  pageMovedRow,
  pageNodeRow,
  pageRemovedRow,
  pageRow,
  publishedNodeRow,
  publishedPageArguments,
  publishedPageRow,
} from "./data/page";
import type { roleArguments, roleRow } from "./data/role";
import type {
  userArguments,
  userDraftArguments,
  userMetaArguments,
  userRow,
} from "./data/user";
import type { viewArguments, viewRow } from "./data/view";
import type { pageForm } from "./form/page";
import type { roleForm } from "./form/role";
import type { userForm } from "./form/user";
import type { block, blocks, regions } from "./wire/block";
import type { identities, identity, identityKey } from "./wire/identity";
import type {
  page,
  pageAddress,
  pageBody,
  pageContent,
  pageDraft,
  pageMove,
  pageNode,
  pagePath,
  pageStatus,
  publishedNode,
  publishedPage,
} from "./wire/page";
import type {
  role,
  roleBody,
  rolePath,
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

export type Block = z.output<typeof block>;
export type Blocks = z.output<typeof blocks>;
export type Regions = z.output<typeof regions>;

export type Page = z.output<typeof page>;
export type PageNode = z.output<typeof pageNode>;
export type PageStatus = z.output<typeof pageStatus>;
export type PagePath = z.output<typeof pagePath>;
export type PageDraft = z.output<typeof pageDraft>;
export type PageBody = z.output<typeof pageBody>;
export type PageContent = z.output<typeof pageContent>;
export type PageMove = z.output<typeof pageMove>;
export type PageAddress = z.output<typeof pageAddress>;
export type PublishedPage = z.output<typeof publishedPage>;
export type PublishedNode = z.output<typeof publishedNode>;

// The data: the rows the database returns, and what its queries take.

export type UserRow = z.output<typeof userRow>;
export type UserArguments = z.output<typeof userArguments>;
export type UserDraftArguments = z.output<typeof userDraftArguments>;
export type UserMetaArguments = z.output<typeof userMetaArguments>;

export type IdentityRow = z.output<typeof identityRow>;
export type IdentityKeyArguments = z.output<typeof identityKeyArguments>;

export type RoleRow = z.output<typeof roleRow>;
export type RoleArguments = z.output<typeof roleArguments>;

export type ViewRow = z.output<typeof viewRow>;
export type ViewArguments = z.output<typeof viewArguments>;

export type PageRow = z.output<typeof pageRow>;
export type PageNodeRow = z.output<typeof pageNodeRow>;
export type PageMovedRow = z.output<typeof pageMovedRow>;
export type PageRemovedRow = z.output<typeof pageRemovedRow>;
export type PublishedPageRow = z.output<typeof publishedPageRow>;
export type PublishedNodeRow = z.output<typeof publishedNodeRow>;
export type PageDraftArguments = z.output<typeof pageDraftArguments>;
export type PageArguments = z.output<typeof pageArguments>;
export type PageContentArguments = z.output<typeof pageContentArguments>;
export type PageMoveArguments = z.output<typeof pageMoveArguments>;
export type PublishedPageArguments = z.output<typeof publishedPageArguments>;

// The forms: what a form of each holds.

export type UserForm = z.output<typeof userForm>;
export type RoleForm = z.output<typeof roleForm>;
export type PageForm = z.output<typeof pageForm>;
