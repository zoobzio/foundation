-- Makes a user: one invited by their email, before they have signed in, or
-- one who just has, to link their identity to. Returns the user, who holds
-- no role and no scope yet. No row, and no one made, when a user has the
-- email already, in any case of its letters.
WITH written AS (
  INSERT INTO users (email, name, picture)
  VALUES (:email, :name, :picture)
  ON CONFLICT (lower(email)) DO NOTHING
  RETURNING id, email, name, picture, meta, disabled_at, created_at, updated_at
)
SELECT written.id, written.email, written.name, written.picture, written.meta,
  written.disabled_at, written.created_at, written.updated_at,
  ARRAY(
    SELECT user_roles.role FROM user_roles
    WHERE user_roles.user_id = written.id
  ) AS roles,
  ARRAY(
    SELECT user_scopes.scope FROM user_scopes
    WHERE user_scopes.user_id = written.id
  ) AS scopes
FROM written;
