-- Shuts a user out, and keeps them and what is theirs. One already shut
-- out is left as they were. Returns the user either way, and no row when
-- there is no such user.
WITH written AS (
  UPDATE users
  SET disabled_at = coalesce(disabled_at, now()),
      updated_at = CASE WHEN disabled_at IS NULL THEN now() ELSE updated_at END
  WHERE id = :id
  RETURNING id, email, name, picture, meta, disabled_at, created_at, updated_at
)
SELECT written.id, written.email, written.name, written.picture, written.meta,
  written.disabled_at, written.created_at, written.updated_at,
  user_access.roles, user_access.scopes
FROM written
JOIN user_access ON user_access.user_id = written.id;
