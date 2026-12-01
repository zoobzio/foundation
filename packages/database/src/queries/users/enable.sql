-- Lets a disabled user back in. One who was not shut out is left as they
-- were. Returns the user either way, and no row when there is no such
-- user.
WITH written AS (
  UPDATE users
  SET disabled_at = NULL,
      updated_at = CASE WHEN disabled_at IS NULL THEN updated_at ELSE now() END
  WHERE id = :id
  RETURNING id, email, name, picture, meta, disabled_at, created_at, updated_at
)
SELECT written.id, written.email, written.name, written.picture, written.meta,
  written.disabled_at, written.created_at, written.updated_at,
  user_access.roles, user_access.scopes
FROM written
JOIN user_access ON user_access.user_id = written.id;
