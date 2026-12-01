-- A user of the site: a person, apart from how they sign in. The email is
-- how a user is invited and found, kept as it was written and one user's
-- whatever its case; a user a provider gave no address for has none. `meta` is
-- the site's own to shape: what it keeps with a user and only reads back.
-- A user with `disabled_at` set is kept, with all that is theirs, and let
-- in nowhere.
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text CHECK (email <> ''),
  name text,
  picture text,
  meta jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(meta) = 'object'),
  disabled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX users_email ON users (lower(email));

-- A way a user signs in: the subject a provider knows them by. A subject
-- is one user only within its issuer, so the two together name the
-- identity. A user has as many as the providers they sign in with, and a
-- user with none has been invited and has yet to sign in. `meta` is what
-- the provider said of them when they last did.
CREATE TABLE identities (
  issuer text NOT NULL CHECK (issuer <> ''),
  subject text NOT NULL CHECK (subject <> ''),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  meta jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(meta) = 'object'),
  signed_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (issuer, subject)
);

CREATE INDEX identities_user ON identities (user_id);

-- The roles of the site, each named. The preset makes none: a site seeds
-- its own.
CREATE TABLE roles (
  name text PRIMARY KEY CHECK (name <> ''),
  description text
);

-- The roles a user holds.
CREATE TABLE user_roles (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  role text NOT NULL REFERENCES roles (name) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY (user_id, role)
);

-- The scopes a role grants. A scope is a name the site's code checks for,
-- so the code says which there are, and the table holds them as text.
CREATE TABLE role_scopes (
  role text NOT NULL REFERENCES roles (name) ON UPDATE CASCADE ON DELETE CASCADE,
  scope text NOT NULL CHECK (scope <> ''),
  PRIMARY KEY (role, scope)
);

-- The scopes a user is granted beside those of their roles. A grant adds,
-- and nothing takes a scope of a role away from one user.
CREATE TABLE user_scopes (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  scope text NOT NULL CHECK (scope <> ''),
  PRIMARY KEY (user_id, scope)
);

-- What a user may do, gathered: the roles they hold, and every scope they
-- have, those of their roles and those granted to them alone, each once.
-- Every user has a row, one with no role and no scope has two empty lists.
CREATE VIEW user_access AS
SELECT users.id AS user_id,
  ARRAY(
    SELECT user_roles.role FROM user_roles
    WHERE user_roles.user_id = users.id
    ORDER BY user_roles.role
  ) AS roles,
  ARRAY(
    SELECT user_scopes.scope FROM user_scopes
    WHERE user_scopes.user_id = users.id
    UNION
    SELECT role_scopes.scope FROM role_scopes
    JOIN user_roles ON user_roles.role = role_scopes.role
    WHERE user_roles.user_id = users.id
    ORDER BY 1
  ) AS scopes
FROM users;
