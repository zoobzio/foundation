-- Every user, in the order they were made, each with the roles they hold
-- and every scope they have.
SELECT users.id, users.email, users.name, users.picture, users.meta,
  users.disabled_at, users.created_at, users.updated_at,
  user_access.roles, user_access.scopes
FROM users
JOIN user_access ON user_access.user_id = users.id
ORDER BY users.created_at, users.id;
