-- Writes what a user is known by: each of the three as given, null to
-- clear it. Returns the user as they now are, and no row when there is no
-- such user.
WITH written AS (
  UPDATE users
  SET email = :email,
      name = :name,
      picture = :picture,
      updated_at = now()
  WHERE id = :id
  RETURNING id, email, name, picture, meta, disabled_at, created_at, updated_at
)
SELECT written.id, written.email, written.name, written.picture, written.meta,
  written.disabled_at, written.created_at, written.updated_at,
  user_access.roles, user_access.scopes
FROM written
JOIN user_access ON user_access.user_id = written.id;
